import os
import re
import json
import requests
import feedparser
from datetime import datetime, timezone
from time import mktime
from urllib.parse import urlparse

HEADERS = {"User-Agent": "ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna)"}
FEEDS = [
    {"fuente": "Politai", "url": "https://revistas.pucp.edu.pe/index.php/politai/gateway/plugin/WebFeedGatewayPlugin/rss2"},
    {"fuente": "CLACSO", "url": "https://www.clacso.org/feed/"},
]
QUERIES = [
    "gobernanza subnacional Perú",
    "políticas públicas Perú",
    "sociología política Perú",
    "gestión pública Perú",
]


def _root_dir() -> str:
    return os.path.dirname(os.path.dirname(os.path.dirname(__file__)))


def get_known_domains() -> list:
    path = os.path.join(_root_dir(), "data", "fuentes.json")
    domains = ["openalex.org", "api.crossref.org", "doi.org"]
    if not os.path.exists(path):
        return domains
    try:
        with open(path, "r", encoding="utf-8") as f:
            for item in json.load(f):
                u = item.get("url", "")
                if u:
                    domains.append(urlparse(u).netloc.replace("www.", ""))
    except Exception:
        pass
    return domains


def write_fuentes_propuestas(url: str, http_code: int):
    path = os.path.join(_root_dir(), "data", "fuentes_propuestas.json")
    try:
        data = json.load(open(path, "r", encoding="utf-8")) if os.path.exists(path) else []
        if any(item.get("url") == url for item in data):
            return
        data.append({"url": url, "estado": "pendiente", "codigo_http": http_code})
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def _parse_entry_date(entry) -> str:
    if hasattr(entry, "published_parsed") and entry.published_parsed:
        dt_obj = datetime.fromtimestamp(mktime(entry.published_parsed), timezone.utc)
        return dt_obj.isoformat().replace("+00:00", "Z")
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _fetch_rss_feeds(timeout_red: int) -> tuple[list, list]:
    items, errores = [], []
    for f in FEEDS:
        try:
            r = requests.get(f["url"], headers=HEADERS, timeout=timeout_red)
            if r.status_code != 200:
                errores.append(f"{f['fuente']}: HTTP {r.status_code}")
                continue
            for entry in feedparser.parse(r.content).entries[:5]:
                items.append({
                    "id": entry.get("id", entry.link),
                    "titulo": entry.title,
                    "autores": entry.get("author", "Autor Institucional"),
                    "fuente": f["fuente"],
                    "fecha_iso": _parse_entry_date(entry),
                    "url": entry.link,
                    "tipo": "articulo",
                    "resumen": entry.get("summary", "")[:300],
                })
        except Exception as e:
            errores.append(f"{f['fuente']}: Error de conexión ({e})")
    return items, errores


def _is_candidate_domain(domain: str, known_domains: list) -> bool:
    if domain in known_domains:
        return False
    return domain.endswith((".gob.pe", ".edu.pe", ".org.pe", ".org"))


def _normalize_doi(raw_doi: str | None) -> str:
    if not raw_doi:
        return ""
    doi = raw_doi.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "doi:"):
        if doi.startswith(prefix):
            doi = doi[len(prefix):]
    return doi.strip()


def _parse_crossref_date(work: dict) -> str:
    for field in ("published-print", "published-online", "issued", "created"):
        parts = (work.get(field) or {}).get("date-parts") or []
        if parts and isinstance(parts[0], list) and parts[0]:
            nums = parts[0]
            year = int(nums[0])
            month = int(nums[1]) if len(nums) >= 2 else 1
            day = int(nums[2]) if len(nums) >= 3 else 1
            return f"{year:04d}-{month:02d}-{day:02d}T00:00:00Z"
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _fetch_openalex_works(timeout_red: int, known_domains: list) -> tuple[list, list]:
    items, errores = [], []
    email = os.environ.get("OPENALEX_EMAIL", "")
    base_url = "https://api.openalex.org/works"

    for q in QUERIES:
        params = {"search": q, "sort": "publication_date:desc", "per-page": 3}
        if email:
            params["mailto"] = email
        try:
            r = requests.get(base_url, headers=HEADERS, params=params, timeout=timeout_red)
            if r.status_code != 200:
                errores.append(f"OpenAlex ({q}): HTTP {r.status_code}")
                continue
            for work in r.json().get("results", []):
                wid = work.get("id")
                url = (work.get("primary_location") or {}).get("landing_page_url") or wid
                dt = work.get("publication_date", "")
                dt_iso = f"{dt}T00:00:00Z" if dt else datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
                authors = ", ".join(a.get("author", {}).get("display_name", "") for a in work.get("authorships", []))
                doi = _normalize_doi(work.get("doi"))
                if url and url != wid:
                    domain = urlparse(url).netloc.replace("www.", "")
                    if _is_candidate_domain(domain, known_domains):
                        write_fuentes_propuestas(url, 200)
                items.append({
                    "id": wid,
                    "doi": doi,
                    "titulo": work.get("title") or "Sin título",
                    "autores": authors,
                    "fuente": "OpenAlex",
                    "fecha_iso": dt_iso,
                    "url": url,
                    "tipo": "articulo",
                    "resumen": "",
                })
        except Exception as e:
            errores.append(f"OpenAlex ({q}): Error de conexión ({e})")
    return items, errores


def _fetch_crossref_works(timeout_red: int) -> tuple[list, list]:
    items, errores = [], []
    email = os.environ.get("CROSSREF_EMAIL") or os.environ.get("OPENALEX_EMAIL", "")
    base_url = "https://api.crossref.org/works"
    cr_headers = {
        "User-Agent": (
            f"ApocunaBot/1.0 (https://github.com/Dase1nn/Apocuna; mailto:{email})"
            if email
            else HEADERS["User-Agent"]
        )
    }

    for q in QUERIES:
        params = {
            "query": q,
            "rows": 3,
            "sort": "published",
            "order": "desc",
            "filter": "type:journal-article",
        }
        if email:
            params["mailto"] = email
        try:
            r = requests.get(base_url, headers=cr_headers, params=params, timeout=timeout_red)
            if r.status_code != 200:
                errores.append(f"Crossref ({q}): HTTP {r.status_code}")
                continue
            for work in (r.json().get("message") or {}).get("items", []):
                doi = _normalize_doi(work.get("DOI"))
                titles = work.get("title") or []
                title = (titles[0] if titles else "").strip() or "Sin título"
                authors = ", ".join(
                    " ".join(p for p in (a.get("given", ""), a.get("family", "")) if p).strip()
                    for a in (work.get("author") or [])[:5]
                ).strip(", ") or "Autor Institucional"
                container = (work.get("container-title") or [""])[0]
                raw_abstract = (work.get("abstract") or "").strip()
                clean_abstract = " ".join(re.sub(r"<[^>]+>", " ", raw_abstract).split())
                resumen = (
                    clean_abstract[:300]
                    if clean_abstract
                    else (f"Publicado en: {container}" if container else "")
                )
                url = work.get("URL") or (f"https://doi.org/{doi}" if doi else "")
                if not url:
                    continue
                items.append({
                    "id": f"crossref:{doi}" if doi else url,
                    "doi": doi,
                    "titulo": title,
                    "autores": authors,
                    "fuente": "Crossref",
                    "fecha_iso": _parse_crossref_date(work),
                    "url": url,
                    "tipo": "articulo",
                    "resumen": resumen,
                })
        except Exception as e:
            errores.append(f"Crossref ({q}): Error de conexión ({e})")
    return items, errores


def _deduplicate_items(items: list) -> list:
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    unique: list = []
    for item in items:
        doi = _normalize_doi(item.get("doi"))
        title_key = " ".join((item.get("titulo") or "").lower().split())
        if doi and doi in seen_dois:
            continue
        if title_key and title_key in seen_titles:
            continue
        if doi:
            seen_dois.add(doi)
        if title_key:
            seen_titles.add(title_key)
        unique.append(item)
    return unique


def fetch_academico(timeout_red=10):
    rss_items, rss_err = _fetch_rss_feeds(timeout_red)
    oa_items, oa_err = _fetch_openalex_works(timeout_red, get_known_domains())
    cr_items, cr_err = _fetch_crossref_works(timeout_red)
    merged = _deduplicate_items(rss_items + oa_items + cr_items)
    return merged, rss_err + oa_err + cr_err
