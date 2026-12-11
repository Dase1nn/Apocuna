"""Sincroniza los datos verificados de Apocuna Hub hacia Cloud Firestore.

Pensado para ejecutarse tanto localmente (con GOOGLE_APPLICATION_CREDENTIALS o ADC)
como desde GitHub Actions (usando el secreto FIREBASE_SERVICE_ACCOUNT).

Estructura en Firestore (optimizada para Plan Spark gratuito: ~6 lecturas por visita):
  - apocuna_bundles/meta          -> conteos y timestamps de sincronización
  - apocuna_bundles/catalog       -> fuentes, evaluaciones, CEPLAN, FEN, revistas, escuela
  - apocuna_bundles/fichas_bundle -> 41 fichas técnicas completas
  - apocuna_bundles/live_feeds    -> noticias, normas prensa, alertas polity, OpenAlex, eventos
  - apocuna_bundles/normas_bundle -> últimas 150 fichas oficiales de El Peruano
  - apocuna_bundles/notas         -> ensayos metodológicos propios con maquetas
  - normas_oficiales/{id}         -> fichas individuales verificadas de El Peruano (últimas 150)
  - fuentes/{id}                  -> índice individual de fuentes verificadas (listo para RAG)
  - fichas_tecnicas/{id}          -> índice individual de fichas técnicas (listo para RAG)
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


def _commit_in_batches(db, items: list[tuple[str, str, dict]], batch_size: int = 350) -> int:
    written = 0
    for i in range(0, len(items), batch_size):
        batch = db.batch()
        for col, doc_id, data in items[i : i + batch_size]:
            ref = db.collection(col).document(doc_id)
            batch.set(ref, data, merge=True)
            written += 1
        batch.commit()
    return written


def sync_all() -> None:
    bundle = build_bundle()
    db = _init_firestore()

    catalog_no_fichas = {k: v for k, v in bundle["catalog"].items() if k != "fichas_tecnicas"}
    live_no_oficiales = {k: v for k, v in bundle["live_feeds"].items() if k != "normas_oficiales"}

    normas_oficiales = bundle["live_feeds"]["normas_oficiales"][:150]
    fichas_tecnicas = bundle["catalog"]["fichas_tecnicas"]
    fuentes = bundle["catalog"]["fuentes"]

    bundle_docs = [
        ("apocuna_bundles", "meta", bundle["meta"]),
        ("apocuna_bundles", "catalog", catalog_no_fichas),
        ("apocuna_bundles", "fichas_bundle", {"items": fichas_tecnicas}),
        ("apocuna_bundles", "live_feeds", live_no_oficiales),
        ("apocuna_bundles", "normas_bundle", {"items": normas_oficiales}),
        ("apocuna_bundles", "notas", {"items": bundle["notas"]}),
    ]
    n_bundles = _commit_in_batches(db, bundle_docs)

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
