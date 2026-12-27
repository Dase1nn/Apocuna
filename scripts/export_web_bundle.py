"""Empaqueta los datos y activos de Apocuna Hub para la aplicación web Firebase (web/public/).

Genera:
  - web/public/data/apocuna_bundle.json (catálogo completo + feeds + normas oficiales + notas)
  - Copia sincronizada de assets/ -> web/public/assets/ (imágenes, maquetas HTML interactivas, SVGs)
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
GEN_DIR = DATA_DIR / "generated"
NOTAS_DIR = DATA_DIR / "notas"
OBSERVATORIOS_DIR = DATA_DIR / "observatorios"
OBSERVATORIOS_ORDER = (
    "seguridad",
    "salud",
    "conflictividad",
    "integridad",
    "infraestructura",
    "educacion",
    "capital_humano",
    "electoral",
    "democracia",
    "trabajo",
    "agro_alimentaria",
)
ASSETS_DIR = ROOT / "assets"
WEB_PUBLIC = ROOT / "web" / "public"
OUT_DATA_DIR = WEB_PUBLIC / "data"
OUT_ASSETS_DIR = WEB_PUBLIC / "assets"


def _read_json(path: Path, default: Any) -> Any:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _load_normas_oficiales() -> list[dict[str, Any]]:
    """Carga y fusiona normas oficiales desde origin/data y disco local (sin perder meses previos)."""
    normas_by_id: dict[str, dict[str, Any]] = {}

    def _merge_items(items: Any, prefer_incoming: bool = False) -> None:
        if not isinstance(items, list):
            return
        for item in items:
            if not isinstance(item, dict) or not item.get("id"):
                continue
            nid = item["id"]
            if nid not in normas_by_id:
                normas_by_id[nid] = item
            elif prefer_incoming:
                prev_ts = _parse_iso_utc(normas_by_id[nid].get("fecha_ia"))
                new_ts = _parse_iso_utc(item.get("fecha_ia"))
                if new_ts and (not prev_ts or new_ts > prev_ts):
                    normas_by_id[nid] = item

    # 1. Fuente histórica autoritativa: origin/data
    try:
        ls = subprocess.run(
            ["git", "ls-tree", "-r", "--name-only", "origin/data", "data/generated/normas_oficiales"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=10,
        )
        if ls.returncode == 0:
            for rel in sorted(line.strip() for line in ls.stdout.splitlines() if line.strip().endswith(".json")):
                show = subprocess.run(
                    ["git", "show", f"origin/data:{rel}"],
                    cwd=ROOT,
                    capture_output=True,
                    timeout=15,
                )
                if show.returncode == 0:
                    payload = json.loads(show.stdout.decode("utf-8"))
                    items = payload.get("normas", []) if isinstance(payload, dict) else payload
                    _merge_items(items, prefer_incoming=True)
    except Exception:
        pass

    # 2. Mezclar copia local sin sobrescribir registros más recientes de origin/data
    local_dir = GEN_DIR / "normas_oficiales"
    if local_dir.is_dir():
        for f in sorted(local_dir.glob("*.json")):
            payload = _read_json(f, {})
            items = payload.get("normas", []) if isinstance(payload, dict) else payload
            _merge_items(items, prefer_incoming=True)

    normas = list(normas_by_id.values())
    normas.sort(key=lambda x: str(x.get("fecha_publicacion") or x.get("fecha") or ""), reverse=True)
    return normas


def write_normas_archive(normas_oficiales: list[dict[str, Any]]) -> tuple[int, int]:
    """Escribe archivos mensuales en web/public/data/normas/YYYY-MM.json + index.json."""
    out_dir = OUT_DATA_DIR / "normas"
    out_dir.mkdir(parents=True, exist_ok=True)
    by_month: dict[str, list[dict[str, Any]]] = {}
    for n in normas_oficiales:
        ym = str(n.get("fecha_publicacion") or n.get("fecha") or "")[:7]
        if len(ym) == 7 and ym[4] == "-":
            by_month.setdefault(ym, []).append(n)
    meses_meta: list[dict[str, Any]] = []
    for ym in sorted(by_month.keys(), reverse=True):
        items = by_month[ym]
        (out_dir / f"{ym}.json").write_text(
            json.dumps(items, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        meses_meta.append({"mes": ym, "count": len(items)})
    index_payload = {
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total": len(normas_oficiales),
        "meses": meses_meta,
    }
    (out_dir / "index.json").write_text(
        json.dumps(index_payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    return len(meses_meta), len(normas_oficiales)


def _load_generated_with_git_fallback(filename: str, default: Any) -> Any:
    """Lee un archivo de data/generated/, prefiriendo origin/data si existe en git, con fallback local."""
    try:
        show = subprocess.run(
            ["git", "show", f"origin/data:data/generated/{filename}"],
            cwd=ROOT,
            capture_output=True,
            timeout=8,
        )
        if show.returncode == 0:
            return json.loads(show.stdout.decode("utf-8"))
    except Exception:
        pass
    return _read_json(GEN_DIR / filename, default)


def _parse_iso_utc(raw: Any) -> datetime | None:
    if not raw or not isinstance(raw, str):
        return None
    s = raw.strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(s)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _load_generated_prefer_newest(filename: str, default: Any) -> Any:
    """Compara `generated_at_utc` entre la copia local y `origin/data` y devuelve la más reciente."""
    local_data = _read_json(GEN_DIR / filename, None)
    git_data: Any = None
    try:
        show = subprocess.run(
            ["git", "show", f"origin/data:data/generated/{filename}"],
            cwd=ROOT,
            capture_output=True,
            timeout=8,
        )
        if show.returncode == 0:
            git_data = json.loads(show.stdout.decode("utf-8"))
    except Exception:
        pass

    if local_data is None and git_data is None:
        return default
    if local_data is None:
        return git_data
    if git_data is None:
        return local_data

    local_ts = _parse_iso_utc(local_data.get("generated_at_utc") if isinstance(local_data, dict) else None)
    git_ts = _parse_iso_utc(git_data.get("generated_at_utc") if isinstance(git_data, dict) else None)

    if local_ts and git_ts:
        return local_data if local_ts >= git_ts else git_data
    if local_ts and not git_ts:
        return local_data
    if git_ts and not local_ts:
        return git_data
    return local_data


def _parse_frontmatter(md_text: str) -> tuple[dict[str, str], str]:
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", md_text, re.S)
    if not match:
        return {}, md_text
    meta: dict[str, str] = {}
    for line in match.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip().strip('"').strip("'")
    return meta, match.group(2).strip()


def _load_notas() -> list[dict[str, Any]]:
    notas: list[dict[str, Any]] = []
    if not NOTAS_DIR.is_dir():
        return notas
    for md_file in sorted(NOTAS_DIR.glob("*.md")):
        raw = md_file.read_text(encoding="utf-8")
        meta, body = _parse_frontmatter(raw)
        first_para = next((p.strip() for p in body.split("\n\n") if p.strip() and not p.strip().startswith("#")), "")
        notas.append(
            {
                "id": md_file.stem,
                "titulo": meta.get("titulo", md_file.stem.replace("_", " ").title()),
                "fecha": meta.get("fecha", ""),
                "tipo": meta.get("tipo", "ENSAYO DE INVESTIGACIÓN"),
                "autor": meta.get("autor", "Apocuna Hub"),
                "imagen": meta.get("imagen", ""),
                "maqueta": meta.get("maqueta", ""),
                "maqueta_altura": int(meta.get("maqueta_altura", "760") or 760),
                "resumen": first_para[:280],
                "contenido_md": body,
            }
        )
    notas.sort(key=lambda x: x.get("fecha", ""), reverse=True)
    return notas


def _load_observatorios() -> list[dict[str, Any]]:
    """Carga catálogos desde data/observatorios/*.json en orden canónico."""
    if not OBSERVATORIOS_DIR.is_dir():
        return []
    items: list[dict[str, Any]] = []
    for f in sorted(OBSERVATORIOS_DIR.glob("*.json")):
        payload = _read_json(f, None)
        if not isinstance(payload, dict):
            continue
        if not payload.get("slug"):
            payload["slug"] = f.stem
        items.append(payload)
    order_idx = {slug: i for i, slug in enumerate(OBSERVATORIOS_ORDER)}
    items.sort(key=lambda x: (order_idx.get(str(x.get("slug", "")), len(order_idx)), str(x.get("slug", ""))))
    return items


def _count_top_papers(payload: Any) -> int:
    """Cuenta artículos tanto en el esquema dual {global, peru} como en el formato legacy de lista."""
    if not isinstance(payload, dict):
        return 0
    obs_map = payload.get("observatorios") or {}
    if not isinstance(obs_map, dict):
        return 0
    total = 0
    for val in obs_map.values():
        if isinstance(val, list):
            total += len(val)
        elif isinstance(val, dict):
            for ambito in ("global", "peru"):
                items = val.get(ambito)
                if isinstance(items, list):
                    total += len(items)
    return total


def build_bundle() -> dict[str, Any]:
    fuentes = _read_json(DATA_DIR / "fuentes.json", [])
    fichas_tecnicas = _read_json(DATA_DIR / "fichas_tecnicas.json", [])
    evaluaciones = _read_json(DATA_DIR / "evaluaciones_politicas.json", [])
    politicas_nacionales = _read_json(DATA_DIR / "politicas_nacionales.json", [])
    informes_sectoriales = _read_json(DATA_DIR / "informes_sectoriales.json", [])
    fen_catalogo = _read_json(DATA_DIR / "fen_catalogo.json", {"impact_cards": [], "master_tools": []})
    observatorios = _load_observatorios()
    revistas_gestion = _read_json(DATA_DIR / "revistas_gestion.json", {"revistas": [], "memorias_congresos": [], "papers_ensayos": []})
    estudiantes = _read_json(DATA_DIR / "estudiantes.json", [])
    cursos = _read_json(DATA_DIR / "cursos.json", [])
    becas = _read_json(DATA_DIR / "becas.json", [])
    eventos = _read_json(DATA_DIR / "eventos.json", [])
    novedades = _read_json(DATA_DIR / "novedades.json", None)

    noticias = _load_generated_with_git_fallback("noticias.json", [])
    normas_prensa = _load_generated_with_git_fallback("normas.json", [])
    polity_alertas = _load_generated_with_git_fallback("polity_alertas.json", [])
    academico = _load_generated_with_git_fallback("academico.json", [])
    eventos_alertas = _load_generated_with_git_fallback("eventos_alertas.json", [])
    observatorios_top_papers = _load_generated_prefer_newest(
        "observatorios_top_papers.json",
        {"observatorios": {}},
    )
    estado = _load_generated_with_git_fallback("estado.json", {})
    normas_oficiales = _load_normas_oficiales()
    notas = _load_notas()
    top_papers_count = _count_top_papers(observatorios_top_papers)

    return {
        "meta": {
            "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "last_sync": estado.get("last_run") or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "estado_pipeline": estado,
            "counts": {
                "fuentes": len(fuentes),
                "fichas_tecnicas": len(fichas_tecnicas),
                "evaluaciones": len(evaluaciones),
                "politicas_nacionales": len(politicas_nacionales),
                "observatorios": len(observatorios),
                "observatorios_top_papers": top_papers_count,
                "normas_oficiales": len(normas_oficiales),
                "normas_prensa": len(normas_prensa),
                "noticias": len(noticias),
                "cursos": len(cursos),
                "becas": len(becas),
                "eventos": len(eventos),
                "notas": len(notas),
            },
        },
        "catalog": {
            "fuentes": fuentes,
            "fichas_tecnicas": fichas_tecnicas,
            "evaluaciones": evaluaciones,
            "politicas_nacionales": politicas_nacionales,
            "informes_sectoriales": informes_sectoriales,
            "fen_catalogo": fen_catalogo,
            "observatorios": observatorios,
            "revistas_gestion": revistas_gestion,
            "estudiantes": estudiantes,
            "cursos": cursos,
            "becas": becas,
            "eventos": eventos,
            "novedades": novedades,
        },
        "live_feeds": {
            "normas_oficiales": normas_oficiales,
            "normas_prensa": normas_prensa,
            "noticias": noticias,
            "polity_alertas": polity_alertas,
            "academico": academico,
            "eventos_alertas": eventos_alertas,
            "observatorios_top_papers": observatorios_top_papers,
        },
        "notas": notas,
    }


def sync_assets() -> int:
    """Copia activos estáticos (imágenes, SVGs, maquetas HTML) a web/public/assets/."""
    OUT_ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    copied = 0
    for src in ASSETS_DIR.rglob("*"):
        if not src.is_file() or src.name == "style.css":
            continue
        rel = src.relative_to(ASSETS_DIR)
        dst = OUT_ASSETS_DIR / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        copied += 1
    return copied


def main() -> None:
    OUT_DATA_DIR.mkdir(parents=True, exist_ok=True)
    bundle = build_bundle()
    all_normas = bundle["live_feeds"]["normas_oficiales"]
    n_months, n_normas = write_normas_archive(all_normas)
    # Mantener el snapshot inicial ágil (últimas 150) mientras el archivo mensual sirve el 100% histórico
    bundle["live_feeds"]["normas_oficiales"] = all_normas[:150]
    out_file = OUT_DATA_DIR / "apocuna_bundle.json"
    out_file.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    copied = sync_assets()
    size_kb = round(out_file.stat().st_size / 1024, 1)
    print(f"Bundle generado: {out_file} ({size_kb} KB) | Activos copiados: {copied}")
    print(f"Archivo mensual de normas: {n_months} meses / {n_normas} normas totales en {OUT_DATA_DIR / 'normas'}")
    print("Conteos:", bundle["meta"]["counts"])


if __name__ == "__main__":
    main()
