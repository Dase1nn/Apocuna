"""Auditoría continua de enlaces, fidelidad de destino y guías de acceso de Apocuna Hub.

Verifica:
1. Estado HTTP en vivo (4xx/5xx/timeouts/errores de conexión) across todos los catálogos JSON.
2. Deriva hacia portadas genéricas / redirecciones silenciosas (URLs que redirigen a `/`
   o a portales genéricos `gob.pe/<entidad>` o que apuntan directamente a un portal
   genérico cuando su título/subtítulo promete un recurso, dataset, informe o herramienta específica).
3. Guías de acceso (`guia_acceso`) faltantes en `data/fichas_tecnicas.json` cuando la
   navegación requiere múltiples pasos, y cobertura de `ficha_id` en `data/fuentes.json`.

Uso:
    python scripts/auditar_fuentes_continuo.py
    python scripts/auditar_fuentes_continuo.py --only-fuentes
    python scripts/auditar_fuentes_continuo.py --strict
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import threading
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
OUT_REPORT = DATA_DIR / "generated" / "reporte_auditoria_fuentes.json"
MANUAL_PATH = DATA_DIR / "links_verificados_manual.json"

BOT_USER_AGENT = "ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna)"
BROWSER_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
)

WAF_TERMS = (
    "cloudwaf",
    "imperva",
    "incapsula",
    "cloudflare ray id",
    "challenge-platform",
    "just a moment",
    "attention required",
    "access denied",
)

# Subdominios cuyo propósito único es la herramienta/repositorio mismo (no portales generales)
DEDICATED_SUBDOMAIN_PREFIXES = (
    "estudiosdeopinion.",
    "repositorio.",
    "api-cepalstat.",
    "busquedas.",
    "enfen.",
    "snirh.",
    "sigrid.",
    "datosabiertos.",
    "infogob.",
    "escale.",
    "censos2017.",
    "proyectos.",
    "estadisticas.",
)

# Palabras clave en título/subtítulo/tipo que prometen un recurso específico más allá de una portada
SPECIFIC_PROMISE_RE = re.compile(
    r"\b("
    r"dataset|datasets|microdatos|base de datos|bases de datos|banco de datos|"
    r"publicaciones|informes|reportes|estudios|encuestas|documentos|investigaciones|"
    r"bolet[ií]n|policy brief|papers|memorias|revistas|"
    r"consulta|buscador|observatorio|tablero|visor|monitoreo|sat[eé]lite|avisos|"
    r"api|series estad[ií]sticas|indicadores|censo|padr[oó]n|"
    r"hojas de vida|financiamiento|gesti[oó]n p[uú]blica|conflictos|alertas|"
    r"evaluaci[oó]n|an[aá]lisis|capacitaci[oó]n|curso|beca"
    r")\b",
    re.IGNORECASE,
)

GOB_PE_ENTITY_RE = re.compile(r"^/(?:institucion/)?[a-z0-9-]+/?$", re.IGNORECASE)
LOCALE_ROOT_RE = re.compile(r"^/(?:es|en|pt|fr|es-es|en-us)?/?$", re.IGNORECASE)
ERROR_OR_LOGIN_PATH_RE = re.compile(
    r"/(?:404|not-found|error|pagina-no-encontrada|login|signin|auth)\b", re.IGNORECASE
)

# Indicadores en fichas técnicas de que acceder al recurso requiere navegación multipaso
MULTISTEP_HINTS_RE = re.compile(
    r"(portal|repositorio|buscador|tablero|visor|consulta|descarga|sistema|api|"
    r"cat[aá]logo|archivo|navegador|base de datos|microdatos|reportes|informes|"
    r"publicaciones|monitoreo|encuestas|evaluaci[oó]n|estad[ií]sticas|"
    r"investigaciones|normas|estaciones|bolet[ií]n|observatorio)",
    re.IGNORECASE,
)


def _read_json(path: Path, default: Any) -> Any:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def load_manual_verified() -> dict[str, dict[str, Any]]:
    payload = _read_json(MANUAL_PATH, {})
    return payload.get("verificados", {}) if isinstance(payload, dict) else {}


def is_manually_verified(url: str, manual_dict: dict[str, Any]) -> bool:
    if not url:
        return False
    clean = url.strip().rstrip("/")
    parsed = urlparse(clean)
    for m_url in manual_dict:
        m_clean = m_url.strip().rstrip("/")
        if m_clean == clean:
            return True
        m_parsed = urlparse(m_clean)
        if m_parsed.netloc == parsed.netloc and m_parsed.path in ("", "/"):
            return True
    return False


def _make_target(
    archivo: str,
    item_id: str,
    titulo: str,
    descripcion: str,
    url: str | None,
    tipo: str = "",
    campo: str = "url",
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    return {
        "archivo": archivo,
        "id": item_id,
        "titulo": (titulo or "").strip(),
        "descripcion": (descripcion or "").strip(),
        "url": url.strip() if isinstance(url, str) and url.strip() else None,
        "tipo": (tipo or "").strip(),
        "campo": campo,
        "extra": extra or {},
    }


def load_audit_targets(only_fuentes: bool = False) -> list[dict[str, Any]]:
    targets: list[dict[str, Any]] = []

    fuentes = _read_json(DATA_DIR / "fuentes.json", [])
    for f in fuentes:
        targets.append(
            _make_target(
                archivo="data/fuentes.json",
                item_id=f.get("id", ""),
                titulo=f.get("nombre", ""),
                descripcion=f.get("descripcion_corta", ""),
                url=f.get("url"),
                tipo=f.get("tipo", ""),
                extra={"bloque": f.get("bloque", ""), "ficha_id": f.get("ficha_id")},
            )
        )

    if only_fuentes:
        return targets

    fichas = _read_json(DATA_DIR / "fichas_tecnicas.json", [])
    for ft in fichas:
        targets.append(
            _make_target(
                archivo="data/fichas_tecnicas.json",
                item_id=ft.get("id", ""),
                titulo=ft.get("nombre", ""),
                descripcion=ft.get("resumen_ejecutivo", ""),
                url=ft.get("url_oficial"),
                tipo=ft.get("categoria", ""),
                campo="url_oficial",
                extra={"aliases": ft.get("aliases", [])},
            )
        )
        for idx, ref in enumerate(ft.get("investigaciones_referencia", []), 1):
            if ref.get("url"):
                targets.append(
                    _make_target(
                        archivo="data/fichas_tecnicas.json",
                        item_id=f"{ft.get('id', '')}#ref_{idx}",
                        titulo=ref.get("titulo", ""),
                        descripcion=ref.get("uso_especifico", ""),
                        url=ref.get("url"),
                        tipo="referencia",
                        campo="investigaciones_referencia",
                    )
                )

    evaluaciones = _read_json(DATA_DIR / "evaluaciones_politicas.json", [])
    for ev in evaluaciones:
        targets.append(
            _make_target(
                archivo="data/evaluaciones_politicas.json",
                item_id=ev.get("id", ""),
                titulo=ev.get("titulo", ""),
                descripcion=f"{ev.get('programa_o_ambito', '')} — {ev.get('politica_publica', '')}",
                url=ev.get("url"),
                tipo=ev.get("tipo_evaluacion", ""),
            )
        )

    fen = _read_json(DATA_DIR / "fen_catalogo.json", {})
    for card in fen.get("impact_cards", []):
        targets.append(
            _make_target(
                archivo="data/fen_catalogo.json",
                item_id=card.get("id", ""),
                titulo=card.get("titulo", ""),
                descripcion=card.get("descripcion", ""),
                url=card.get("url"),
                tipo="impact_card",
            )
        )
    for tool in fen.get("master_tools", []):
        targets.append(
            _make_target(
                archivo="data/fen_catalogo.json",
                item_id=tool.get("id", ""),
                titulo=tool.get("nombre", ""),
                descripcion=tool.get("utilidad", ""),
                url=tool.get("url"),
                tipo=tool.get("categoria", ""),
            )
        )

    cursos = _read_json(DATA_DIR / "cursos.json", [])
    for cur in cursos:
        targets.append(
            _make_target(
                archivo="data/cursos.json",
                item_id=cur.get("id", ""),
                titulo=cur.get("nombre", ""),
                descripcion=cur.get("tema", ""),
                url=cur.get("url"),
                tipo=cur.get("modalidad", "curso"),
            )
        )

    revistas = _read_json(DATA_DIR / "revistas_gestion.json", {})
    for grupo in ("revistas", "memorias_congresos", "papers_ensayos"):
        for item in revistas.get(grupo, []):
            targets.append(
                _make_target(
                    archivo="data/revistas_gestion.json",
                    item_id=item.get("id", ""),
                    titulo=item.get("titulo", ""),
                    descripcion=item.get("descripcion") or item.get("resumen", ""),
                    url=item.get("url"),
                    tipo=item.get("tipo", grupo),
                )
            )

    estudiantes = _read_json(DATA_DIR / "estudiantes.json", [])
    for sub in estudiantes:
        for key in ("tarjetas", "apuntes"):
            for item in sub.get(key, []):
                targets.append(
                    _make_target(
                        archivo="data/estudiantes.json",
                        item_id=item.get("id", ""),
                        titulo=item.get("titulo", ""),
                        descripcion=item.get("descripcion") or item.get("resumen", ""),
                        url=item.get("url"),
                        tipo=key,
                    )
                )

    becas = _read_json(DATA_DIR / "becas.json", [])
    for beca in becas:
        targets.append(
            _make_target(
                archivo="data/becas.json",
                item_id=beca.get("id", ""),
                titulo=beca.get("nombre", ""),
                descripcion=beca.get("institucion", ""),
                url=beca.get("url"),
                tipo=beca.get("tipo", "beca"),
            )
        )

    informes = _read_json(DATA_DIR / "informes_sectoriales.json", [])
    for inf in informes:
        targets.append(
            _make_target(
                archivo="data/informes_sectoriales.json",
                item_id=inf.get("id", ""),
                titulo=inf.get("nombre", ""),
                descripcion=inf.get("descripcion_corta", ""),
                url=inf.get("url"),
                tipo=inf.get("tipo", "informe"),
            )
        )

    return targets


def _is_gob_pe_entity_root(parsed) -> bool:
    host = (parsed.netloc or "").lower()
    if not (host == "gob.pe" or host.endswith(".gob.pe")):
        return False
    if host not in ("gob.pe", "www.gob.pe"):
        return False
    return bool(GOB_PE_ENTITY_RE.match(parsed.path or "/")) and not parsed.query


def _is_generic_root(parsed) -> bool:
    path = parsed.path or "/"
    if parsed.query:
        return False
    if path in ("", "/") or LOCALE_ROOT_RE.match(path):
        return True
    return False


def _is_dedicated_subdomain(parsed) -> bool:
    host = (parsed.netloc or "").lower()
    return any(host.startswith(pref) for pref in DEDICATED_SUBDOMAIN_PREFIXES)


def detect_generic_or_redirect_drift(
    target: dict[str, Any],
    raw_url: str,
    final_url: str | None,
) -> tuple[bool, str | None]:
    """Detecta redirecciones silenciosas a `/` o `gob.pe/<entidad>` o URLs genéricas."""
    orig = urlparse(raw_url)
    final = urlparse(final_url) if final_url else orig

    orig_had_specific_path = (
        not _is_generic_root(orig) and not _is_gob_pe_entity_root(orig)
    )

    if final_url and final_url.rstrip("/") != raw_url.rstrip("/"):
        if ERROR_OR_LOGIN_PATH_RE.search(final.path or ""):
            return True, "redireccion_error_o_login"
        if _is_gob_pe_entity_root(final) and not _is_gob_pe_entity_root(orig):
            return True, "redireccion_gob_pe_entidad"
        if orig_had_specific_path and _is_generic_root(final):
            return True, "redireccion_raiz"

    text_blob = f"{target.get('titulo', '')} {target.get('descripcion', '')} {target.get('tipo', '')}"
    promises_specific = bool(SPECIFIC_PROMISE_RE.search(text_blob))

    # Portales institucionales genéricos en gob.pe/<entidad>
    if _is_gob_pe_entity_root(final):
        # En becas.json, gob.pe/pronabec puede ser aceptable si solo anuncia el programa general,
        # pero en fuentes, fichas, informes y evaluaciones es portal genérico.
        if target["archivo"] != "data/becas.json" or promises_specific:
            return True, "url_generica_gob_pe"

    # Raíz `/` o `/es/` directa en dominios generales cuando el título/subtítulo promete recurso específico
    if _is_generic_root(final) and not _is_dedicated_subdomain(final):
        if promises_specific or target["archivo"] in (
            "data/fuentes.json",
            "data/evaluaciones_politicas.json",
            "data/informes_sectoriales.json",
        ):
            # Excepciones válidas: herramientas cuya URL oficial es su raíz interactiva/repositorio único
            if target["archivo"] == "data/fichas_tecnicas.json" and target["id"] in (
                "windy_ecmwf_gfs",
                "el_peruano_normas",
            ):
                return False, None
            return True, "url_generica_raiz"

    return False, None


class DomainRateLimiter:
    """Asegura intervalo mínimo por dominio permitiendo concurrencia entre dominios distintos."""

    def __init__(self, min_interval: float = 0.8) -> None:
        self.min_interval = min_interval
        self._lock = threading.Lock()
        self._domain_locks: dict[str, threading.Lock] = {}
        self._last_hit: dict[str, float] = {}

    def wait(self, netloc: str) -> None:
        with self._lock:
            dlock = self._domain_locks.setdefault(netloc, threading.Lock())
        with dlock:
            now = time.monotonic()
            elapsed = now - self._last_hit.get(netloc, 0.0)
            if elapsed < self.min_interval:
                time.sleep(self.min_interval - elapsed)
            self._last_hit[netloc] = time.monotonic()


def _read_sample(resp: requests.Response, max_bytes: int = 8192) -> str:
    chunks: list[bytes] = []
    total = 0
    try:
        for chunk in resp.iter_content(chunk_size=4096):
            if not chunk:
                continue
            chunks.append(chunk)
            total += len(chunk)
            if total >= max_bytes:
                break
    except Exception:
        pass
    finally:
        resp.close()
    raw = b"".join(chunks)
    encoding = resp.encoding or "utf-8"
    return raw.decode(encoding, errors="replace")


def _is_waf_block(status_code: int, sample_text: str) -> bool:
    if status_code in (401, 403, 406, 418, 429):
        return True
    sample = (sample_text or "")[:2000].lower()
    if any(t in sample for t in WAF_TERMS) and (status_code != 200 or "captcha" in sample or "cloudflare" in sample):
        return True
    return False


def _fetch_with_fallback(
    url: str,
    limiter: DomainRateLimiter,
    timeout: int = 10,
) -> tuple[dict[str, Any] | None, str | None, str]:
    parsed = urlparse(url)
    netloc = parsed.netloc.lower()
    headers_list = [
        ("bot", {"User-Agent": BOT_USER_AGENT, "Accept": "text/html,application/json;q=0.9,*/*;q=0.8"}),
        ("browser", {
            "User-Agent": BROWSER_USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "es-PE,es;q=0.9,en;q=0.8",
        }),
    ]
    last_info: dict[str, Any] | None = None
    last_err: str | None = None
    used_mode = "bot"

    for mode, hdrs in headers_list:
        limiter.wait(netloc)
        try:
            with requests.get(url, headers=hdrs, timeout=timeout, allow_redirects=True, stream=True) as resp:
                sample = _read_sample(resp)
                waf = _is_waf_block(resp.status_code, sample)
                last_info = {
                    "status_code": resp.status_code,
                    "url": resp.url,
                    "history_len": len(resp.history),
                    "waf": waf,
                }
                used_mode = mode
                if resp.status_code < 400 and not waf:
                    return last_info, None, mode
                if mode == "bot" and (resp.status_code in (401, 403, 406, 418, 429) or waf):
                    continue
                return last_info, None, mode
        except requests.exceptions.Timeout:
            last_err = f"timeout ({timeout}s)"
            break
        except requests.exceptions.SSLError as exc:
            last_err = f"ssl_error: {type(exc).__name__}"
            break
        except requests.exceptions.ConnectionError as exc:
            msg = str(exc).lower()
            if "getaddrinfo failed" in msg or "name or service not known" in msg or "nameresolutionerror" in msg:
                last_err = "dns_error"
                break
            elif "connection refused" in msg:
                last_err = "connection_refused"
                break
            else:
                last_err = f"connection_error: {type(exc).__name__}"
            if mode == "bot":
                continue
        except Exception as exc:
            last_err = f"error: {type(exc).__name__}"
            break

    return last_info, last_err, used_mode


def check_target(
    target: dict[str, Any],
    limiter: DomainRateLimiter,
    manual_dict: dict[str, Any],
) -> dict[str, Any]:
    raw_url = target["url"]
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    res: dict[str, Any] = {
        "archivo": target["archivo"],
        "id": target["id"],
        "campo": target["campo"],
        "titulo": target["titulo"],
        "url": raw_url,
        "http_status": None,
        "estado_http": "",
        "url_final": None,
        "hubo_redireccion": False,
        "drift_generico": False,
        "drift_motivo": None,
        "es_problema": False,
        "verificado_manual": False,
        "modo_consulta": None,
        "fecha_utc": now_utc,
    }

    if not raw_url:
        res["estado_http"] = "sin_url"
        res["es_problema"] = True
        return res

    if not raw_url.startswith(("http://", "https://")):
        res["estado_http"] = "url_invalida"
        res["es_problema"] = True
        return res

    is_manual = is_manually_verified(raw_url, manual_dict)
    res["verificado_manual"] = is_manual

    info, err, mode = _fetch_with_fallback(raw_url, limiter)
    res["modo_consulta"] = mode

    if info is None:
        if err == "dns_error":
            res["estado_http"] = "roto"
            res["http_status"] = err
        elif err and err.startswith("timeout"):
            res["estado_http"] = "ok_waf_manual" if is_manual else "timeout_conexion"
            res["http_status"] = err
        else:
            res["estado_http"] = "ok_waf_manual" if is_manual else "error_conexion"
            res["http_status"] = err or "error_conexion"

        drift, motivo = detect_generic_or_redirect_drift(target, raw_url, None)
        res["drift_generico"] = drift
        res["drift_motivo"] = motivo
        res["es_problema"] = (res["estado_http"] != "ok_waf_manual") or drift
        return res

    code = info["status_code"]
    final_url = info["url"]
    res["http_status"] = code
    res["url_final"] = final_url
    res["hubo_redireccion"] = info["history_len"] > 0 and final_url.rstrip("/") != raw_url.rstrip("/")

    if info["waf"]:
        res["estado_http"] = "ok_waf_manual" if is_manual else "bloqueado_waf"
    elif code in (400, 404, 410):
        res["estado_http"] = "roto"
    elif code >= 500:
        res["estado_http"] = "ok_waf_manual" if is_manual else "error_servidor"
    elif 200 <= code < 400:
        res["estado_http"] = "ok"
    else:
        res["estado_http"] = "roto"

    drift, motivo = detect_generic_or_redirect_drift(target, raw_url, final_url)
    res["drift_generico"] = drift
    res["drift_motivo"] = motivo

    http_bad = res["estado_http"] not in ("ok", "ok_waf_manual")
    res["es_problema"] = http_bad or drift
    return res


def audit_fichas_and_guides() -> dict[str, Any]:
    fichas = _read_json(DATA_DIR / "fichas_tecnicas.json", [])
    fuentes = _read_json(DATA_DIR / "fuentes.json", [])

    alias_to_ficha: dict[str, str] = {}
    fichas_by_id: dict[str, dict[str, Any]] = {}
    fichas_sin_guia: list[dict[str, Any]] = []

    for ft in fichas:
        fid = ft.get("id", "")
        fichas_by_id[fid] = ft
        for al in ft.get("aliases", []):
            alias_to_ficha[al] = fid

        guia = ft.get("guia_acceso") or []
        blob = f"{ft.get('nombre', '')} {ft.get('tipo_insumo', '')} {ft.get('resumen_ejecutivo', '')}"
        requiere_pasos = bool(MULTISTEP_HINTS_RE.search(blob))
        if requiere_pasos and len(guia) < 2:
            fichas_sin_guia.append(
                {
                    "id": fid,
                    "nombre": ft.get("nombre", ""),
                    "url_oficial": ft.get("url_oficial", ""),
                    "pasos_actuales": len(guia),
                    "aliases": ft.get("aliases", []),
                }
            )

    fuentes_sin_ficha_id: list[dict[str, Any]] = []
    fuentes_ficha_invalida: list[dict[str, Any]] = []
    for f in fuentes:
        fid = f.get("id", "")
        ficha_id = f.get("ficha_id")
        if ficha_id:
            if ficha_id not in fichas_by_id:
                fuentes_ficha_invalida.append({"id": fid, "ficha_id": ficha_id, "nombre": f.get("nombre", "")})
        else:
            fuentes_sin_ficha_id.append(
                {
                    "id": fid,
                    "nombre": f.get("nombre", ""),
                    "bloque": f.get("bloque", ""),
                    "ficha_sugerida": alias_to_ficha.get(fid),
                }
            )

    return {
        "total_fichas": len(fichas),
        "fichas_con_guia": len(fichas) - len(fichas_sin_guia),
        "fichas_sin_guia": fichas_sin_guia,
        "fuentes_sin_ficha_id": fuentes_sin_ficha_id,
        "fuentes_ficha_invalida": fuentes_ficha_invalida,
    }


def build_markdown_summary(report: dict[str, Any]) -> str:
    res = report["resumen"]
    guia_info = report["hallazgos_guia_acceso"]
    lines = [
        "## Auditoría Continua de Enlaces y Fidelidad — Apocuna Hub",
        "",
        f"- **Fecha UTC:** {report['generado_utc']}",
        f"- **Modo:** `{report['modo']}`",
        f"- **URLs auditadas:** {res['total_urls']}",
        f"- **OK (incl. WAF verificado manualmente):** {res['ok_total']}",
        f"- **Con problemas (HTTP roto/error/WAF no verificado o deriva genérica):** {res['problemas_total']}",
        f"- **Derivas a portada/portal genérico:** {res['drift_generico_total']}",
        f"- **Problemas en `data/fuentes.json`:** {res['fuentes_problemas_total']}",
        f"- **Fichas sin `guia_acceso` multipaso:** {len(guia_info['fichas_sin_guia'])} / {guia_info['total_fichas']}",
        f"- **Fuentes `f_*` sin `ficha_id`:** {len(guia_info['fuentes_sin_ficha_id'])}",
        "",
    ]

    problemas = [r for r in report["hallazgos_url"] if r["es_problema"]]
    if problemas:
        lines.append("### Hallazgos en URLs")
        lines.append("")
        lines.append("| Archivo | ID | HTTP | Estado | Drift | URL | URL final |")
        lines.append("|---|---|---|---|---|---|---|")
        for p in problemas[:80]:
            drift_txt = p["drift_motivo"] or "-"
            lines.append(
                f"| `{p['archivo']}` | `{p['id']}` | `{p['http_status']}` | "
                f"`{p['estado_http']}` | `{drift_txt}` | {p['url']} | {p['url_final'] or '-'} |"
            )
        lines.append("")
    else:
        lines.append("### Hallazgos en URLs\n\nSin incidencias abiertas.\n")

    if guia_info["fichas_sin_guia"]:
        lines.append("### Fichas técnicas sin `guia_acceso`")
        lines.append("")
        for ft in guia_info["fichas_sin_guia"]:
            lines.append(f"- `{ft['id']}` — {ft['nombre']}")
        lines.append("")

    return "\n".join(lines)


def print_console_summary(report: dict[str, Any]) -> None:
    res = report["resumen"]
    guia = report["hallazgos_guia_acceso"]
    print("=" * 72)
    print(f"AUDITORÍA CONTINUA DE FUENTES ({report['modo']}) — {report['generado_utc']}")
    print("=" * 72)
    print(f"Total URLs auditadas        : {res['total_urls']}")
    print(f"Estados HTTP                : {res['por_estado_http']}")
    print(f"Derivas genéricas/redirect  : {res['drift_generico_total']}")
    print(f"Problemas totales en URLs   : {res['problemas_total']}")
    print(f"Problemas en fuentes.json   : {res['fuentes_problemas_total']}")
    print(f"Fichas sin guia_acceso      : {len(guia['fichas_sin_guia'])} / {guia['total_fichas']}")
    print(f"Fuentes sin ficha_id        : {len(guia['fuentes_sin_ficha_id'])}")

    fuentes_probs = [
        r for r in report["hallazgos_url"] if r["archivo"] == "data/fuentes.json" and r["es_problema"]
    ]
    if fuentes_probs:
        print("\n--- PROBLEMAS EN data/fuentes.json ---")
        for p in fuentes_probs:
            print(
                f"  [{p['id']}] {p['titulo']}\n"
                f"     estado={p['estado_http']} ({p['http_status']}) | drift={p['drift_motivo']}\n"
                f"     url={p['url']}\n"
                f"     final={p['url_final']}"
            )

    otros_probs = [
        r for r in report["hallazgos_url"] if r["archivo"] != "data/fuentes.json" and r["es_problema"]
    ]
    if otros_probs:
        print(f"\n--- PROBLEMAS EN OTROS ARCHIVOS ({len(otros_probs)}) ---")
        for p in otros_probs:
            print(
                f"  [{p['archivo']} :: {p['id']}] estado={p['estado_http']} ({p['http_status']}) "
                f"| drift={p['drift_motivo']} | url={p['url']} -> {p['url_final']}"
            )

    if guia["fichas_sin_guia"]:
        print(f"\n--- FICHAS SIN guia_acceso ({len(guia['fichas_sin_guia'])}) ---")
        for ft in guia["fichas_sin_guia"]:
            print(f"  - {ft['id']} (aliases={ft['aliases']}): {ft['nombre']}")

    if guia["fuentes_sin_ficha_id"]:
        print(f"\n--- FUENTES SIN ficha_id ({len(guia['fuentes_sin_ficha_id'])}) ---")
        for f in guia["fuentes_sin_ficha_id"]:
            print(f"  - {f['id']} -> sugerida={f['ficha_sugerida']} ({f['nombre']})")


def run_audit(only_fuentes: bool = False, workers: int = 8) -> dict[str, Any]:
    manual_dict = load_manual_verified()
    targets = load_audit_targets(only_fuentes=only_fuentes)
    limiter = DomainRateLimiter(min_interval=0.8)

    results_by_idx: dict[int, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=workers) as pool:
        fut_to_idx = {
            pool.submit(check_target, tgt, limiter, manual_dict): idx
            for idx, tgt in enumerate(targets)
        }
        for fut in as_completed(fut_to_idx):
            idx = fut_to_idx[fut]
            results_by_idx[idx] = fut.result()

    hallazgos = [results_by_idx[i] for i in range(len(targets))]
    guia_info = audit_fichas_and_guides()

    estado_counts = dict(Counter(r["estado_http"] for r in hallazgos))
    por_archivo: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "problemas": 0, "drift": 0})
    for r in hallazgos:
        bucket = por_archivo[r["archivo"]]
        bucket["total"] += 1
        if r["es_problema"]:
            bucket["problemas"] += 1
        if r["drift_generico"]:
            bucket["drift"] += 1

    fuentes_problemas = [
        r for r in hallazgos if r["archivo"] == "data/fuentes.json" and r["es_problema"]
    ]
    ok_total = sum(1 for r in hallazgos if r["estado_http"] in ("ok", "ok_waf_manual") and not r["drift_generico"])

    report = {
        "generado_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "modo": "only-fuentes" if only_fuentes else "completo",
        "resumen": {
            "total_urls": len(hallazgos),
            "ok_total": ok_total,
            "problemas_total": sum(1 for r in hallazgos if r["es_problema"]),
            "drift_generico_total": sum(1 for r in hallazgos if r["drift_generico"]),
            "fuentes_problemas_total": len(fuentes_problemas),
            "por_estado_http": estado_counts,
            "por_archivo": dict(por_archivo),
        },
        "hallazgos_guia_acceso": guia_info,
        "hallazgos_url": hallazgos,
    }
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Auditoría continua de enlaces y fidelidad de recursos.")
    parser.add_argument("--only-fuentes", action="store_true", help="Auditar únicamente URLs de data/fuentes.json")
    parser.add_argument("--workers", type=int, default=8, help="Hilos concurrentes entre dominios")
    parser.add_argument("--markdown-out", type=str, default="", help="Ruta opcional para guardar resumen Markdown")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Retornar código 1 si existen problemas en data/fuentes.json",
    )
    args = parser.parse_args()

    report = run_audit(only_fuentes=args.only_fuentes, workers=args.workers)

    OUT_REPORT.parent.mkdir(parents=True, exist_ok=True)
    OUT_REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print_console_summary(report)
    print(f"\nReporte guardado en: {OUT_REPORT}")

    md_summary = build_markdown_summary(report)
    step_summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "").strip()
    if step_summary_path:
        with open(step_summary_path, "a", encoding="utf-8") as fh:
            fh.write(md_summary + "\n")
    if args.markdown_out:
        Path(args.markdown_out).write_text(md_summary, encoding="utf-8")

    if args.strict and report["resumen"]["fuentes_problemas_total"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
