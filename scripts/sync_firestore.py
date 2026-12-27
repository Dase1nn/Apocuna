"""Sincroniza los datos verificados de Apocuna Hub hacia Cloud Firestore.

Pensado para ejecutarse tanto localmente (con GOOGLE_APPLICATION_CREDENTIALS o ADC)
como desde GitHub Actions (usando el secreto FIREBASE_SERVICE_ACCOUNT).

Estructura en Firestore (optimizada para Plan Spark gratuito: ~7-9 lecturas por visita):
  - apocuna_bundles/meta                  -> conteos y timestamps de sincronización
  - apocuna_bundles/catalog               -> fuentes, evaluaciones, CEPLAN, FEN, observatorios_meta, revistas, escuela
  - apocuna_bundles/observatorios_chunk_N -> chunks de máx. 4 observatorios temáticos ({"items": [...]})
  - apocuna_bundles/fichas_bundle         -> fichas técnicas completas
  - apocuna_bundles/live_feeds            -> noticias, normas prensa, alertas polity, OpenAlex, eventos, observatorios_top_papers
  - apocuna_bundles/normas_bundle         -> últimas 150 fichas oficiales de El Peruano
  - apocuna_bundles/notas                 -> ensayos metodológicos propios con maquetas
  - normas_oficiales/{id}                 -> fichas individuales verificadas de El Peruano (últimas 150)
  - fuentes/{id}                          -> índice individual de fuentes verificadas (listo para RAG)
  - fichas_tecnicas/{id}                  -> índice individual de fichas técnicas (listo para RAG)
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.export_web_bundle import build_bundle


def _init_firestore():
    import firebase_admin
    from firebase_admin import credentials, firestore

    sa_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").lstrip("\ufeff").strip()
    if sa_json:
        cred_info = json.loads(sa_json)
        cred = credentials.Certificate(cred_info)
        if not firebase_admin._apps:
            firebase_admin.initialize_app(cred)
    elif os.environ.get("GOOGLE_APPLICATION_CREDENTIALS"):
        if not firebase_admin._apps:
            firebase_admin.initialize_app()
    else:
        raise RuntimeError(
            "No se encontraron credenciales de Firebase. Define FIREBASE_SERVICE_ACCOUNT "
            "(JSON en GitHub Secrets) o GOOGLE_APPLICATION_CREDENTIALS (ruta local al archivo JSON)."
        )
    return firestore.client()


def _commit_in_batches(
    db,
    items: list[tuple[str, str, dict]],
    batch_size: int = 350,
    merge: bool = True,
) -> int:
    written = 0
    for i in range(0, len(items), batch_size):
        batch = db.batch()
        for col, doc_id, data in items[i : i + batch_size]:
            ref = db.collection(col).document(doc_id)
            batch.set(ref, data, merge=merge)
            written += 1
        batch.commit()
    return written


MAX_FIRESTORE_DOC_BYTES = 900 * 1024  # margen seguro bajo el límite estricto de 1 MiB de Firestore
OBSERVATORIOS_CHUNK_SIZE = 4


def _json_size_bytes(data: dict) -> int:
    return len(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def _validate_doc_sizes(docs: list[tuple[str, str, dict]]) -> None:
    for col, doc_id, data in docs:
        size_b = _json_size_bytes(data)
        size_kb = size_b / 1024.0
        print(f"  [Firestore] {col}/{doc_id}: {size_kb:.1f} KB")
        if size_b > MAX_FIRESTORE_DOC_BYTES:
            raise RuntimeError(
                f"Documento {col}/{doc_id} excede el margen seguro de Firestore "
                f"({size_kb:.1f} KB > {MAX_FIRESTORE_DOC_BYTES / 1024:.0f} KB). "
                "Segmenta la colección antes de sincronizar."
            )


def _chunk_observatorios(observatorios: list[dict], chunk_size: int = OBSERVATORIOS_CHUNK_SIZE) -> list[list[dict]]:
    return [observatorios[i : i + chunk_size] for i in range(0, len(observatorios), chunk_size)]


def sync_all() -> None:
    bundle = build_bundle()
    db = _init_firestore()

    observatorios = bundle["catalog"].get("observatorios", [])
    obs_chunks = _chunk_observatorios(observatorios, OBSERVATORIOS_CHUNK_SIZE)

    catalog_no_fichas = {
        k: v
        for k, v in bundle["catalog"].items()
        if k not in ("fichas_tecnicas", "observatorios")
    }
    catalog_no_fichas["observatorios_meta"] = {
        "chunks": len(obs_chunks),
        "total": len(observatorios),
    }
    live_no_oficiales = {k: v for k, v in bundle["live_feeds"].items() if k != "normas_oficiales"}

    normas_oficiales = bundle["live_feeds"]["normas_oficiales"][:150]
    fichas_tecnicas = bundle["catalog"]["fichas_tecnicas"]
    fuentes = bundle["catalog"]["fuentes"]

    bundle_docs: list[tuple[str, str, dict]] = [
        ("apocuna_bundles", "meta", bundle["meta"]),
        ("apocuna_bundles", "catalog", catalog_no_fichas),
        ("apocuna_bundles", "fichas_bundle", {"items": fichas_tecnicas}),
        ("apocuna_bundles", "live_feeds", live_no_oficiales),
        ("apocuna_bundles", "normas_bundle", {"items": normas_oficiales}),
        ("apocuna_bundles", "notas", {"items": bundle["notas"]}),
    ]
    for idx, chunk in enumerate(obs_chunks, start=1):
        bundle_docs.append(("apocuna_bundles", f"observatorios_chunk_{idx}", {"items": chunk}))

    _validate_doc_sizes(bundle_docs)
    # merge=False reemplaza el documento completo para eliminar el campo legacy `observatorios` de catalog
    n_bundles = _commit_in_batches(db, bundle_docs, merge=False)

    individual_docs: list[tuple[str, str, dict]] = []
    for f in fuentes:
        if f.get("id"):
            individual_docs.append(("fuentes", str(f["id"]), f))
    for ft in fichas_tecnicas:
        if ft.get("id"):
            individual_docs.append(("fichas_tecnicas", str(ft["id"]), ft))
    for n in normas_oficiales:
        if n.get("id"):
            individual_docs.append(("normas_oficiales", str(n["id"]), n))

    n_ind = _commit_in_batches(db, individual_docs)

    valid_norma_ids = {str(n["id"]) for n in normas_oficiales if n.get("id")}
    stale_refs = [
        ref
        for ref in db.collection("normas_oficiales").list_documents()
        if ref.id not in valid_norma_ids
    ]
    deleted = 0
    for i in range(0, len(stale_refs), 350):
        batch = db.batch()
        for ref in stale_refs[i : i + 350]:
            batch.delete(ref)
            deleted += 1
        batch.commit()

    print(
        f"Firestore sincronizado: {n_bundles} bundles + {n_ind} documentos individuales "
        f"({deleted} obsoletos eliminados de normas_oficiales)."
    )


if __name__ == "__main__":
    sync_all()
