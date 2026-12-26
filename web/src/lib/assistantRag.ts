import type { ApocunaBundle } from "../types/apocuna";
import type { SistemaFicha, SistemasBundle } from "../types/sistema";
import { normalizeText, searchApocunaGlobal, type SearchHit } from "./searchEngine";

export type RagItemTipo =
  | "norma"
  | "ficha"
  | "sistema_lope"
  | "politica_ceplan"
  | "fen"
  | "biblioteca";

export interface RagContextItem {
  id: string;
  tipo: RagItemTipo;
  titulo: string;
  resumen: string;
  ruta_interna: string;
  url_oficial?: string;
  fuente?: string;
}

export interface AssistantCitationLink {
  titulo: string;
  detalle: string;
  ruta_interna: string;
}

export interface AssistantStructuredResponse {
  enfoque_problema: string;
  normativa_revisar: AssistantCitationLink[];
  sistemas_lope_involucrados: AssistantCitationLink[];
  microdatos_fichas: AssistantCitationLink[];
  siguientes_pasos: string[];
  advertencia_alcance?: string;
}

export interface AssistantQuota {
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
  allowed: boolean;
}

export interface AssistantApiResponse {
  answer: AssistantStructuredResponse;
  quota: AssistantQuota;
  model: string;
}

const STOPWORDS = new Set([
  "de",
  "la",
  "el",
  "los",
  "las",
  "en",
  "del",
  "por",
  "para",
  "con",
  "una",
  "uno",
  "unos",
  "unas",
  "que",
  "como",
  "cual",
  "cuales",
  "sobre",
  "entre",
  "hacia",
  "desde",
  "estado",
  "peru",
  "peruano",
  "peruana",
  "publico",
  "publica",
  "publicos",
  "publicas",
  "politica",
  "politicas",
  "problema",
  "pregunta",
  "investigacion",
  "tesis",
  "impacto",
  "efecto",
  "efectos",
  "puedo",
  "puede",
  "como",
  "donde",
  "cuando",
  "porque",
  "este",
  "esta",
  "estos",
  "estas",
]);

let sistemasCache: SistemaFicha[] | null = null;

async function loadSistemasForRag(): Promise<SistemaFicha[]> {
  if (sistemasCache) return sistemasCache;
  try {
    const res = await fetch("/data/sistemas_administrativos.json");
    if (!res.ok) return [];
    const parsed = (await res.json()) as SistemasBundle;
    sistemasCache = Array.isArray(parsed.items) ? parsed.items : [];
    return sistemasCache;
  } catch {
    return [];
  }
}

export function extractKeywords(query: string): string[] {
  const norm = normalizeText(query);
  const tokens = norm
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
  return Array.from(new Set(tokens)).slice(0, 10);
}

function classifyHitTipo(hit: SearchHit): RagItemTipo | null {
  const to = hit.to || "";
  const mod = normalizeText(hit.module);
  if (to.startsWith("/norma/") || mod.includes("norma")) return "norma";
  if (to.startsWith("/sistema/") || mod.includes("lope")) return "sistema_lope";
  if (to.includes("tab=ceplan") || mod.includes("ceplan") || mod.includes("evaluacion")) {
    return "politica_ceplan";
  }
  if (
    to.startsWith("/observatorio/") ||
    to.startsWith("/observatorios") ||
    to.startsWith("/fen") ||
    mod.includes("observatorio") ||
    mod.includes("nino") ||
    mod.includes("fen")
  ) {
    return "fen";
  }
  if (to.startsWith("/ficha/") || mod.includes("datos")) return "ficha";
  if (to.startsWith("/nota/") || mod.includes("biblioteca")) return "biblioteca";
  return null;
}

function scoreTokensInText(tokens: string[], text: string): number {
  if (!tokens.length || !text) return 0;
  const hay = normalizeText(text);
  let score = 0;
  for (const token of tokens) {
    if (hay.includes(token)) score += 3;
  }
  return score;
}

export async function buildAssistantRagContext(
  query: string,
  bundle: ApocunaBundle
): Promise<RagContextItem[]> {
  const keywords = extractKeywords(query);
  const sistemas = await loadSistemasForRag();

  // Consultar el buscador con la frase completa y con los términos clave individuales
  const hitScores = new Map<string, { hit: SearchHit; aggScore: number }>();

  const accumulateHits = (searchTerm: string, weight: number, limit: number) => {
    const found = searchApocunaGlobal(bundle, searchTerm, limit);
    for (const hit of found) {
      const key = `${hit.to}::${hit.title}`;
      const prev = hitScores.get(key);
      const nextScore = hit.score * weight;
      if (!prev || nextScore > prev.aggScore) {
        hitScores.set(key, { hit, aggScore: (prev?.aggScore || 0) + nextScore });
      } else {
        prev.aggScore += nextScore * 0.5;
      }
    }
  };

  accumulateHits(query, 1.2, 30);
  for (const kw of keywords.slice(0, 6)) {
    accumulateHits(kw, 1.0, 20);
  }

  const rankedHits = Array.from(hitScores.values())
    .sort((a, b) => b.aggScore - a.aggScore)
    .map((entry) => entry.hit);

  const buckets: Record<RagItemTipo, RagContextItem[]> = {
    norma: [],
    ficha: [],
    sistema_lope: [],
    politica_ceplan: [],
    fen: [],
    biblioteca: [],
  };

  const seenRoutes = new Set<string>();

  for (const hit of rankedHits) {
    const tipo = classifyHitTipo(hit);
    if (!tipo || tipo === "sistema_lope") continue;
    const dedupKey = `${tipo}:${hit.to}:${hit.title}`;
    if (seenRoutes.has(dedupKey)) continue;
    seenRoutes.add(dedupKey);

    buckets[tipo].push({
      id: hit.id,
      tipo,
      titulo: hit.title,
      resumen: hit.matchReason
        ? `${hit.subtitle}. Coincidencia: ${hit.matchReason}`
        : hit.subtitle,
      ruta_interna: hit.to,
      url_oficial: hit.externalUrl,
      fuente: hit.module,
    });
  }

  // Puntuar los 11 sistemas LOPE con su ficha enriquecida + problema crítico + Ciencia Política
  const rankedSistemas = sistemas
    .map((sis) => {
      const blob = [
        sis.sistema,
        sis.titulo_oficial,
        sis.resumen_corto,
        sis.problema_critico?.titulo || "",
        sis.problema_critico?.resumen_evidencia || "",
        ...(sis.guia_interactiva?.vinculos_ciencia_politica || []).flatMap((v) => [
          v.area_cp,
          ...v.sectores_estado,
          ...v.conceptos,
        ]),
      ].join(" ");
      return {
        sis,
        score: scoreTokensInText(keywords, blob),
      };
    })
    .sort((a, b) => b.score - a.score);

  for (const { sis } of rankedSistemas.slice(0, 4)) {
    const indicadores = (sis.problema_critico?.indicadores_clave || [])
      .slice(0, 2)
      .map((ind) => `${ind.etiqueta}: ${ind.valor} (${ind.fuente_anio})`)
      .join("; ");
    buckets.sistema_lope.push({
      id: sis.id,
      tipo: "sistema_lope",
      titulo: sis.titulo_oficial,
      resumen: `${sis.resumen_corto} Ente rector: ${sis.ente_rector}. Problema crítico: ${
        sis.problema_critico?.titulo || ""
      }${indicadores ? ` [${indicadores}]` : ""}`,
      ruta_interna: `/sistema/${sis.id}`,
      url_oficial: sis.url_oficial,
      fuente: "Sistemas Administrativos (LOPE)",
    });
  }

  // Inyectar observatorios temáticos directos si coinciden con las palabras clave de la consulta
  const catalogObservatorios = bundle.catalog.observatorios || [];
  const coveredObsSlugs = new Set<string>();
  for (const obs of catalogObservatorios) {
    coveredObsSlugs.add(obs.slug);
    const obsBlob = [
      obs.slug,
      obs.nombre,
      obs.nombre_corto,
      obs.subtitulo,
      obs.enfoque_experto || "",
      obs.pilar_analitico?.titulo || "",
      obs.pilar_analitico?.resumen || "",
      ...(obs.referencias_apocuna?.radar_keywords || []),
      ...(obs.visores_principales || []).map((v) => `${v.titulo} ${v.entidad}`),
      ...(obs.proyectos_comunidad || []).map((p) => `${p.titulo} ${p.autor_colectivo || p.organizacion || ""}`),
      ...(obs.caja_herramientas || []).map((h) => `${h.nombre} ${h.institucion} ${h.categoria}`),
      ...(obs.documentos_gestion || []).map((d) => `${d.titulo} ${d.institucion} ${d.norma_o_codigo || ""}`),
    ].join(" ");
    const obsScore = scoreTokensInText(keywords, obsBlob);
    if (obsScore > 0) {
      const obsRoute = obs.slug === "fen" ? "/fen" : `/observatorio/${obs.slug}`;
      const dedupKey = `fen:${obsRoute}:${obs.nombre}`;
      if (!seenRoutes.has(dedupKey)) {
        seenRoutes.add(dedupKey);
        buckets.fen.unshift({
          id: `obs_${obs.slug}`,
          tipo: "fen",
          titulo: obs.nombre,
          resumen: `${obs.subtitulo}${obs.pilar_analitico?.titulo ? ` · Pilar: ${obs.pilar_analitico.titulo}` : ""}`,
          ruta_interna: obsRoute,
          fuente: "Observatorios",
        });
      }
    }
  }

  // Cobertura garantizada para observatorios nuevos mientras se sincroniza el bundle
  const fallbackObservatorios = [
    {
      slug: "integridad",
      titulo: "Observatorio de Integridad, Justicia y Contrataciones",
      resumen:
        "CONOSCE/OECE, SEACE, Índice de Capacidad Preventiva (ICP-PCM), RNSSC, UIF-Perú, CPI y V-Dem.",
      keywordsText:
        "integridad justicia contrataciones conosce oece seace rnssc icp uif cpi v-dem corrupcion anticorrupcion ley 32069 proetica",
    },
    {
      slug: "infraestructura",
      titulo: "Observatorio de Infraestructura, Transporte y Conectividad",
      resumen:
        "INFOBRAS, SSI Invierte.pe, OSITRAN, PUNKU-OSIPTEL, ONSV, APN y World Bank LPI.",
      keywordsText:
        "infraestructura transporte conectividad infobras obras paralizadas ssi invierte cui ositran punku osiptel onsv apn puertos lpi logistica banda ancha",
    },
  ];
  for (const fb of fallbackObservatorios) {
    if (coveredObsSlugs.has(fb.slug)) continue;
    if (scoreTokensInText(keywords, `${fb.titulo} ${fb.resumen} ${fb.keywordsText}`) > 0) {
      const obsRoute = `/observatorio/${fb.slug}`;
      const dedupKey = `fen:${obsRoute}:${fb.titulo}`;
      if (!seenRoutes.has(dedupKey)) {
        seenRoutes.add(dedupKey);
        buckets.fen.unshift({
          id: `obs_${fb.slug}`,
          tipo: "fen",
          titulo: fb.titulo,
          resumen: fb.resumen,
          ruta_interna: obsRoute,
          fuente: "Observatorios",
        });
      }
    }
  }

  // Fallbacks garantizados para que siempre exista base real de Apocuna en el RAG
  if (buckets.norma.length === 0) {
    for (const norma of (bundle.live_feeds.normas_oficiales || []).slice(0, 3)) {
      buckets.norma.push({
        id: norma.id,
        tipo: "norma",
        titulo: `${norma.tipo || "Norma"} ${norma.numero || ""} — ${norma.entidad}`.trim(),
        resumen: `${norma.sumilla} (${norma.fecha_publicacion || norma.fecha || ""})`,
        ruta_interna: `/norma/${norma.id}`,
        url_oficial: norma.url_oficial,
        fuente: "El Peruano",
      });
    }
  }

  if (buckets.ficha.length === 0) {
    for (const ficha of (bundle.catalog.fichas_tecnicas || []).slice(0, 3)) {
      buckets.ficha.push({
        id: ficha.id,
        tipo: "ficha",
        titulo: ficha.nombre,
        resumen: `${ficha.institucion}: ${ficha.resumen_ejecutivo || ficha.categoria}`,
        ruta_interna: `/ficha/${ficha.id}`,
        url_oficial: ficha.url_oficial,
        fuente: "Fichas Técnicas",
      });
    }
  }

  // Selección balanceada (máx. 16 ítems)
  const selected: RagContextItem[] = [
    ...buckets.norma.slice(0, 4),
    ...buckets.ficha.slice(0, 4),
    ...buckets.sistema_lope.slice(0, 3),
    ...buckets.politica_ceplan.slice(0, 2),
    ...buckets.fen.slice(0, 3),
  ];

  if (selected.length < 16 && buckets.biblioteca.length > 0) {
    selected.push(...buckets.biblioteca.slice(0, 16 - selected.length));
  }

  return selected.slice(0, 16);
}

export function getAssistantApiBaseUrl(): string {
  return (import.meta.env.VITE_ASSISTANT_API_URL || "").trim().replace(/\/+$/, "");
}

export async function fetchAssistantQuota(idToken: string): Promise<AssistantQuota | null> {
  const baseUrl = getAssistantApiBaseUrl();
  if (!baseUrl) return null;
  const response = await fetch(`${baseUrl}/api/quota`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { quota?: AssistantQuota };
  return payload.quota || null;
}

export async function callAssistantApi(
  query: string,
  ragContext: RagContextItem[],
  idToken: string
): Promise<AssistantApiResponse> {
  const baseUrl = getAssistantApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "Falta configurar VITE_ASSISTANT_API_URL con la URL de tu Worker de Cloudflare."
    );
  }

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      query,
      ragContext,
    }),
  });

  const payload = (await response.json()) as {
    answer?: AssistantStructuredResponse;
    quota?: AssistantQuota;
    model?: string;
    message?: string;
    error?: string;
  };

  if (!response.ok || !payload.answer || !payload.quota) {
    throw new Error(
      payload.message || payload.error || `Error del asistente (HTTP ${response.status}).`
    );
  }

  return {
    answer: payload.answer,
    quota: payload.quota,
    model: payload.model || "gemini-3.5-flash-lite",
  };
}
