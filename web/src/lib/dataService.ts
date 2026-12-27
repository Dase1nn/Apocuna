import type {
  ApocunaBundle,
  FichaTecnica,
  NormaOficial,
  ObservatorioCatalogo,
} from "../types/apocuna";

interface ObservatoriosMeta {
  chunks?: number;
  total?: number;
}

type FirestoreCatalogDoc = Omit<ApocunaBundle["catalog"], "fichas_tecnicas"> & {
  observatorios_meta?: ObservatoriosMeta;
};

let memoryCache: ApocunaBundle | null = null;

function parseBundleTimestamp(bundle: ApocunaBundle | null | undefined): number {
  if (!bundle) return NaN;
  return Date.parse(bundle.meta?.generated_at_utc || "");
}

export function isNewerOrEqualBundle(
  candidate: ApocunaBundle,
  baseline: ApocunaBundle
): boolean {
  const candTs = parseBundleTimestamp(candidate);
  const baseTs = parseBundleTimestamp(baseline);
  if (Number.isFinite(candTs) && Number.isFinite(baseTs)) {
    return candTs >= baseTs;
  }
  if (Number.isFinite(candTs) && !Number.isFinite(baseTs)) {
    return true;
  }
  if (!Number.isFinite(candTs) && Number.isFinite(baseTs)) {
    return false;
  }
  return true;
}

/**
 * Lazy-loads the Firebase/Firestore SDK in a separate chunk so initial page paint
 * stays lean and unblocked.
 */
async function tryLoadFromFirestore(): Promise<ApocunaBundle | null> {
  try {
    const [{ getFirebaseDb }, { doc, getDoc }] = await Promise.all([
      import("./firebase"),
      import("firebase/firestore"),
    ]);
    const db = getFirebaseDb();
    if (!db) return null;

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
    const catDoc = catSnap.data() as FirestoreCatalogDoc;
    const { observatorios_meta: obsMeta, observatorios: legacyObservatorios, ...catRest } = catDoc;

    let observatorios: ObservatorioCatalogo[] = Array.isArray(legacyObservatorios)
      ? legacyObservatorios
      : [];

    const chunkCount = typeof obsMeta?.chunks === "number" ? obsMeta.chunks : 0;
    if (chunkCount > 0) {
      const chunkSnaps = await Promise.all(
        Array.from({ length: chunkCount }, (_, idx) =>
          getDoc(doc(db, "apocuna_bundles", `observatorios_chunk_${idx + 1}`))
        )
      );
      const assembled: ObservatorioCatalogo[] = [];
      for (const snap of chunkSnaps) {
        if (!snap.exists()) continue;
        const items = snap.data().items;
        if (Array.isArray(items)) {
          assembled.push(...(items as ObservatorioCatalogo[]));
        }
      }
      observatorios = assembled;
    }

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
        ...catRest,
        observatorios,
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
  const resp = await fetch("/data/apocuna_bundle.json");
  if (!resp.ok) {
    throw new Error(`No se pudo cargar el catálogo (${resp.status}).`);
  }
  const json = (await resp.json()) as ApocunaBundle;
  json._source = "snapshot";
  return json;
}

/**
 * Stale-while-revalidate: resolves immediately with the CDN-cached static bundle
 * so first render never waits on Firestore, then refreshes silently in background.
 */
export async function loadApocunaBundle(
  onLiveFirestore?: (liveBundle: ApocunaBundle) => void
): Promise<ApocunaBundle> {
  if (memoryCache) return memoryCache;

  let snapshot: ApocunaBundle | null = null;
  try {
    snapshot = await loadFromSnapshot();
    memoryCache = snapshot;
  } catch {
    snapshot = null;
  }

  if (snapshot) {
    if (onLiveFirestore) {
      const scheduleRefresh = () => {
        tryLoadFromFirestore().then((live) => {
          if (!live) return;
          if (!snapshot || isNewerOrEqualBundle(live, snapshot)) {
            if (memoryCache !== live) {
              memoryCache = live;
              onLiveFirestore(live);
            }
          }
        });
      };
      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
          scheduleRefresh,
          { timeout: 1200 }
        );
      } else {
        setTimeout(scheduleRefresh, 250);
      }
    }
    return snapshot;
  }

  const fromFirestore = await tryLoadFromFirestore();
  if (fromFirestore) {
    memoryCache = fromFirestore;
    return fromFirestore;
  }

  throw new Error("No se pudo cargar el catálogo verificado ni conectar con Firestore.");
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

interface NormasArchiveIndex {
  total?: number;
  meses?: Array<{ mes: string; count: number }>;
}

let normasArchiveCache: NormaOficial[] | null = null;
let normasArchivePromise: Promise<NormaOficial[]> | null = null;

/**
 * Carga todos los meses históricos de normas oficiales desde /data/normas/YYYY-MM.json
 * y los fusiona con las normas recientes de Firestore (las más recientes tienen prioridad).
 */
export async function loadAllNormasArchive(
  liveNormas: NormaOficial[]
): Promise<NormaOficial[]> {
  if (!normasArchivePromise) {
    normasArchivePromise = (async () => {
      try {
        const idxResp = await fetch("/data/normas/index.json");
        if (!idxResp.ok) return [];
        const idx = (await idxResp.json()) as NormasArchiveIndex;
        const meses = (idx.meses || []).map((m) => m.mes).filter(Boolean);
        const results = await Promise.all(
          meses.map(async (ym) => {
            try {
              const r = await fetch(`/data/normas/${ym}.json`);
              if (!r.ok) return [] as NormaOficial[];
              const data = (await r.json()) as NormaOficial[];
              return Array.isArray(data) ? data : [];
            } catch {
              return [] as NormaOficial[];
            }
          })
        );
        const merged = new Map<string, NormaOficial>();
        for (const list of results) {
          for (const item of list) {
            if (item?.id) merged.set(item.id, item);
          }
        }
        normasArchiveCache = Array.from(merged.values());
        return normasArchiveCache;
      } catch {
        return [];
      }
    })();
  }

  const archived = normasArchiveCache ?? (await normasArchivePromise);
  if (!archived.length) return liveNormas;

  const byId = new Map<string, NormaOficial>();
  for (const n of archived) {
    if (n?.id) byId.set(n.id, n);
  }
  for (const n of liveNormas) {
    if (n?.id) byId.set(n.id, n);
  }
  return Array.from(byId.values()).sort((a, b) =>
    String(b.fecha_publicacion || b.fecha || "").localeCompare(
      String(a.fecha_publicacion || a.fecha || "")
    )
  );
}
