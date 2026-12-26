"""Actualiza mensualmente el Top 5 de artículos científicos por observatorio en Apocuna Hub.

Consulta OpenAlex API (`https://api.openalex.org/works`) filtrando estrictamente:
  - Últimos 2 años (`from_publication_date:<hoy - 2 años>`, `to_publication_date:<hoy>`).
  - Tipo `article`, revistas académicas (`primary_location.source.type:journal`),
    idiomas `es|en|pt`, `cited_by_count:>0`.
  - Subcampos verificados de OpenAlex ligados a Ciencia Política, Políticas Públicas,
    Administración Pública y Gobernanza Ambiental/Política:
      * 3320 — Political Science and International Relations (Field 33)
      * 3312 — Sociology and Political Science (Field 33)
      * 3321 — Public Administration (Field 33)
      * 2308 — Management, Monitoring, Policy and Law (Field 23)
  - Cero duplicidades entre los 4 observatorios (`fen`, `seguridad`, `salud`,
    `conflictividad`) y contra `data/generated/academico.json` (por DOI y título).
  - Enriquecimiento opcional con Crossref API cuando falta resumen o revista.

Salida: `data/generated/observatorios_top_papers.json`
"""

from __future__ import annotations

import html
import json
import math
import os
import re
import sys
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
GEN_DIR = ROOT / "data" / "generated"
ACADEMICO_FILE = GEN_DIR / "academico.json"
OUT_FILE = GEN_DIR / "observatorios_top_papers.json"

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
CROSSREF_WORKS_URL = "https://api.crossref.org/works"

USER_AGENT_BASE = "ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna)"
REQUEST_TIMEOUT = 25
MAX_ABSTRACT_LEN = 320
TOP_N_PER_OBS = 5

# Subfield IDs verificados directamente contra https://api.openalex.org/subfields
OPENALEX_DISCIPLINAS: dict[str, str] = {
    "3320": "Political Science and International Relations",
    "3312": "Sociology and Political Science",
    "3321": "Public Administration",
    "2308": "Management, Monitoring, Policy and Law",
}

DOI_RE = re.compile(r"^10\.\d{4,9}/\S+$", re.I)
TAG_RE = re.compile(r"<[^>]+>")
NON_ALNUM_RE = re.compile(r"[^a-z0-9áéíóúüñ]+", re.I)

REJECTED_SOURCES_RE = re.compile(
    r"(zenodo|ssrn|osf|arxiv|preprint|research square|authorea|medrxiv|biorxiv|"
    r"research consortium archive|figshare|philpapers|hal\s|repec|mpra|"
    r"hidroponik|al ghazali|arac[êe]|ilmu pertanian|jurnal pendidikan|pendidikan|"
    r"jurnal ilmu|jurnal ilmiah|jejak digital|multidisiplin|international journal of sciences and|"
    r"ni[ñn]ez y juventud)",
    re.I,
)

# Filtra títulos en indonesio/malayo mal etiquetados en OpenAlex como en|es|pt
REJECTED_TITLE_LANG_RE = re.compile(
    r"\b(pemerintah|strategi pemerintah|ketahanan pangan|daerah|kebijakan|masyarakat|"
    r"dampak|dalam mewujudkan|pertambangan|wilayah|pengelolaan|lingkungan)\b",
    re.I,
)

# Prioridad para revistas de Ciencia Política, Políticas Públicas, Administración Pública y Gobernanza
POLICY_SIGNAL_RE = re.compile(
    r"\b(policy|policies|pol[ií]tica|pol[ií]ticas|governance|gobernanza|government|gobierno|"
    r"public administration|administraci[oó]n p[uú]blica|state|estado|institutional|institucional|"
    r"regulation|regulaci[oó]n|regulatory|accountability|democratic|democracia|bureaucracy|"
    r"public sector|decentralization|descentralizaci[oó]n|municipal|subnational|framework|"
    r"implementation|reform|reforma|legitimacy|protest|protesta|oversight|fiscal|equity|"
    r"cooperation|treaty|sendai|early warning|decision.making|participatory|stakeholder)\b",
    re.I,
)

LATAM_SIGNAL_RE = re.compile(
    r"\b(peru|per[uú]|peruvian|lima|andes|andean|andino|latin america|am[eé]rica latina|"
    r"latinoam[eé]rica|south america|sudam[eé]rica|bolivia|ecuador|colombia|chile|mexico|m[eé]xico|"
    r"brazil|brasil|argentina|central america|caribbean)\b",
    re.I,
)

OBSERVATORIOS_CONFIG: list[dict[str, Any]] = [
    {
        "slug": "fen",
        "nombre": "El Niño y Gestión del Riesgo de Desastres",
        "subfields": "3320|3321|3312|2308",
        "queries": [
            'title_and_abstract.search:(("El Niño" OR ENSO OR "disaster risk" OR "disaster governance" OR "flood risk" OR "emergency management" OR "gestión del riesgo") AND (Peru OR "Latin America" OR "América Latina" OR policy OR governance))',
            'title_and_abstract.search:("disaster risk reduction" OR "disaster governance" OR "disaster risk management" OR "climate adaptation policy" OR "early warning system" OR "flood governance")',
            'title_and_abstract.search:(("El Niño" OR ENSO) AND (governance OR policy OR disaster OR vulnerability OR Peru OR "Latin America"))',
        ],
        "require_re": re.compile(
            r"(el ni[ñn]o|enso|disaster|desastre|em-dat|flood|inundaci|hazard|sendai|early warning|"
            r"alerta temprana|emergency management|emergencia|climate adaptation|resilience|"
            r"resiliencia|riesgo de desastre|landslide governance|drought|sequ[ií]a|vulnerab)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(xgboost|shap|random forest|neural network|deep learning|convolutional|"
            r"machine learning|geotechnical|susceptibility prediction|digital twin|immersive|"
            r"remote sensing|sar\s|molecular|genomic|protein|vaccine|ocean equity|fisheries|"
            r"tourism|landslides in a changing world|soil mechanics|seismic waveform|"
            r"hydrodynamic model|mental wellbeing|phone policies|ai swarms|disinformation|"
            r"labeling ai)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(sendai|governance|gobernanza|policy|pol[ií]tica|early warning|reduction|"
            r"emergency management|adaptive|resilience|public administration|peru|latin america|"
            r"em-dat|institutional|risk management|preparedness)",
            re.I,
        ),
    },
    {
        "slug": "seguridad",
        "nombre": "Seguridad Ciudadana y Crimen Organizado",
        "subfields": "3320|3321|3312",
        "queries": [
            'title_and_abstract.search:(("citizen security" OR "seguridad ciudadana" OR "criminal governance" OR "organized crime" OR "public security" OR "extortion" OR "policing") AND ("Latin America" OR "América Latina" OR Peru OR Perú OR Colombia OR Mexico OR Brazil OR Chile))',
            'title_and_abstract.search:("criminal governance" OR "organized crime" OR "citizen security" OR "public security policy" OR "police oversight" OR "legitimacy-based policing" OR "gangs" OR "homicide")',
            'title_and_abstract.search:("extortion" OR "crime prevention" OR "prisons" OR "penal policy" OR "policing" OR "violencia armada") AND (governance OR policy OR state OR democracy)',
        ],
        "require_re": re.compile(
            r"(citizen security|seguridad ciudadana|criminal governance|gobernanza criminal|"
            r"organized crime|crimen organizado|public security|seguridad p[uú]blica|"
            r"policing|police|polic[ií]|extortion|extorsi[oó]n|homicide|homicidio|gangs?|"
            r"pandillas?|narco|drug trafficking|organized violence|crime|delito|prison|penal|"
            r"inseguridad|law enforcement)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(pregnancy-associated|maternal|suicide|drug overdose|obstetric|clinical|"
            r"prosocial religions|folk-technologies|mutual policing|algorithmic management|"
            r"workplace|environmental protest|climate protest|bangladesh nationalist|"
            r"sexual assault|cancer|cardiac|pediatric|psychotherap)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(criminal governance|latin america|am[eé]rica latina|peru|policing|oversight|"
            r"legitimacy|organized crime|gangs|state|policy|governance|citizen security|"
            r"criminology|extortion|violence)",
            re.I,
        ),
    },
    {
        "slug": "salud",
        "nombre": "Salud Pública, Sistemas de Salud y Sanidad",
        "subfields": "3320|3321|3312",
        "queries": [
            'title_and_abstract.search:(("health policy" OR "health governance" OR "health system" OR "universal health" OR "política de salud" OR "sistema de salud") AND ("Latin America" OR "América Latina" OR Peru OR Perú OR WHO OR pandemic OR governance OR reform))',
            'title_and_abstract.search:("health policy" OR "health governance" OR "global health governance" OR "pandemic governance" OR "universal health coverage" OR "health system resilience" OR "health systems")',
            'title_and_abstract.search:(("public health" OR "WHO" OR "World Health Organization" OR "sanitary") AND (policy OR governance OR sovereignty OR financing OR equity OR reform OR "Latin America"))',
        ],
        "require_re": re.compile(
            r"(health policy|pol[ií]tica[s]? de salud|health governance|gobernanza en salud|"
            r"health system|sistema[s]? de salud|universal health|cobertura universal|"
            r"public health|salud p[uú]blica|pandemic governance|global health|salud global|"
            r"health emergenc|emergencia[s]? sanitaria|social determinant[s]? of health|"
            r"who\b|world health organization|oms\b|ops\b|paho\b|health reform|reforma de salud|"
            r"health equity|sanidad|health financing|health insurance|seguro de salud|"
            r"primary health care|atenci[oó]n primaria)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(delphi|scoping review|systematic review of.*drug|clinical trial|randomized trial|"
            r"school phone|mental wellbeing|nursing|nurses|curriculum|course on global warming|"
            r"psychological impacts of climate|spiritual grounds|indonesian women|"
            r"cancer|surgery|surgical|biomarker|protein|gene\b|genomic|in vitro|"
            r"pakistan.*feminist|disaster risk reduction in africa|digital labour|"
            r"data workers|artificial intelligence in latin america|pollution transfer|"
            r"yangtze river)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(health policy|health system|health governance|global health|who\b|world health|"
            r"universal health|pandemic|financing|equity|latin america|peru|governance|"
            r"reform|cooperation|sovereignty|misinformation|trust|public administration)",
            re.I,
        ),
    },
    {
        "slug": "conflictividad",
        "nombre": "Conflictividad Social, Extractivismo y Territorio",
        "subfields": "3320|3321|3312|2308",
        "queries": [
            'title_and_abstract.search:(("social conflict" OR "mining conflict" OR "socio-environmental" OR "extractivism" OR "conflicto social" OR "conflictividad" OR "environmental protest") AND ("Latin America" OR "América Latina" OR Peru OR Perú OR Andes OR Chile OR Colombia OR Bolivia OR Ecuador))',
            'title_and_abstract.search:("mining conflict" OR "mining conflicts" OR "extractivism" OR "socio-environmental conflict" OR "socio-ecological" OR "green colonialism" OR "resource governance" OR "environmental protest" OR "social conflict")',
            'title_and_abstract.search:(("lithium" OR "mining" OR "infrastructure" OR "extractive") AND (conflict OR protest OR governance OR resistance OR community OR "Latin America" OR Peru))',
        ],
        "require_re": re.compile(
            r"(social conflict|conflicto[s]? social|conflictividad|mining conflict|"
            r"socio-environmental|socioambiental|socio-ecological|socioecol[oó]g|"
            r"extractivism|extractivismo|extraction frontier|extractive|"
            r"resource governance|environmental protest|protesta ambiental|estallido social|"
            r"lithium|litio|mineral|mining|miner[ií]a|green colonialism|water governance|"
            r"territorial conflict|land conflict|indigenous|ind[ií]gena|collective action|"
            r"acci[oó]n colectiva|infrastructure conflict|protest)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(islam nusantara|pendidikan|fiqh|juvenil.*revisi[oó]n|blue commons|fisheries|"
            r"new zealand|central asia|corporate sustainability report|esg score|"
            r"marketing|tourism|hotel|supply chain optimization|algorithm|battery chemistry|"
            r"electrolyte|catalyst|metallurgy|flotation|post-war|ukraine.*forest|nature recovery)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(mining conflict|extractivism|latin america|am[eé]rica latina|peru|andes|"
            r"chile|colombia|bolivia|ecuador|socio-environmental|socio-ecological|protest|"
            r"governance|resource|green colonialism|estallido|lithium|ejatlas|indigenous)",
            re.I,
        ),
    },
]


def _polite_headers() -> dict[str, str]:
    email = os.environ.get("OPENALEX_EMAIL") or os.environ.get("CROSSREF_EMAIL", "")
    ua = f"ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna; mailto:{email})" if email else USER_AGENT_BASE
    return {"User-Agent": ua}


def _safe_years_ago(d: date, years: int) -> date:
    try:
        return d.replace(year=d.year - years)
    except ValueError:
        # 29 de febrero -> 28 de febrero
        return d.replace(year=d.year - years, day=28)


def _normalize_doi(raw: str | None) -> str:
    if not raw:
        return ""
    doi = raw.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "http://dx.doi.org/", "doi:"):
        if doi.startswith(prefix):
            doi = doi[len(prefix) :]
    doi = doi.strip().rstrip(".")
    return doi if DOI_RE.match(doi) else ""


def _normalize_title(raw: str | None) -> str:
    if not raw:
        return ""
    return " ".join(NON_ALNUM_RE.sub(" ", raw.lower()).split())


def _clean_text(raw: str | None, max_len: int = MAX_ABSTRACT_LEN) -> str:
    if not raw:
        return ""
    txt = html.unescape(TAG_RE.sub(" ", raw))
    txt = " ".join(txt.split())
    if len(txt) <= max_len:
        return txt
    cut = txt[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return (cut or txt[: max_len - 1]) + "…"


def _reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    pos_map: dict[int, str] = {}
    for word, positions in inverted_index.items():
        if not isinstance(positions, list):
            continue
        for pos in positions:
            if isinstance(pos, int) and pos >= 0:
                pos_map[pos] = word
    if not pos_map:
        return ""
    max_pos = min(max(pos_map.keys()), 400)
    words = [pos_map[i] for i in range(max_pos + 1) if i in pos_map]
    return _clean_text(" ".join(words), MAX_ABSTRACT_LEN)


def _is_valid_http_url(url: str) -> bool:
    return bool(url and (url.startswith("https://") or url.startswith("http://")) and " " not in url)


def _load_academico_dedup() -> tuple[set[str], set[str]]:
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    if not ACADEMICO_FILE.is_file():
        return seen_dois, seen_titles
    try:
        items = json.loads(ACADEMICO_FILE.read_text(encoding="utf-8"))
        if isinstance(items, list):
            for it in items:
                if not isinstance(it, dict):
                    continue
                d = _normalize_doi(it.get("doi"))
                if d:
                    seen_dois.add(d)
                u = (it.get("url") or "").strip()
                if "doi.org/" in u.lower():
                    d2 = _normalize_doi(u.split("doi.org/", 1)[1])
                    if d2:
                        seen_dois.add(d2)
                t = _normalize_title(it.get("titulo"))
                if t:
                    seen_titles.add(t)
    except Exception as exc:
        print(f"[WARN] No se pudo leer academico.json para deduplicar: {exc}", file=sys.stderr)
    return seen_dois, seen_titles


def _fetch_crossref_enrichment(doi: str, session: requests.Session) -> dict[str, str]:
    """Enriquece resumen/revista/fecha desde Crossref cuando faltan en OpenAlex."""
    if not doi:
        return {}
    try:
        r = session.get(
            f"{CROSSREF_WORKS_URL}/{doi}",
            headers=_polite_headers(),
            timeout=15,
        )
        if r.status_code != 200:
            return {}
        msg = (r.json() or {}).get("message") or {}
        out: dict[str, str] = {}
        raw_abs = msg.get("abstract") or ""
        if raw_abs:
            out["resumen"] = _clean_text(raw_abs, MAX_ABSTRACT_LEN)
        containers = msg.get("container-title") or []
        if containers and isinstance(containers[0], str) and containers[0].strip():
            out["revista"] = containers[0].strip()
        url = msg.get("URL") or ""
        if _is_valid_http_url(url):
            out["url"] = url
        return out
    except Exception:
        return {}


def _extract_subfield_info(work: dict[str, Any]) -> tuple[str, str]:
    topic = work.get("primary_topic") or {}
    sf = topic.get("subfield") or {}
    sf_url = str(sf.get("id") or "")
    sf_id = sf_url.rstrip("/").split("/")[-1] if sf_url else ""
    sf_name = str(sf.get("display_name") or OPENALEX_DISCIPLINAS.get(sf_id, "Social Sciences"))
    return sf_id, sf_name


def _format_authors(work: dict[str, Any]) -> str:
    authorships = work.get("authorships") or []
    names = [
        (a.get("author") or {}).get("display_name", "").strip()
        for a in authorships
        if isinstance(a, dict)
    ]
    names = [n for n in names if n]
    if not names:
        return "Autoría institucional"
    if len(names) > 6:
        return ", ".join(names[:6]) + " et al."
    return ", ".join(names)


def _extract_work_record(work: dict[str, Any]) -> dict[str, Any] | None:
    wid = str(work.get("id") or "").strip()
    title = _clean_text(work.get("title") or "", 260)
    if not wid or not title or len(title) < 12:
        return None

    cited = int(work.get("cited_by_count") or 0)
    if cited <= 0:
        return None

    loc = work.get("primary_location") or {}
    source = loc.get("source") or {}
    source_name = str(source.get("display_name") or "").strip()
    source_type = str(source.get("type") or "").strip().lower()
    if source_type and source_type != "journal":
        return None
    if not source_name:
        return None
    if REJECTED_SOURCES_RE.search(source_name):
        return None

    doi = _normalize_doi(work.get("doi"))
    landing_url = str(loc.get("landing_page_url") or "").strip()
    if doi:
        url = f"https://doi.org/{doi}"
    elif _is_valid_http_url(landing_url):
        url = landing_url
    else:
        return None

    pub_date = str(work.get("publication_date") or "").strip()
    pub_year = work.get("publication_year")
    if not pub_date or not re.match(r"^\d{4}-\d{2}-\d{2}$", pub_date):
        return None
    anio = int(pub_year) if isinstance(pub_year, int) else int(pub_date[:4])

    sf_id, sf_name = _extract_subfield_info(work)
    if sf_id not in OPENALEX_DISCIPLINAS:
        return None

    oa = bool((work.get("open_access") or {}).get("is_oa", False))
    resumen = _reconstruct_abstract(work.get("abstract_inverted_index"))

    return {
        "id": wid,
        "doi": doi,
        "titulo": title,
        "autores": _format_authors(work),
        "anio": anio,
        "fecha_publicacion": pub_date,
        "revista": source_name,
        "cited_by_count": cited,
        "fuente_api": "OpenAlex",
        "open_access": oa,
        "url": url,
        "resumen": resumen,
        "tema_disciplina": sf_name,
        "_subfield_id": sf_id,
    }


def _score_candidate(record: dict[str, Any], cfg: dict[str, Any]) -> float | None:
    if REJECTED_TITLE_LANG_RE.search(record["titulo"]):
        return None
    text = f"{record['titulo']} {record['resumen']} {record['revista']}"
    if cfg["exclude_re"].search(text):
        return None
    if not cfg["require_re"].search(record["titulo"]):
        return None

    cited = max(1, int(record["cited_by_count"]))
    # Base fuerte en impacto real (citas) sin que un único outlier genérico opaque papers relevantes
    score = math.log1p(cited) * 18.0 + min(cited, 150) * 0.12

    # Bonus por subcampos estrictos de Ciencia Política / Administración Pública / Política Ambiental
    sf_id = record.get("_subfield_id", "")
    if sf_id in ("3320", "3321"):
        score += 9.0
    elif sf_id == "2308":
        score += 5.0

    # Bonus por señales de política pública, gobernanza y administración pública
    policy_hits = len(set(m.group(0).lower() for m in POLICY_SIGNAL_RE.finditer(text)))
    score += min(policy_hits * 2.5, 10.0)

    # Bonus por foco temático del observatorio
    boost_hits = len(set(m.group(0).lower() for m in cfg["boost_re"].finditer(text)))
    score += min(boost_hits * 3.0, 12.0)

    # Bonus por relevancia directa a Perú / América Latina
    if LATAM_SIGNAL_RE.search(text):
        score += 11.0

    # Bonus leve por disponer de resumen estructurado y DOI verificable
    if record.get("resumen"):
        score += 3.0
    if record.get("doi"):
        score += 2.0

    # Bonus por título en español o inglés (prioridad editorial del hub)
    if re.search(r"[ñáéíóú]|pol[ií]tica|gesti[oó]n|salud|seguridad|conflicto|gobernanza", record["titulo"], re.I):
        score += 2.5

    return round(score, 3)


def _fetch_candidates_for_obs(
    cfg: dict[str, Any],
    cutoff: str,
    max_date: str,
    session: requests.Session,
) -> list[dict[str, Any]]:
    candidates: dict[str, dict[str, Any]] = {}
    email = os.environ.get("OPENALEX_EMAIL", "").strip()

    for query in cfg["queries"]:
        flt = (
            f"type:article,"
            f"primary_location.source.type:journal,"
            f"language:en|es|pt,"
            f"from_publication_date:{cutoff},"
            f"to_publication_date:{max_date},"
            f"primary_topic.subfield.id:{cfg['subfields']},"
            f"cited_by_count:>0,"
            f"{query}"
        )
        params: dict[str, Any] = {
            "filter": flt,
            "sort": "cited_by_count:desc",
            "per-page": 25,
        }
        if email:
            params["mailto"] = email

        try:
            r = session.get(OPENALEX_WORKS_URL, params=params, headers=_polite_headers(), timeout=REQUEST_TIMEOUT)
            if r.status_code != 200:
                print(
                    f"[WARN] OpenAlex [{cfg['slug']}] HTTP {r.status_code}: {r.text[:160]}",
                    file=sys.stderr,
                )
                continue
            results = (r.json() or {}).get("results") or []
            for work in results:
                rec = _extract_work_record(work)
                if not rec:
                    continue
                if rec["id"] not in candidates:
                    candidates[rec["id"]] = rec
        except Exception as exc:
            print(f"[WARN] Error consultando OpenAlex [{cfg['slug']}]: {exc}", file=sys.stderr)
        time.sleep(0.25)

    return list(candidates.values())


def _select_top_papers(
    candidates: list[dict[str, Any]],
    cfg: dict[str, Any],
    seen_dois: set[str],
    seen_titles: set[str],
    session: requests.Session,
) -> list[dict[str, Any]]:
    scored: list[tuple[float, dict[str, Any]]] = []
    for rec in candidates:
        doi = rec.get("doi") or ""
        tkey = _normalize_title(rec.get("titulo"))
        if (doi and doi in seen_dois) or (tkey and tkey in seen_titles):
            continue
        score = _score_candidate(rec, cfg)
        if score is None:
            continue
        scored.append((score, rec))

    # Ordena por puntuación combinada (impacto citado + pertinencia política/LatAm)
    scored.sort(key=lambda pair: (pair[0], pair[1]["cited_by_count"]), reverse=True)

    selected: list[dict[str, Any]] = []
    for _score, rec in scored:
        if len(selected) >= TOP_N_PER_OBS:
            break
        doi = rec.get("doi") or ""
        tkey = _normalize_title(rec.get("titulo"))
        if (doi and doi in seen_dois) or (tkey and tkey in seen_titles):
            continue

        # Enriquecer con Crossref si falta resumen o revista
        if doi and not rec.get("resumen"):
            cr = _fetch_crossref_enrichment(doi, session)
            if cr.get("resumen"):
                rec["resumen"] = cr["resumen"]
                rec["fuente_api"] = "OpenAlex + Crossref"
            if cr.get("revista") and not rec.get("revista"):
                rec["revista"] = cr["revista"]
            time.sleep(0.15)

        if not rec.get("resumen"):
            rec["resumen"] = (
                f"Artículo publicado en {rec['revista']} ({rec['anio']}), "
                f"clasificado en {rec['tema_disciplina']}, con {rec['cited_by_count']} citas registradas en OpenAlex."
            )

        if doi:
            seen_dois.add(doi)
        if tkey:
            seen_titles.add(tkey)

        clean_rec = {
            "id": rec["id"],
            "doi": doi,
            "titulo": rec["titulo"],
            "autores": rec["autores"],
            "anio": rec["anio"],
            "fecha_publicacion": rec["fecha_publicacion"],
            "revista": rec["revista"],
            "cited_by_count": rec["cited_by_count"],
            "fuente_api": rec["fuente_api"],
            "open_access": rec["open_access"],
            "url": rec["url"],
            "resumen": rec["resumen"],
            "tema_disciplina": rec["tema_disciplina"],
        }
        selected.append(clean_rec)

    return selected


def build_top_papers_payload() -> dict[str, Any]:
    today = datetime.now(timezone.utc).date()
    cutoff = _safe_years_ago(today, 2).isoformat()
    max_date = today.isoformat()

    seen_dois, seen_titles = _load_academico_dedup()
    initial_academico_count = len(seen_dois) + len(seen_titles)

    session = requests.Session()
    observatorios_out: dict[str, list[dict[str, Any]]] = {}

    print(
        f"Consultando OpenAlex ({cutoff} .. {max_date}) | "
        f"Claves previas de academico.json para deduplicación: {initial_academico_count}"
    )

    for cfg in OBSERVATORIOS_CONFIG:
        slug = cfg["slug"]
        candidates = _fetch_candidates_for_obs(cfg, cutoff, max_date, session)
        top = _select_top_papers(candidates, cfg, seen_dois, seen_titles, session)
        observatorios_out[slug] = top
        print(f"  [{slug}] candidatos={len(candidates)} -> seleccionados={len(top)}")
        for i, p in enumerate(top, 1):
            print(
                f"    {i}. [{p['cited_by_count']:>3} citas | {p['fecha_publicacion']} | "
                f"{p['tema_disciplina']}] {p['titulo'][:82]} — {p['revista']}"
            )

    return {
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "ventana_desde": cutoff,
        "ventana_hasta": max_date,
        "frecuencia": "mensual",
        "fuente": "OpenAlex API (con enriquecimiento Crossref)",
        "disciplinas_openalex": OPENALEX_DISCIPLINAS,
        "observatorios": observatorios_out,
    }


def _atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def main() -> int:
    payload = build_top_papers_payload()
    total = sum(len(v) for v in payload["observatorios"].values())
    short = [k for k, v in payload["observatorios"].items() if len(v) < TOP_N_PER_OBS]

    if short:
        print(
            f"[ERROR] Observatorios incompletos (<{TOP_N_PER_OBS} papers): {short}",
            file=sys.stderr,
        )
        return 1

    # Validación final de integridad y cero duplicados
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    for slug, papers in payload["observatorios"].items():
        for p in papers:
            if not _is_valid_http_url(p.get("url", "")):
                print(f"[ERROR] URL inválida en {slug}: {p.get('url')}", file=sys.stderr)
                return 1
            if p.get("cited_by_count", 0) <= 0:
                print(f"[ERROR] Paper sin citas en {slug}: {p.get('titulo')}", file=sys.stderr)
                return 1
            d = _normalize_doi(p.get("doi"))
            t = _normalize_title(p.get("titulo"))
            if (d and d in seen_dois) or (t and t in seen_titles):
                print(f"[ERROR] Duplicado detectado en {slug}: {p.get('titulo')}", file=sys.stderr)
                return 1
            if d:
                seen_dois.add(d)
            if t:
                seen_titles.add(t)

    _atomic_write_json(OUT_FILE, payload)
    print(f"OK: {total} artículos guardados en {OUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
