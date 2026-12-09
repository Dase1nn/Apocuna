import { doc, getDoc } from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import type { ApocunaBundle, FichaTecnica, NormaOficial } from "../types/apocuna";

let memoryCache: ApocunaBundle | null = null;

async function tryLoadFromFirestore(): Promise<ApocunaBundle | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  try {
    const [metaSnap, catSnap, fichasSnap, feedsSnap, normasSnap, notasSnap] = await Promise.all([
      getDoc(doc(db, "apocuna_bundles", "meta")),
      getDoc(doc(db, "apocuna_bundles", "catalog")),
      getDoc(doc(db, "apocuna_bundles", "fichas_bundle")),
      getDoc(doc(db, "apocuna_bundles", "live_feeds")),
      getDoc(doc(db, "apocuna_bundles", "normas_bundle")),
      getDoc(doc(db, "apocuna_bundles", "notas")),
    ]);

    if (!metaSnap.exists() || !catSnap.exists()) {
      return null;
    }

    const meta = metaSnap.data() as ApocunaBundle["meta"];
    const cat = catSnap.data() as Omit<ApocunaBundle["catalog"], "fichas_tecnicas">;
    const fichas = (fichasSnap.exists() ? fichasSnap.data().items : []) as FichaTecnica[];
    const feeds = feedsSnap.exists()
      ? (feedsSnap.data() as Omit<ApocunaBundle["live_feeds"], "normas_oficiales">)
      : {
          normas_prensa: [],
          noticias: [],
          polity_alertas: [],
          academico: [],
          eventos_alertas: [],
        };
    const normasOficiales = (normasSnap.exists() ? normasSnap.data().items : []) as NormaOficial[];
    const notas = (notasSnap.exists() ? notasSnap.data().items : []) as ApocunaBundle["notas"];

    return {
      meta,
      catalog: {
        ...cat,
        fichas_tecnicas: fichas,
      },
      live_feeds: {
        ...feeds,
        normas_oficiales: normasOficiales,
      },
      notas,
      _source: "firestore",
    };
  } catch (err) {
    console.warn("[Apocuna] Lectura Firestore no disponible, usando snapshot local:", err);
    return null;
  }
}

async function loadFromSnapshot(): Promise<ApocunaBundle> {
  const resp = await fetch("/data/apocuna_bundle.json", { cache: "no-cache" });
  if (!resp.ok) {
    throw new Error(`No se pudo cargar el catálogo (${resp.status}).`);
  }
  const json = (await resp.json()) as ApocunaBundle;
  json._source = "snapshot";
  return json;
}

export async function loadApocunaBundle(
  onLiveFirestore?: (liveBundle: ApocunaBundle) => void
): Promise<ApocunaBundle> {
  if (memoryCache) return memoryCache;

  const snapshotPromise = loadFromSnapshot().catch(() => null);
  const firestorePromise = tryLoadFromFirestore();

  if (onLiveFirestore) {
    firestorePromise.then((live) => {
      if (live) {
        memoryCache = live;
        onLiveFirestore(live);
      }
    });
  }

  const fromFirestore = await Promise.race<ApocunaBundle | null>([
    firestorePromise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
  ]);

  if (fromFirestore) {
    memoryCache = fromFirestore;
    return fromFirestore;
  }

  const fromSnapshot = (await snapshotPromise) ?? (await loadFromSnapshot());
  if (!memoryCache) {
    memoryCache = fromSnapshot;
  }
  return fromSnapshot;
}

export function resolveFichaForItem(
  fichas: FichaTecnica[],
  idOrAlias?: string,
  fallbackUrl?: string
): FichaTecnica | undefined {
  if (!fichas.length) return undefined;
  if (idOrAlias) {
    const direct = fichas.find(
      (f) => f.id === idOrAlias || (f.aliases && f.aliases.includes(idOrAlias))
    );
    if (direct) return direct;
  }
  if (fallbackUrl) {
    const clean = fallbackUrl.trim().replace(/\/+$/, "").toLowerCase();
    return fichas.find(
      (f) => (f.url_oficial || "").trim().replace(/\/+$/, "").toLowerCase() === clean
    );
  }
  return undefined;
}
