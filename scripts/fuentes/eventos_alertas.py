import hashlib
import html
import re
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import quote_plus, urlencode, urlparse, parse_qsl, urlunparse

import feedparser
import requests

HEADERS = {"User-Agent": "ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna)"}
TZ_LIMA = timezone(timedelta(hours=-5))
MAX_AGE_DAYS = 180
MAX_FUTURE_DAYS = 2
MAX_PER_SOURCE = 5
MAX_RESUMEN_LEN = 220
GNEWS_PAUSE_SECONDS = 1.5
EXCLUDED_DOMAINS = ("facebook.com", "instagram.com", "tiktok.com", "youtube.com", "x.com", "twitter.com")
NOISE_TITLE_PATTERNS = re.compile(
    r"\b(condolencia|fallecimiento|duelo|aprueba\s+presupuesto|aprueba\s+cuenta\s+general|"
    r"fenatep|congreso\s+de\s+bolivia|toma(?:ron)?\s+la\s+facultad|homenaje\s+al\s+terrorista|"
    r"congreso\s+de\s+la\s+republica|mocion\s+de\s+censura|vacancia)\b"
)


def _gnews_rss_url(query: str) -> str:
    return (
        "https://news.google.com/rss/search"
        f"?q={quote_plus(query)}&hl=es-419&gl=PE&ceid=PE:es-419"
    )


# Consultas Google News RSS mejoradas (5 consultas, sin comillas rígidas, ventana 90 días)
# Se evita usar `congreso` suelto para no mezclar noticias del Congreso de la República.
GNEWS_FEEDS = [
    {
        "fuente": "Congresos CP y PP (Perú)",
        "tipo": "gnews",
        "require_academic": True,
        "require_peru_or_latam_inst": True,
        "url": _gnews_rss_url(
            "(seminario OR simposio OR coloquio OR jornada OR congreso internacional OR congreso nacional OR foro academico) "
            "(ciencia politica OR politicas publicas OR gestion publica) Peru -republica -diputados -senado when:90d"
        ),
    },
    {
        "fuente": "Macrocoloquio y Estudiantes",
        "tipo": "gnews",
        "require_academic": True,
        "require_peru_or_latam_inst": True,
        "url": _gnews_rss_url(
            "(macrocoloquio OR coloquio OR congreso estudiantil OR encuentro estudiantil) "
            "(ciencia politica OR politicas publicas OR gestion publica) (Peru OR PUCP OR UNMSM OR San Marcos) when:90d"
        ),
    },
    {
        "fuente": "SIEP y Educación (Perú)",
        "tipo": "gnews",
        "require_academic": True,
        "url": _gnews_rss_url(
            "(SIEP OR investigacion educativa) (seminario OR congreso OR encuentro OR coloquio) Peru when:90d"
        ),
    },
    {
        "fuente": "CLAD, ALACIP y GIGAPP",
        "tipo": "gnews",
        "require_academic": True,
        "url": _gnews_rss_url(
            "(CLAD OR ALACIP OR GIGAPP) (congreso OR administracion publica OR politicas publicas) when:90d"
        ),
    },
    {
        "fuente": "Convocatorias y Papers (Latam)",
        "tipo": "gnews",
        "require_academic": True,
        "url": _gnews_rss_url(
            "(convocatoria OR ponencias OR call for papers OR dossier) "
            "(ciencia politica OR politicas publicas OR gestion publica) (Peru OR America Latina OR ALACIP OR CLAD OR GIGAPP) when:90d"
        ),
    },
]

# Feeds RSS directos verificados en vivo (2026-12-26, HTTP 200 + application/rss+xml válido).
# Candidatos evaluados y descartados en la prueba en vivo:
# - CEPAL (es/rss/news, es/rss/events, en/rss/events): HTTP 403
# - CLACSO (clacso.org/feed/): HTTP 520
# - CLAD (clad.org/feed/) y GIGAPP (gigapp.org/feed/, component/obrss/): text/html sin ítems RSS
# - FLACSO Ecuador (portal/feed/) y Escuela de Gobierno PUCP (feed/): HTTP 404
# - FLACSO México (feed/): SSLError
# - CIES y GRADE (feed/): HTTP 200 pero 0 entradas
# - IEP (feed/): último ítem de enero 2025 (> 180 días)
# - Revista Politai PUCP: ya cubierta por scripts/fuentes/academico.py (evita duplicidad)
# - FLACSO Argentina (feed/): charlas promocionales de posgrado con fechas futuras (2027)
# - PuntoEdu PUCP (feed/): noticias generales de campus, no convocatorias/congresos
DIRECT_FEEDS = [
    {
        "fuente": "ALACIP",
        "tipo": "direct",
        "url": "https://alacip.org/feed/",
    },
]

FEEDS = DIRECT_FEEDS + GNEWS_FEEDS


def clean_html(raw_html: str) -> str:
    if not raw_html:
        return ""
    text = re.sub(r"<[^>]+>", " ", str(raw_html))
    text = html.unescape(text)
    return " ".join(text.split()).strip()


def _normalize_title(raw_title: str) -> str:
    t = clean_html(raw_title).lower()
    t = unicodedata.normalize("NFD", t)
    t = "".join(ch for ch in t if unicodedata.category(ch) != "Mn")
    t = re.sub(r"\s*[-–—|]\s*[^-–—|]{2,40}$", "", t)
    t = re.sub(r"[^a-z0-9]+", " ", t).strip()
    return t


def _normalize_url(raw_url: str) -> str:
    if not raw_url:
        return ""
    parsed = urlparse(raw_url.strip())
    kept_params = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=True)
        if not k.lower().startswith(("utm_", "fbclid", "gclid", "oc"))
    ]
    cleaned = parsed._replace(
        scheme=parsed.scheme.lower() or "https",
        netloc=parsed.netloc.lower().replace("www.", ""),
        path=parsed.path.rstrip("/") or "/",
        query=urlencode(kept_params),
        fragment="",
    )
    return urlunparse(cleaned)


def _parse_entry_datetime(entry) -> datetime | None:
    for field in ("published", "updated"):
        raw = entry.get(field)
        if raw:
            try:
                dt = parsedate_to_datetime(raw)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                return dt.astimezone(TZ_LIMA)
            except Exception:
                pass
    for field in ("published_parsed", "updated_parsed"):
        parsed = entry.get(field)
        if parsed:
            try:
                return datetime(*parsed[:6], tzinfo=timezone.utc).astimezone(TZ_LIMA)
            except Exception:
                pass
    return None


def _build_resumen(entry, titulo: str, fuente: str) -> str:
    raw = entry.get("summary") or entry.get("description") or ""
    limpio = clean_html(raw)
    if not limpio:
        return ""
    # Evita repetir exactamente el título (patrón típico de Google News RSS)
    t_norm = _normalize_title(titulo)
    r_norm = _normalize_title(limpio)
    if r_norm == t_norm or (len(r_norm) <= len(t_norm) + 35 and t_norm and t_norm in r_norm):
        return ""
    if fuente and limpio.endswith(fuente):
        limpio = limpio[: -len(fuente)].rstrip(" -–—|")
    if len(limpio) > MAX_RESUMEN_LEN:
        cut = limpio[:MAX_RESUMEN_LEN].rsplit(" ", 1)[0].rstrip(".,;:")
        limpio = f"{cut}…"
    return limpio


def _title_tokens(norm_title: str) -> set[str]:
    stop = {"de", "la", "el", "en", "y", "a", "los", "las", "del", "por", "para", "con", "que", "sobre", "al", "se", "su"}
    return {w for w in norm_title.split() if len(w) >= 3 and w not in stop}


def _is_near_duplicate_title(norm_title: str, seen_token_sets: list[set[str]]) -> bool:
    tokens = _title_tokens(norm_title)
    if len(tokens) < 4:
        return False
    for prev in seen_token_sets:
        if len(prev) < 4:
            continue
        inter = len(tokens & prev)
        union = len(tokens | prev)
        if union > 0 and (inter / union) >= 0.65:
            return True
    return False


def _is_relevant_entry(titulo_norm: str, feed_info: dict) -> bool:
    if NOISE_TITLE_PATTERNS.search(titulo_norm):
        return False
    if feed_info.get("require_peru_or_latam_inst"):
        if re.search(r"\b(uba|argentina|chile|mexico|espana|madrid|bogota)\b", titulo_norm) and not re.search(
            r"\b(peru|peruano|peruana|lima|pucp|unmsm|san marcos|cusco|arequipa|trujillo|moquegua|tacna|clad|alacip|gigapp|cepal|siep)\b",
            titulo_norm,
        ):
            return False
    if feed_info.get("require_academic"):
        has_signal = re.search(
            r"\b(seminario|coloquio|macrocoloquio|simposio|jornada|encuentro|conversatorio|foro|"
            r"congreso internacional|congreso nacional|congreso estudiantil|congreso de investigacion|"
            r"clad|alacip|gigapp|siep|convocatoria|ponencias|call for papers|dossier|cafe alacip|"
            r"investigacion educativa|ciencia politica|politicas publicas|gestion publica|administracion publica)\b",
            titulo_norm,
        )
        if not has_signal:
            return False
    return True


def fetch_eventos_alertas(timeout_red: int = 10):
    items = []
    errores = []
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()
    seen_token_sets: list[set[str]] = []

    ahora = datetime.now(TZ_LIMA)
    fecha_min = ahora - timedelta(days=MAX_AGE_DAYS)
    fecha_max = ahora + timedelta(days=MAX_FUTURE_DAYS)

    gnews_calls = 0

    for feed_info in FEEDS:
        fuente = feed_info["fuente"]
        url = feed_info["url"]
        tipo = feed_info.get("tipo", "direct")

        if tipo == "gnews":
            if gnews_calls > 0:
                time.sleep(GNEWS_PAUSE_SECONDS)
            gnews_calls += 1

        try:
            resp = requests.get(url, headers=HEADERS, timeout=timeout_red)
            if resp.status_code != 200:
                errores.append(f"{fuente}: HTTP {resp.status_code}")
                continue

            feed = feedparser.parse(resp.content)
            if getattr(feed, "bozo", False) and not feed.entries:
                errores.append(f"{fuente}: XML inválido ({getattr(feed, 'bozo_exception', 'error')})")
                continue

            added_source = 0
            for entry in feed.entries:
                if added_source >= MAX_PER_SOURCE:
                    break
                link = (entry.get("link") or "").strip()
                titulo = clean_html(entry.get("title") or "")[:300]
                if not link or not titulo:
                    continue

                dom = urlparse(link).netloc.lower().replace("www.", "")
                if any(dom == ex or dom.endswith("." + ex) for ex in EXCLUDED_DOMAINS):
                    continue

                dt = _parse_entry_datetime(entry)
                if dt is None or dt < fecha_min or dt > fecha_max:
                    continue

                norm_u = _normalize_url(link)
                norm_t = _normalize_title(titulo)
                if not _is_relevant_entry(norm_t, feed_info):
                    continue

                if norm_u in seen_urls or (norm_t and norm_t in seen_titles):
                    continue
                if _is_near_duplicate_title(norm_t, seen_token_sets):
                    continue

                seen_urls.add(norm_u)
                if norm_t:
                    seen_titles.add(norm_t)
                    seen_token_sets.append(_title_tokens(norm_t))

                resumen = _build_resumen(entry, titulo, fuente)
                items.append(
                    {
                        "id": "evt_" + hashlib.md5(norm_u.encode("utf-8")).hexdigest()[:8],
                        "titulo": titulo,
                        "fuente": fuente,
                        "fecha_iso": dt.isoformat(),
                        "url": link,
                        "resumen": resumen,
                    }
                )
                added_source += 1
        except Exception as e:
            errores.append(f"{fuente}: Error ({e})")

    items.sort(key=lambda x: x.get("fecha_iso", ""), reverse=True)
    return items, errores
