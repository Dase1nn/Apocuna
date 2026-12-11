#!/usr/bin/env python3
"""
Ensambla y valida los 11 Sistemas Administrativos del Estado (LOPE).

Lee `data/sistemas_fichas/apunte_001.json` .. `apunte_011.json`, valida el
contrato de datos (`sistemas_schema_spec.md`), verifica que ninguna `url_oficial`
sea una portada genérica, calcula el conteo real de palabras de `ensayo_md`,
genera `web/public/data/sistemas_administrativos.json` y sincroniza `url`,
`resumen` y `titulo` en `data/estudiantes.json` y
`web/public/data/apocuna_bundle.json`.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
FICHAS_DIR = ROOT / "data" / "sistemas_fichas"
OUT_BUNDLE = ROOT / "web" / "public" / "data" / "sistemas_administrativos.json"
ESTUDIANTES_JSON = ROOT / "data" / "estudiantes.json"
APOCUNA_BUNDLE = ROOT / "web" / "public" / "data" / "apocuna_bundle.json"

EXPECTED_IDS = [f"apunte_{i:03d}" for i in range(1, 12)]

FORBIDDEN_GENERIC_URLS = {
    "https://www.mef.gob.pe",
    "http://www.mef.gob.pe",
    "https://mef.gob.pe",
    "https://www.gob.pe/ceplan",
    "https://gob.pe/ceplan",
    "https://www.gob.pe/servir",
    "https://gob.pe/servir",
    "https://www.gob.pe/contraloria",
    "https://gob.pe/contraloria",
    "https://www.gob.pe/procuraduria",
    "https://gob.pe/procuraduria",
}

REQUIRED_TOP_STRINGS = [
    "id",
    "slug",
    "sistema",
    "titulo_oficial",
    "normativa_base",
    "ente_rector",
    "ambito_afsp",
    "curso_referencia",
    "url_oficial",
    "url_oficial_label",
    "url_auditoria_nota",
    "resumen_corto",
    "ensayo_md",
]

REQUIRED_TOP_LISTS = [
    "soportes_informaticos",
    "principios_clave",
    "recursos_oficiales",
    "datos_apocuna",
    "referencias_apa",
]

VALID_DIRECTIONS = {"entrada", "salida", "bidireccional"}


def normalize_url(url: str) -> str:
    return url.strip().rstrip("/").lower()


def is_forbidden_generic_url(url: str) -> bool:
    return normalize_url(url) in FORBIDDEN_GENERIC_URLS


def count_markdown_words(md_text: str) -> int:
    if not md_text:
        return 0
    text = re.sub(r"```[\s\S]*?```", " ", md_text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"^#{1,6}\s+", "", text, flags=re.MULTILINE)
    text = re.sub(r"(\*\*|__)(.*?)\1", r"\2", text)
    text = re.sub(r"(\*|_)(.*?)\1", r"\2", text)
    text = re.sub(r"^>\s?", "", text, flags=re.MULTILINE)
    words = [w for w in re.split(r"\s+", text.strip()) if w]
    return len(words)


def validate_ficha(expected_id: str, data: dict[str, Any]) -> tuple[list[str], list[str], int]:
    errors: list[str] = []
    warnings: list[str] = []

    if data.get("id") != expected_id:
        errors.append(f"id='{data.get('id')}' no coincide con '{expected_id}'")

    for field in REQUIRED_TOP_STRINGS:
        val = data.get(field)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"Campo string requerido vacío o ausente: '{field}'")

    for field in REQUIRED_TOP_LISTS:
        val = data.get(field)
        if not isinstance(val, list) or len(val) == 0:
            errors.append(f"Lista requerida vacía o ausente: '{field}'")

    url_oficial = str(data.get("url_oficial") or "").strip()
    if url_oficial:
        if not re.match(r"^https?://", url_oficial, flags=re.IGNORECASE):
            errors.append(f"url_oficial inválida (sin http/https): '{url_oficial}'")
        elif is_forbidden_generic_url(url_oficial):
            errors.append(f"url_oficial es una portada genérica prohibida: '{url_oficial}'")

    # Recursos oficiales
    recursos = data.get("recursos_oficiales")
    if isinstance(recursos, list):
        if len(recursos) < 3:
            warnings.append(f"recursos_oficiales tiene {len(recursos)} items (recomendado 3–5)")
        for idx, rec in enumerate(recursos):
            if not isinstance(rec, dict):
                errors.append(f"recursos_oficiales[{idx}] no es objeto")
                continue
            for k in ("titulo", "tipo", "url", "descripcion"):
                if not isinstance(rec.get(k), str) or not rec[k].strip():
                    errors.append(f"recursos_oficiales[{idx}].{k} vacío o ausente")

    # Datos Apocuna
    datos_ap = data.get("datos_apocuna")
    if isinstance(datos_ap, list):
        for idx, d in enumerate(datos_ap):
            if not isinstance(d, dict):
                errors.append(f"datos_apocuna[{idx}] no es objeto")
                continue
            for k in ("titulo", "ruta_interna", "nota"):
                if not isinstance(d.get(k), str) or not d[k].strip():
                    errors.append(f"datos_apocuna[{idx}].{k} vacío o ausente")

    # Guía interactiva
    guia = data.get("guia_interactiva")
    if not isinstance(guia, dict):
        errors.append("Objeto requerido 'guia_interactiva' ausente o inválido")
    else:
        if not isinstance(guia.get("subtitulo"), str) or not guia["subtitulo"].strip():
            errors.append("guia_interactiva.subtitulo ausente o vacío")

        fases = guia.get("fases")
        if not isinstance(fases, list) or len(fases) == 0:
            errors.append("guia_interactiva.fases ausente o vacío")
        else:
            if not (4 <= len(fases) <= 7):
                warnings.append(f"guia_interactiva.fases tiene {len(fases)} fases (recomendado 4–7)")
            for idx, f in enumerate(fases):
                if not isinstance(f, dict):
                    errors.append(f"fases[{idx}] no es objeto")
                    continue
                for k in ("nombre", "periodo", "actor_responsable", "soporte_ti", "explicacion"):
                    if not isinstance(f.get(k), str) or not f[k].strip():
                        errors.append(f"fases[{idx}].{k} vacío o ausente")
                for k in ("insumos", "productos"):
                    if not isinstance(f.get(k), list) or len(f[k]) == 0:
                        errors.append(f"fases[{idx}].{k} lista vacía o ausente")

        conexiones = guia.get("conexiones_intersistemicas")
        if not isinstance(conexiones, list) or len(conexiones) == 0:
            errors.append("guia_interactiva.conexiones_intersistemicas ausente o vacío")
        else:
            for idx, c in enumerate(conexiones):
                if not isinstance(c, dict):
                    errors.append(f"conexiones[{idx}] no es objeto")
                    continue
                for k in ("sistema_id", "sistema_nombre", "mecanismo", "explicacion"):
                    if not isinstance(c.get(k), str) or not c[k].strip():
                        errors.append(f"conexiones[{idx}].{k} vacío o ausente")
                if c.get("direccion") not in VALID_DIRECTIONS:
                    errors.append(
                        f"conexiones[{idx}].direccion='{c.get('direccion')}' inválida "
                        f"(use {sorted(VALID_DIRECTIONS)})"
                    )

        vinculos = guia.get("vinculos_ciencia_politica")
        if not isinstance(vinculos, list) or len(vinculos) == 0:
            errors.append("guia_interactiva.vinculos_ciencia_politica ausente o vacío")
        else:
            for idx, v in enumerate(vinculos):
                if not isinstance(v, dict):
                    errors.append(f"vinculos_cp[{idx}] no es objeto")
                    continue
                for k in ("area_cp", "explicacion"):
                    if not isinstance(v.get(k), str) or not v[k].strip():
                        errors.append(f"vinculos_cp[{idx}].{k} vacío o ausente")
                for k in ("sectores_estado", "conceptos"):
                    if not isinstance(v.get(k), list) or len(v[k]) == 0:
                        errors.append(f"vinculos_cp[{idx}].{k} lista vacía o ausente")

        cuellos = guia.get("cuellos_botella")
        if not isinstance(cuellos, list) or len(cuellos) == 0:
            errors.append("guia_interactiva.cuellos_botella ausente o vacío")
        else:
            if len(cuellos) != 3:
                warnings.append(f"cuellos_botella tiene {len(cuellos)} escenarios (esperado 3)")
            for idx, cb in enumerate(cuellos):
                if not isinstance(cb, dict):
                    errors.append(f"cuellos_botella[{idx}] no es objeto")
                    continue
                for k in (
                    "escenario",
                    "fase_afectada",
                    "sintoma",
                    "causa_institucional",
                    "evidencia_dato",
                    "palanca_mejora",
                ):
                    if not isinstance(cb.get(k), str) or not cb[k].strip():
                        errors.append(f"cuellos_botella[{idx}].{k} vacío o ausente")

    # Problema crítico
    prob = data.get("problema_critico")
    if not isinstance(prob, dict):
        errors.append("Objeto requerido 'problema_critico' ausente o inválido")
    else:
        for k in ("titulo", "resumen_evidencia"):
            if not isinstance(prob.get(k), str) or not prob[k].strip():
                errors.append(f"problema_critico.{k} vacío o ausente")
        inds = prob.get("indicadores_clave")
        if not isinstance(inds, list) or len(inds) == 0:
            errors.append("problema_critico.indicadores_clave ausente o vacío")
        else:
            for idx, ind in enumerate(inds):
                if not isinstance(ind, dict):
                    errors.append(f"indicadores_clave[{idx}] no es objeto")
                    continue
                for k in ("etiqueta", "valor", "fuente_anio"):
                    if not isinstance(ind.get(k), str) or not ind[k].strip():
                        errors.append(f"indicadores_clave[{idx}].{k} vacío o ausente")

    # Ensayo y conteo de palabras
    ensayo_md = str(data.get("ensayo_md") or "")
    word_count = count_markdown_words(ensayo_md)
    h2_count = len(re.findall(r"^##\s+", ensayo_md, flags=re.MULTILINE))
    if h2_count < 5:
        warnings.append(f"ensayo_md tiene {h2_count} encabezados '##' (esperado 5 secciones)")
    if word_count < 1150 or word_count > 1450:
        warnings.append(
            f"ensayo_md tiene {word_count} palabras (rango objetivo: 1,150–1,450 palabras)"
        )

    refs = data.get("referencias_apa")
    if isinstance(refs, list) and len(refs) < 4:
        warnings.append(f"referencias_apa tiene {len(refs)} entradas (mínimo recomendado: 4)")

    return errors, warnings, word_count


def sync_estudiantes_catalog(by_id: dict[str, dict[str, Any]]) -> tuple[int, int]:
    updated_estudiantes = 0
    updated_bundle = 0

    if ESTUDIANTES_JSON.exists():
        est_data = json.loads(ESTUDIANTES_JSON.read_text(encoding="utf-8"))
        for sub in est_data:
            if sub.get("id") == "est_sub_5" and isinstance(sub.get("apuntes"), list):
                for ap in sub["apuntes"]:
                    ficha = by_id.get(ap.get("id", ""))
                    if ficha:
                        ap["url"] = ficha["url_oficial"]
                        ap["resumen"] = ficha["resumen_corto"]
                        ap["titulo"] = ficha["titulo_oficial"]
                        updated_estudiantes += 1
        ESTUDIANTES_JSON.write_text(
            json.dumps(est_data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    if APOCUNA_BUNDLE.exists():
        bundle = json.loads(APOCUNA_BUNDLE.read_text(encoding="utf-8"))
        estudiantes = bundle.get("catalog", {}).get("estudiantes", [])
        for sub in estudiantes:
            if sub.get("id") == "est_sub_5" and isinstance(sub.get("apuntes"), list):
                for ap in sub["apuntes"]:
                    ficha = by_id.get(ap.get("id", ""))
                    if ficha:
                        ap["url"] = ficha["url_oficial"]
                        ap["resumen"] = ficha["resumen_corto"]
                        ap["titulo"] = ficha["titulo_oficial"]
                        updated_bundle += 1
        APOCUNA_BUNDLE.write_text(
            json.dumps(bundle, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    return updated_estudiantes, updated_bundle


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Valida y ensambla las 11 fichas de Sistemas Administrativos (LOPE)."
    )
    parser.add_argument(
        "--allow-partial",
        action="store_true",
        help="Permite ensamblar aunque falten algunos archivos apunte_001..apunte_011.",
    )
    args = parser.parse_args()

    items: list[dict[str, Any]] = []
    by_id: dict[str, dict[str, Any]] = {}
    missing_files: list[str] = []
    total_errors = 0
    total_warnings = 0
    word_counts: list[tuple[str, str, int]] = []

    print("=" * 72)
    print("APOCUNA HUB — Ensamblado y Auditoría de los 11 Sistemas Administrativos")
    print("=" * 72)

    for expected_id in EXPECTED_IDS:
        fpath = FICHAS_DIR / f"{expected_id}.json"
        if not fpath.exists():
            missing_files.append(str(fpath.relative_to(ROOT)))
            print(f"[FALTA] {expected_id}: no existe {fpath.relative_to(ROOT)}")
            continue

        try:
            data = json.loads(fpath.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            total_errors += 1
            print(f"[ERROR] {expected_id}: JSON inválido — {exc}")
            continue

        errors, warnings, wc = validate_ficha(expected_id, data)
        data["palabras_ensayo"] = wc
        word_counts.append((expected_id, str(data.get("sistema", "")), wc))

        status = "OK" if not errors else "ERROR"
        print(
            f"[{status:5s}] {expected_id} | {str(data.get('sistema', '')):<30s} | "
            f"{wc:4d} palabras | URL: {data.get('url_oficial', '')}"
        )

        for err in errors:
            total_errors += 1
            print(f"        ✗ {err}")
        for warn in warnings:
            total_warnings += 1
            print(f"        ! {warn}")

        items.append(data)
        by_id[expected_id] = data

    print("-" * 72)
    if word_counts:
        total_words = sum(w for _, _, w in word_counts)
        avg_words = total_words / len(word_counts)
        print(
            f"Fichas cargadas: {len(items)}/{len(EXPECTED_IDS)} | "
            f"Palabras totales ensayos: {total_words:,} (promedio: {avg_words:.0f})"
        )
    print(f"Errores críticos: {total_errors} | Advertencias: {total_warnings}")

    if missing_files and not args.allow_partial:
        print(
            f"\n[ABORTADO] Faltan {len(missing_files)} archivos de fichas. "
            "Usa --allow-partial solo para pruebas intermedias."
        )
        return 1

    if total_errors > 0:
        print("\n[ABORTADO] Corrige los errores críticos antes de escribir el bundle.")
        return 1

    OUT_BUNDLE.parent.mkdir(parents=True, exist_ok=True)
    bundle_payload = {
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "total": len(items),
        "items": items,
        "by_id": by_id,
    }
    OUT_BUNDLE.write_text(
        json.dumps(bundle_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"\n[OK] Bundle escrito en: {OUT_BUNDLE.relative_to(ROOT)}")

    upd_est, upd_bun = sync_estudiantes_catalog(by_id)
    print(
        f"[OK] Sincronizado: {upd_est} entradas en data/estudiantes.json | "
        f"{upd_bun} entradas en web/public/data/apocuna_bundle.json"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
