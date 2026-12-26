export type BookmarkItemType =
  | "norma"
  | "fuente"
  | "ficha_tecnica"
  | "politica_nacional"
  | "evaluacion"
  | "fen"
  | "revista"
  | "nota"
  | "evento"
  | "beca"
  | "curso"
  | "sistema";

export interface BookmarkRecord {
  id: string;
  uid: string;
  itemId: string;
  itemType: BookmarkItemType;
  title: string;
  url?: string;
  folder?: string;
  notes?: string;
  tags?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookmarkInput {
  itemId: string;
  itemType: BookmarkItemType;
  title: string;
  /** URL externa o ruta interna (/norma/:id). Se normaliza a https://... si es relativa para cumplir firestore.rules */
  url?: string;
  folder?: string;
  notes?: string;
  tags?: string[];
}

export const BOOKMARK_TYPE_LABELS: Record<BookmarkItemType, string> = {
  norma: "Norma Legal",
  fuente: "Fuente de Datos",
  ficha_tecnica: "Ficha Técnica",
  politica_nacional: "Política CEPLAN",
  evaluacion: "Evaluación",
  fen: "El Niño / GRD",
  revista: "Revista / Paper",
  nota: "Nota / Ensayo",
  evento: "Evento / Congreso",
  beca: "Beca / Gremio",
  curso: "Curso",
  sistema: "Sistema LOPE",
};

export const SUGGESTED_FOLDERS = [
  "Tesis / Investigación",
  "Normativa clave",
  "Microdatos",
  "Leer después",
  "Sistemas LOPE",
  "GRD y El Niño",
];

function hashShort(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Generates a deterministic Firestore-safe document ID (1..128 chars, [a-zA-Z0-9_-]).
 */
export function makeBookmarkDocId(itemType: BookmarkItemType, itemId: string): string {
  const raw = `${itemType}__${itemId}`.trim();
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
  if (safe.length <= 120) return safe;
  return `${safe.slice(0, 108)}_${hashShort(raw)}`;
}

/**
 * Resolves a bookmark URL to an internal SPA path when it points to Apocuna Hub.
 */
export function resolveBookmarkRoute(bookmark: Pick<BookmarkRecord, "itemType" | "itemId" | "url">): {
  internalPath: string | null;
  externalUrl: string | null;
} {
  const url = (bookmark.url || "").trim();
  if (url) {
    if (url.startsWith("/")) {
      return { internalPath: url, externalUrl: null };
    }
    try {
      const parsed = new URL(url);
      if (
        parsed.hostname === "apocuna.web.app" ||
        parsed.hostname === "apocuna-hub.web.app" ||
        (typeof window !== "undefined" && parsed.origin === window.location.origin)
      ) {
        return {
          internalPath: `${parsed.pathname}${parsed.search}${parsed.hash}`,
          externalUrl: null,
        };
      }
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return { internalPath: null, externalUrl: url };
      }
    } catch {
      // Fallback below
    }
  }

  switch (bookmark.itemType) {
    case "norma":
      return { internalPath: `/norma/${bookmark.itemId}`, externalUrl: null };
    case "ficha_tecnica":
      return { internalPath: `/ficha/${bookmark.itemId}`, externalUrl: null };
    case "nota":
      return { internalPath: `/nota/${bookmark.itemId}`, externalUrl: null };
    case "sistema":
      return { internalPath: `/sistema/${bookmark.itemId}`, externalUrl: null };
    case "fuente":
      return { internalPath: "/datos?tab=datos", externalUrl: null };
    case "politica_nacional":
    case "evaluacion":
      return { internalPath: "/datos?tab=ceplan", externalUrl: null };
    case "fen":
      return { internalPath: "/fen", externalUrl: null };
    case "revista":
      return { internalPath: "/biblioteca?tab=revistas", externalUrl: null };
    case "evento":
      return { internalPath: "/biblioteca?tab=congresos", externalUrl: null };
    case "curso":
      return { internalPath: "/escuela?tab=cursos", externalUrl: null };
    case "beca":
      return { internalPath: "/escuela?tab=becas", externalUrl: null };
    default:
      return { internalPath: "/", externalUrl: null };
  }
}
