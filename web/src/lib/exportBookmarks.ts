import type {
  ApocunaBundle,
  BecaItem,
  CursoItem,
  EstudianteApunte,
  EvaluacionPolitica,
  EventoItem,
  FeedItem,
  FichaTecnica,
  FuenteItem,
  MemoriaCongreso,
  NormaOficial,
  NotaEnsayo,
  PaperEnsayo,
  PoliticaNacional,
  RevistaItem,
} from "../types/apocuna";
import {
  BOOKMARK_TYPE_LABELS,
  resolveBookmarkRoute,
  type BookmarkRecord,
} from "../types/bookmark";

export type ExportFormat = "md" | "txt" | "pdf";
export type ExportGroupBy = "carpeta" | "tipo" | "ninguno";

export interface ExportOptions {
  format: ExportFormat;
  groupBy: ExportGroupBy;
  /** Incluye cita formateada en APA 7.ª edición */
  includeApa: boolean;
  /** Incluye nota personal y carpeta del usuario */
  includeNotas: boolean;
  /** Incluye ficha técnica / metadatos completos del catálogo real de Apocuna */
  includeFicha: boolean;
  /** Incluye enlaces oficiales y permalink de Apocuna Hub */
  includeLinks: boolean;
  /** Incluye portada con fecha, conteos por tipo e índice */
  includeResumen: boolean;
  /** Agrega casillas [ ] de seguimiento de lectura (útil en Markdown/PDF) */
  includeChecklist: boolean;
  /** Agrega bloque BibTeX al final (en MD/TXT) para Overleaf/Zotero */
  includeBibtex: boolean;
  /** Título personalizado del documento exportado */
  docTitle?: string;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: "md",
  groupBy: "carpeta",
  includeApa: true,
  includeNotas: true,
  includeFicha: true,
  includeLinks: true,
  includeResumen: true,
  includeChecklist: false,
  includeBibtex: false,
  docTitle: "Mis guardados — Apocuna Hub",
};

interface FichaSection {
  label: string;
  value?: string;
  bullets?: string[];
}

interface EnrichedBookmark {
  bookmark: BookmarkRecord;
  typeLabel: string;
  folderLabel: string;
  author: string;
  year: string;
  dateHuman: string;
  container: string;
  officialUrl: string;
  apocunaUrl: string;
  apaPlain: string;
  apaHtml: string;
  apaMd: string;
  bibtexKey: string;
  bibtex: string;
  fichaSections: FichaSection[];
}

const APOCUNA_ORIGIN = "https://apocuna.web.app";

function cleanStr(val?: string | number | null): string {
  return String(val ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractYear(rawDate?: string | number | null): string {
  const s = cleanStr(rawDate);
  const m = s.match(/(19|20)\d{2}/);
  return m ? m[0] : "s. f.";
}

function formatDateEs(rawDate?: string | number | null): string {
  const s = cleanStr(rawDate);
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const months = [
      "enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ];
    const mIdx = Number(iso[2]) - 1;
    const day = Number(iso[3]);
    if (mIdx >= 0 && mIdx < 12 && day >= 1 && day <= 31) {
      return `${iso[1]}, ${day} de ${months[mIdx]}`;
    }
  }
  return s;
}

function makeBibtexKey(author: string, year: string, title: string, idx: number): string {
  const a = cleanStr(author)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12) || "apocuna";
  const y = /^\d{4}$/.test(year) ? year : "sf";
  const t = cleanStr(title)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .find((w) => w.length >= 4) || `ref${idx}`;
  return `${a}${y}${t}`;
}

function escapeBib(val: string): string {
  return cleanStr(val).replace(/[{}]/g, "");
}

function findSistemaById(bundle: ApocunaBundle, id: string): EstudianteApunte | undefined {
  for (const sub of bundle.catalog?.estudiantes || []) {
    for (const item of sub.apuntes || []) {
      if (item.id === id) return item;
    }
    for (const item of sub.tarjetas || []) {
      if (item.id === id) return item;
    }
  }
  return undefined;
}

function findTopPaperById(bundle: ApocunaBundle, id: string): {
  titulo: string;
  autores?: string;
  anio?: number | string;
  journal?: string;
  doi?: string;
  url?: string;
  abstract_corto?: string;
} | undefined {
  const payload = bundle.live_feeds?.observatorios_top_papers;
  if (!payload?.observatorios) return undefined;
  for (const obs of Object.values(payload.observatorios)) {
    const all = Array.isArray(obs)
      ? obs
      : [...(obs.peru || []), ...(obs.global || [])];
    const hit = all.find((p) => p.id === id || (p.doi && id.includes(p.doi)));
    if (hit) {
      return {
        titulo: hit.titulo,
        autores: hit.autores,
        anio: hit.anio,
        journal: hit.revista,
        doi: hit.doi,
        url: hit.url,
        abstract_corto: hit.resumen,
      };
    }
  }
  return undefined;
}

function ensurePeriod(text: string): string {
  const t = cleanStr(text);
  if (!t) return "";
  return /[.?!]$/.test(t) ? t : `${t}.`;
}

function buildApaParts(params: {
  author: string;
  datePart: string;
  title: string;
  container?: string;
  url?: string;
}): { plain: string; md: string; html: string } {
  const author = ensurePeriod(params.author || "Apocuna Hub");
  const datePart = cleanStr(params.datePart) || "s. f.";
  const title = ensurePeriod(params.title || "Sin título");
  const container = cleanStr(params.container);
  const url = cleanStr(params.url);

  const plainParts = [author, `(${datePart}).`, title];
  if (container && container.toLowerCase() !== params.author.toLowerCase()) {
    plainParts.push(ensurePeriod(container));
  }
  if (url) plainParts.push(url);

  const mdTitle = `*${title.replace(/\.$/, "")}*.`;
  const mdParts = [author, `(${datePart}).`, mdTitle];
  if (container && container.toLowerCase() !== params.author.toLowerCase()) {
    mdParts.push(ensurePeriod(container));
  }
  if (url) mdParts.push(`[${url}](${url})`);

  const htmlParts = [
    escapeHtml(author),
    `(${escapeHtml(datePart)}).`,
    `<em>${escapeHtml(title.replace(/\.$/, ""))}</em>.`,
  ];
  if (container && container.toLowerCase() !== params.author.toLowerCase()) {
    htmlParts.push(escapeHtml(ensurePeriod(container)));
  }
  if (url) {
    const safeUrl = escapeHtml(url);
    htmlParts.push(`<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a>`);
  }

  return {
    plain: plainParts.join(" "),
    md: mdParts.join(" "),
    html: htmlParts.join(" "),
  };
}

function buildFichaForFichaTecnica(f: FichaTecnica): FichaSection[] {
  const secs: FichaSection[] = [];
  if (f.resumen_ejecutivo) secs.push({ label: "Resumen ejecutivo", value: f.resumen_ejecutivo });
  const metaBits = [
    f.institucion && `Institución: ${f.institucion}`,
    f.categoria && `Categoría: ${f.categoria}`,
    f.tipo_insumo && `Tipo de insumo: ${f.tipo_insumo}`,
    f.frecuencia && `Frecuencia: ${f.frecuencia}`,
    f.acceso && `Acceso: ${f.acceso}`,
  ].filter(Boolean) as string[];
  if (metaBits.length) secs.push({ label: "Metadatos", bullets: metaBits });

  if (f.alcance_cobertura) {
    const c = f.alcance_cobertura;
    const cob = [
      c.unidad_analisis && `Unidad de análisis: ${c.unidad_analisis}`,
      c.cobertura_geografica && `Cobertura geográfica: ${c.cobertura_geografica}`,
      c.cobertura_temporal && `Cobertura temporal: ${c.cobertura_temporal}`,
      c.llaves_cruce && `Llaves de cruce: ${c.llaves_cruce}`,
    ].filter(Boolean) as string[];
    if (cob.length) secs.push({ label: "Alcance y cobertura", bullets: cob });
  }

  if (f.contenido_variables?.descripcion) {
    secs.push({ label: "Variables y estructura", value: f.contenido_variables.descripcion });
  }
  if (f.contenido_variables?.modulos_principales?.length) {
    secs.push({ label: "Módulos principales", bullets: f.contenido_variables.modulos_principales });
  }
  if (f.guia_acceso?.length) secs.push({ label: "Cómo acceder / extraer", bullets: f.guia_acceso });
  if (f.interpretacion_indicadores?.length) {
    secs.push({ label: "Cómo interpretar indicadores", bullets: f.interpretacion_indicadores });
  }
  if (f.precauciones_metodologicas?.length) {
    secs.push({ label: "Precauciones metodológicas", bullets: f.precauciones_metodologicas });
  }
  return secs;
}

function buildFichaForNorma(n: NormaOficial): FichaSection[] {
  const secs: FichaSection[] = [];
  const meta = [
    n.entidad && `Entidad: ${n.entidad}`,
    n.tipo && `Tipo: ${n.tipo}`,
    (n.numero || n.numero_raw) && `Número: ${n.numero || n.numero_raw}`,
    (n.fecha_publicacion || n.fecha) && `Publicado: ${n.fecha_publicacion || n.fecha}`,
    n.eje && `Eje: ${n.eje}`,
    n.subtema && `Subtema: ${n.subtema}`,
    n.prioridad && `Prioridad: ${n.prioridad}`,
  ].filter(Boolean) as string[];
  if (meta.length) secs.push({ label: "Datos de la norma", bullets: meta });
  if (n.sumilla) secs.push({ label: "Sumilla", value: n.sumilla });
  if (n.que_dispone) secs.push({ label: "Qué dispone", value: n.que_dispone });
  if (n.repercusiones_esperadas?.length) {
    secs.push({
      label: "Repercusiones esperadas",
      bullets: n.repercusiones_esperadas.map((r) =>
        r.articulo ? `${r.efecto} (${r.articulo})` : r.efecto
      ),
    });
  }
  if (n.preguntas_a_verificar?.length) {
    secs.push({ label: "Preguntas a verificar", bullets: n.preguntas_a_verificar });
  }
  return secs;
}

export function enrichBookmarks(bookmarks: BookmarkRecord[], bundle?: ApocunaBundle | null): EnrichedBookmark[] {
  return bookmarks.map((b, idx) => {
    const typeLabel = BOOKMARK_TYPE_LABELS[b.itemType] || b.itemType;
    const folderLabel = cleanStr(b.folder) || "Sin carpeta";
    const { internalPath, externalUrl } = resolveBookmarkRoute(b);
    const apocunaUrl = internalPath ? `${APOCUNA_ORIGIN}${internalPath}` : `${APOCUNA_ORIGIN}/guardados`;

    let author = "Apocuna Hub";
    let datePart = "s. f.";
    let year = "s. f.";
    let container = "Apocuna Hub";
    let title = cleanStr(b.title);
    let officialUrl = externalUrl || "";
    let fichaSections: FichaSection[] = [];

    if (bundle) {
      if (b.itemType === "ficha_tecnica") {
        const f = bundle.catalog?.fichas_tecnicas?.find((x) => x.id === b.itemId);
        if (f) {
          title = f.nombre || title;
          author = f.institucion || author;
          container = f.categoria ? `Apocuna Hub — ${f.categoria}` : "Apocuna Hub — Fichas Técnicas";
          officialUrl = f.url_oficial || officialUrl;
          fichaSections = buildFichaForFichaTecnica(f);
        }
      } else if (b.itemType === "norma") {
        const n = bundle.live_feeds?.normas_oficiales?.find((x) => x.id === b.itemId);
        if (n) {
          title = [n.tipo, n.numero || n.numero_raw, n.sumilla].filter(Boolean).join(" — ") || title;
          author = n.entidad || "Diario Oficial El Peruano";
          const dRaw = n.fecha_publicacion || n.fecha || n.anio;
          year = extractYear(dRaw);
          datePart = formatDateEs(dRaw) || year;
          container = "Diario Oficial El Peruano";
          officialUrl = n.url_oficial || officialUrl;
          fichaSections = buildFichaForNorma(n);
        }
      } else if (b.itemType === "nota") {
        const nota: NotaEnsayo | undefined = bundle.notas?.find((x) => x.id === b.itemId);
        if (nota) {
          title = nota.titulo || title;
          author = nota.autor || "Apocuna Hub";
          year = extractYear(nota.fecha);
          datePart = formatDateEs(nota.fecha) || year;
          container = `Apocuna Hub — ${nota.tipo || "Notas y Ensayos"}`;
          fichaSections = [
            {
              label: "Resumen del ensayo",
              value: nota.resumen,
            },
            {
              label: "Metadatos",
              bullets: [
                nota.tipo && `Tipo: ${nota.tipo}`,
                nota.fecha && `Fecha: ${nota.fecha}`,
                nota.maqueta && "Incluye recurso interactivo integrado",
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "sistema") {
        const sis = findSistemaById(bundle, b.itemId);
        if (sis) {
          title = sis.sistema || sis.titulo || sis.nombre || title;
          author = sis.institucion || sis.fuente || "Estado peruano — LOPE";
          container = "Sistemas Administrativos del Estado (LOPE) — Apocuna Hub";
          officialUrl = sis.url || officialUrl;
          fichaSections = [
            ...(sis.resumen || sis.descripcion || sis.descripcion_corta
              ? [{ label: "Descripción", value: sis.resumen || sis.descripcion || sis.descripcion_corta }]
              : []),
            {
              label: "Metadatos",
              bullets: [
                sis.normativa && `Base legal: ${sis.normativa}`,
                sis.institucion && `Ente rector: ${sis.institucion}`,
                sis.frecuencia && `Frecuencia: ${sis.frecuencia}`,
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "fuente") {
        const fu: FuenteItem | undefined =
          bundle.catalog?.fuentes?.find((x) => x.id === b.itemId) ||
          bundle.catalog?.informes_sectoriales?.find((x) => x.id === b.itemId);
        if (fu) {
          title = fu.nombre || title;
          author = fu.institucion || author;
          container = `Apocuna Hub — ${fu.bloque || "Fuente oficial"}`;
          officialUrl = fu.url || officialUrl;
          fichaSections = [
            ...(fu.descripcion_corta ? [{ label: "Descripción", value: fu.descripcion_corta }] : []),
            {
              label: "Metadatos",
              bullets: [
                fu.institucion && `Institución: ${fu.institucion}`,
                fu.tipo && `Tipo: ${fu.tipo}`,
                fu.bloque && `Bloque: ${fu.bloque}`,
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "politica_nacional") {
        const pol: PoliticaNacional | undefined = bundle.catalog?.politicas_nacionales?.find((x) => x.id === b.itemId);
        if (pol) {
          title = pol.nombre || title;
          author = pol.entidad_rectora || "CEPLAN";
          year = extractYear(pol.norma_aprobacion);
          datePart = year;
          container = "CEPLAN — Políticas Nacionales";
          officialUrl = pol.url_oficial || officialUrl;
          fichaSections = [
            {
              label: "Metadatos",
              bullets: [
                pol.tipo && `Tipo: ${pol.tipo}`,
                pol.norma_aprobacion && `Norma de aprobación: ${pol.norma_aprobacion}`,
                pol.entidad_rectora && `Ente rector: ${pol.entidad_rectora}`,
                pol.estado && `Estado: ${pol.estado}`,
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "evaluacion") {
        const ev: EvaluacionPolitica | undefined = bundle.catalog?.evaluaciones?.find((x) => x.id === b.itemId);
        if (ev) {
          title = ev.titulo || title;
          author = ev.entidad_evaluadora || "Evaluación de política pública";
          year = extractYear(ev.anio);
          datePart = year;
          container = ev.tipo_evaluacion || "Evaluación de Política Pública";
          officialUrl = ev.url || officialUrl;
          fichaSections = [
            ...(ev.hallazgo_clave ? [{ label: "Hallazgo clave", value: ev.hallazgo_clave }] : []),
            {
              label: "Metadatos",
              bullets: [
                ev.programa_o_ambito && `Programa / ámbito: ${ev.programa_o_ambito}`,
                ev.politica_publica && `Política: ${ev.politica_publica}`,
                ev.tipo_evaluacion && `Tipo: ${ev.tipo_evaluacion}`,
                ev.anio && `Año: ${ev.anio}`,
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "curso") {
        const c: CursoItem | undefined = bundle.catalog?.cursos?.find((x) => x.id === b.itemId);
        if (c) {
          title = c.nombre || title;
          author = c.proveedor || author;
          container = "Apocuna Hub — Escuela Pública";
          officialUrl = c.url || officialUrl;
          fichaSections = [
            {
              label: "Metadatos",
              bullets: [
                `Proveedor: ${c.proveedor}`,
                `Modalidad: ${c.modalidad}`,
                `Costo: ${c.costo}`,
                `Idioma: ${c.idioma}`,
                c.certificacion && `Certificación: ${c.certificacion}`,
                c.tema && `Tema: ${c.tema}`,
              ].filter(Boolean) as string[],
            },
          ];
        }
      } else if (b.itemType === "beca") {
        const bc: BecaItem | undefined = bundle.catalog?.becas?.find((x) => x.id === b.itemId);
        if (bc) {
          title = bc.nombre || title;
          author = bc.institucion || author;
          year = extractYear(bc.verificado_en);
          datePart = year;
          container = "Apocuna Hub — Becas y Colegios";
          officialUrl = bc.url || officialUrl;
          fichaSections = [
            {
              label: "Metadatos",
              bullets: [`Institución: ${bc.institucion}`, `Tipo: ${bc.tipo}`],
            },
          ];
        }
      } else if (b.itemType === "revista") {
        const rev: RevistaItem | undefined = bundle.catalog?.revistas_gestion?.revistas?.find((x) => x.id === b.itemId);
        const pap: PaperEnsayo | undefined = bundle.catalog?.revistas_gestion?.papers_ensayos?.find((x) => x.id === b.itemId);
        const top = findTopPaperById(bundle, b.itemId);
        const acFeed: FeedItem | undefined = bundle.live_feeds?.academico?.find((x) => x.id === b.itemId);
        if (rev) {
          title = rev.titulo || title;
          author = rev.institucion || author;
          container = `${rev.pais_alcance || "Revista"} — ${rev.acceso || ""}`.trim();
          officialUrl = rev.url || officialUrl;
          fichaSections = [
            { label: "Descripción", value: rev.descripcion },
            { label: "Metadatos", bullets: [`Tipo: ${rev.tipo}`, `Acceso: ${rev.acceso}`, `Frecuencia: ${rev.frecuencia}`] },
          ];
        } else if (pap) {
          title = pap.titulo || title;
          author = pap.revista || author;
          year = extractYear(pap.anio);
          datePart = year;
          container = pap.revista || "Paper / Ensayo";
          officialUrl = pap.url || officialUrl;
          fichaSections = [{ label: "Resumen", value: pap.resumen }];
        } else if (top) {
          title = top.titulo || title;
          author = top.autores || top.journal || author;
          year = extractYear(top.anio);
          datePart = year;
          container = top.journal || "Artículo científico";
          officialUrl = top.doi ? `https://doi.org/${top.doi.replace(/^https?:\/\/doi\.org\//i, "")}` : top.url || officialUrl;
          fichaSections = [
            ...(top.abstract_corto ? [{ label: "Resumen", value: top.abstract_corto }] : []),
            ...(top.doi ? [{ label: "DOI", value: top.doi }] : []),
          ];
        } else if (acFeed) {
          title = acFeed.titulo || title;
          author = acFeed.autores || acFeed.fuente || author;
          year = extractYear(acFeed.fecha_iso);
          datePart = formatDateEs(acFeed.fecha_iso) || year;
          container = acFeed.fuente || "Publicación académica";
          officialUrl = acFeed.url || officialUrl;
          if (acFeed.resumen) fichaSections = [{ label: "Resumen", value: acFeed.resumen }];
        }
      } else if (b.itemType === "evento") {
        const mem: MemoriaCongreso | undefined = bundle.catalog?.revistas_gestion?.memorias_congresos?.find((x) => x.id === b.itemId);
        const ev: EventoItem | undefined = bundle.catalog?.eventos?.find((x) => x.id === b.itemId);
        const evFeed: FeedItem | undefined = bundle.live_feeds?.eventos_alertas?.find((x) => x.id === b.itemId);
        if (mem) {
          title = mem.titulo || title;
          author = mem.institucion || author;
          container = `Congresos y Memorias (${mem.alcance})`;
          officialUrl = mem.url || officialUrl;
          fichaSections = [{ label: "Descripción", value: mem.descripcion }];
        } else if (ev) {
          title = ev.titulo || title;
          year = extractYear(ev.fecha_limite);
          datePart = formatDateEs(ev.fecha_limite) || year;
          container = ev.tematica || "Evento / Convocatoria";
          officialUrl = ev.enlace || officialUrl;
          fichaSections = [{ label: "Descripción", value: ev.descripcion }];
        } else if (evFeed) {
          title = evFeed.titulo || title;
          author = evFeed.fuente || author;
          year = extractYear(evFeed.fecha_iso);
          datePart = formatDateEs(evFeed.fecha_iso) || year;
          container = evFeed.fuente || "Convocatoria";
          officialUrl = evFeed.url || officialUrl;
          if (evFeed.resumen) fichaSections = [{ label: "Resumen", value: evFeed.resumen }];
        }
      } else if (b.itemType === "fen") {
        const card = bundle.catalog?.fen_catalogo?.impact_cards?.find((x) => x.id === b.itemId);
        const tool = bundle.catalog?.fen_catalogo?.master_tools?.find((x) => x.id === b.itemId);
        if (card) {
          title = card.titulo || title;
          author = card.institucion || author;
          container = `Monitoreo El Niño (GRD) — ${card.eje}`;
          officialUrl = card.url || officialUrl;
          fichaSections = [
            { label: "Descripción", value: card.descripcion },
            ...(card.indicadores?.length ? [{ label: "Indicadores", bullets: card.indicadores }] : []),
          ];
        } else if (tool) {
          title = tool.nombre || title;
          author = tool.institucion || author;
          container = `Monitoreo El Niño (GRD) — ${tool.categoria}`;
          officialUrl = tool.url || officialUrl;
          fichaSections = [
            { label: "Utilidad", value: tool.utilidad },
            { label: "Frecuencia", value: tool.frecuencia },
          ];
        }
      }
    }

    const bestUrl = officialUrl || apocunaUrl;
    const apa = buildApaParts({ author, datePart, title, container, url: bestUrl });
    const bibKey = makeBibtexKey(author, year, title, idx + 1);
    const bibLines = [
      `@misc{${bibKey},`,
      `  author = {${escapeBib(author)}},`,
      `  title  = {${escapeBib(title)}},`,
      `  year   = {${/^\d{4}$/.test(year) ? year : ""}},`,
      `  howpublished = {${escapeBib(container)}},`,
      `  url    = {${bestUrl}}`,
      `}`,
    ];

    return {
      bookmark: b,
      typeLabel,
      folderLabel,
      author,
      year,
      dateHuman: datePart,
      container,
      officialUrl,
      apocunaUrl,
      apaPlain: apa.plain,
      apaMd: apa.md,
      apaHtml: apa.html,
      bibtexKey: bibKey,
      bibtex: bibLines.join("\n"),
      fichaSections,
    };
  });
}

function groupItems(items: EnrichedBookmark[], groupBy: ExportGroupBy): Array<{ heading: string; items: EnrichedBookmark[] }> {
  if (groupBy === "ninguno") {
    const sorted = [...items].sort((a, b) => a.apaPlain.localeCompare(b.apaPlain, "es"));
    return [{ heading: "", items: sorted }];
  }
  const map = new Map<string, EnrichedBookmark[]>();
  for (const it of items) {
    const key = groupBy === "carpeta" ? it.folderLabel : it.typeLabel;
    const arr = map.get(key) || [];
    arr.push(it);
    map.set(key, arr);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "es"))
    .map(([heading, list]) => ({
      heading,
      items: list.sort((x, y) => x.bookmark.title.localeCompare(y.bookmark.title, "es")),
    }));
}

function todayEs(): string {
  return new Date().toLocaleDateString("es-PE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function buildApaOnlyText(items: EnrichedBookmark[]): string {
  const sorted = [...items].sort((a, b) => a.apaPlain.localeCompare(b.apaPlain, "es"));
  return sorted.map((it) => it.apaPlain).join("\n\n");
}

export function generateMarkdownExport(items: EnrichedBookmark[], opts: ExportOptions): string {
  const title = cleanStr(opts.docTitle) || "Mis guardados — Apocuna Hub";
  const lines: string[] = [`# ${title}`, ""];

  if (opts.includeResumen) {
    const byType = new Map<string, number>();
    for (const it of items) byType.set(it.typeLabel, (byType.get(it.typeLabel) || 0) + 1);
    lines.push(`> Exportado desde Apocuna Hub el ${todayEs()} · **${items.length}** elemento(s).`);
    lines.push("");
    lines.push("## Resumen");
    for (const [k, v] of byType.entries()) {
      lines.push(`- **${k}:** ${v}`);
    }
    lines.push("");
  }

  const groups = groupItems(items, opts.groupBy);
  for (const g of groups) {
    if (g.heading) {
      lines.push(`## ${g.heading}`);
      lines.push("");
    }
    for (const it of g.items) {
      const checkPrefix = opts.includeChecklist ? "- [ ] " : "### ";
      const heading = opts.includeChecklist ? `**${it.bookmark.title}**` : it.bookmark.title;
      lines.push(`${checkPrefix}${heading}`);
      if (!opts.includeChecklist) {
        lines.push(`*${it.typeLabel}${it.bookmark.folder ? ` · Carpeta: ${it.bookmark.folder}` : ""}*`);
      } else {
        lines.push(`  - *${it.typeLabel}${it.bookmark.folder ? ` · Carpeta: ${it.bookmark.folder}` : ""}*`);
      }
      lines.push("");

      if (opts.includeApa) {
        lines.push(`**Cita APA 7:** ${it.apaMd}`);
        lines.push("");
      }
      if (opts.includeNotas && it.bookmark.notes) {
        lines.push(`**Nota personal:** ${it.bookmark.notes}`);
        lines.push("");
      }
      if (opts.includeLinks) {
        const linkBits: string[] = [];
        if (it.officialUrl) linkBits.push(`[Fuente oficial](${it.officialUrl})`);
        if (it.apocunaUrl && it.apocunaUrl !== it.officialUrl) {
          linkBits.push(`[Ficha en Apocuna](${it.apocunaUrl})`);
        }
        if (linkBits.length) {
          lines.push(`**Enlaces:** ${linkBits.join(" · ")}`);
          lines.push("");
        }
      }
      if (opts.includeFicha && it.fichaSections.length > 0) {
        lines.push("**Ficha técnica / metadatos:**");
        for (const s of it.fichaSections) {
          if (s.value) lines.push(`- **${s.label}:** ${s.value}`);
          if (s.bullets?.length) {
            lines.push(`- **${s.label}:**`);
            for (const b of s.bullets) lines.push(`  - ${b}`);
          }
        }
        lines.push("");
      }
      lines.push("---");
      lines.push("");
    }
  }

  if (opts.includeBibtex) {
    lines.push("## Referencias BibTeX");
    lines.push("");
    lines.push("```bibtex");
    lines.push(items.map((it) => it.bibtex).join("\n\n"));
    lines.push("```");
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

export function generatePlainTextExport(items: EnrichedBookmark[], opts: ExportOptions): string {
  const title = cleanStr(opts.docTitle) || "Mis guardados — Apocuna Hub";
  const lines: string[] = [title.toUpperCase(), "=".repeat(Math.min(72, title.length)), ""];

  if (opts.includeResumen) {
    lines.push(`Exportado desde Apocuna Hub el ${todayEs()} (${items.length} elemento(s)).`);
    lines.push("");
  }

  const groups = groupItems(items, opts.groupBy);
  for (const g of groups) {
    if (g.heading) {
      lines.push(g.heading.toUpperCase());
      lines.push("-".repeat(Math.min(60, g.heading.length)));
      lines.push("");
    }
    for (const it of g.items) {
      const checkPrefix = opts.includeChecklist ? "[ ] " : "";
      lines.push(`${checkPrefix}${it.bookmark.title} [${it.typeLabel}${it.bookmark.folder ? ` | ${it.bookmark.folder}` : ""}]`);
      if (opts.includeApa) lines.push(`APA 7: ${it.apaPlain}`);
      if (opts.includeNotas && it.bookmark.notes) lines.push(`Nota personal: ${it.bookmark.notes}`);
      if (opts.includeLinks) {
        if (it.officialUrl) lines.push(`Fuente oficial: ${it.officialUrl}`);
        if (it.apocunaUrl && it.apocunaUrl !== it.officialUrl) lines.push(`Apocuna: ${it.apocunaUrl}`);
      }
      if (opts.includeFicha && it.fichaSections.length > 0) {
        for (const s of it.fichaSections) {
          if (s.value) lines.push(`  - ${s.label}: ${s.value}`);
          if (s.bullets?.length) {
            lines.push(`  - ${s.label}:`);
            for (const b of s.bullets) lines.push(`      * ${b}`);
          }
        }
      }
      lines.push("");
    }
  }

  if (opts.includeBibtex) {
    lines.push("BIBTEX");
    lines.push("------");
    lines.push(items.map((it) => it.bibtex).join("\n\n"));
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

export function generatePrintableHtml(items: EnrichedBookmark[], opts: ExportOptions): string {
  const title = escapeHtml(cleanStr(opts.docTitle) || "Mis guardados — Apocuna Hub");
  const groups = groupItems(items, opts.groupBy);

  const summaryHtml = opts.includeResumen
    ? (() => {
        const byType = new Map<string, number>();
        for (const it of items) byType.set(it.typeLabel, (byType.get(it.typeLabel) || 0) + 1);
        const pills = Array.from(byType.entries())
          .map(([k, v]) => `<span class="pill">${escapeHtml(k)}: ${v}</span>`)
          .join("");
        return `<div class="summary"><p>Exportado desde <strong>Apocuna Hub</strong> el ${escapeHtml(todayEs())} · <strong>${items.length}</strong> elemento(s).</p><div class="pills">${pills}</div></div>`;
      })()
    : "";

  const bodyHtml = groups
    .map((g) => {
      const groupTitle = g.heading ? `<h2 class="group-title">${escapeHtml(g.heading)}</h2>` : "";
      const cards = g.items
        .map((it) => {
          const check = opts.includeChecklist ? `<span class="check" aria-hidden="true">☐</span> ` : "";
          const apaBlock = opts.includeApa
            ? `<div class="apa"><strong>APA 7:</strong> ${it.apaHtml}</div>`
            : "";
          const noteBlock =
            opts.includeNotas && it.bookmark.notes
              ? `<div class="note"><strong>Nota personal:</strong> ${escapeHtml(it.bookmark.notes)}</div>`
              : "";
          const linksBlock = opts.includeLinks
            ? `<div class="links">${
                it.officialUrl
                  ? `<a href="${escapeHtml(it.officialUrl)}">Fuente oficial</a>`
                  : ""
              }${
                it.officialUrl && it.apocunaUrl && it.apocunaUrl !== it.officialUrl ? " · " : ""
              }${
                it.apocunaUrl && it.apocunaUrl !== it.officialUrl
                  ? `<a href="${escapeHtml(it.apocunaUrl)}">Ficha en Apocuna</a>`
                  : ""
              }</div>`
            : "";
          const fichaBlock =
            opts.includeFicha && it.fichaSections.length > 0
              ? `<div class="ficha">${it.fichaSections
                  .map((s) => {
                    if (s.value) return `<p><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.value)}</p>`;
                    if (s.bullets?.length) {
                      return `<p><strong>${escapeHtml(s.label)}:</strong></p><ul>${s.bullets
                        .map((b) => `<li>${escapeHtml(b)}</li>`)
                        .join("")}</ul>`;
                    }
                    return "";
                  })
                  .join("")}</div>`
              : "";

          return `<article class="item">
            <div class="meta">${escapeHtml(it.typeLabel)}${it.bookmark.folder ? ` · ${escapeHtml(it.bookmark.folder)}` : ""}</div>
            <h3>${check}${escapeHtml(it.bookmark.title)}</h3>
            ${apaBlock}
            ${noteBlock}
            ${linksBlock}
            ${fichaBlock}
          </article>`;
        })
        .join("");
      return `${groupTitle}${cards}`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>${title}</title>
<style>
  @page { margin: 16mm 15mm; }
  * { box-sizing: border-box; }
  body {
    font-family: Georgia, 'Times New Roman', serif;
    color: #171B18;
    background: #FFFFFF;
    margin: 0;
    padding: 0;
    font-size: 10.5pt;
    line-height: 1.5;
  }
  .kene { display: grid; grid-template-columns: repeat(4, 1fr); height: 4px; margin-bottom: 14px; }
  .kene span:nth-child(1) { background: #1B8668; }
  .kene span:nth-child(2) { background: #2775AA; }
  .kene span:nth-child(3) { background: #DF6A90; }
  .kene span:nth-child(4) { background: #F0BB38; }
  h1 { font-size: 18pt; margin: 0 0 6px; color: #171B18; }
  .summary { font-family: system-ui, sans-serif; font-size: 9pt; color: #4E5752; border-bottom: 1px solid #D5D2C3; padding-bottom: 10px; margin-bottom: 16px; }
  .pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .pill { border: 1px solid #C8C4B4; background: #FAF7E9; padding: 2px 7px; font-size: 8.5pt; color: #171B18; }
  .group-title { font-family: system-ui, sans-serif; font-size: 11.5pt; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 2px solid #171B18; padding-bottom: 3px; margin: 18px 0 10px; }
  .item { border: 1px solid #D5D2C3; padding: 10px 12px; margin-bottom: 10px; page-break-inside: avoid; break-inside: avoid; }
  .meta { font-family: system-ui, sans-serif; font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1D6494; margin-bottom: 2px; }
  h3 { font-size: 12pt; margin: 0 0 6px; color: #171B18; }
  .check { font-family: sans-serif; }
  .apa { font-size: 9.8pt; padding-left: 18px; text-indent: -18px; margin: 4px 0 6px; }
  .note { background: #FAF7E9; border-left: 3px solid #F0BB38; padding: 6px 9px; font-size: 9.5pt; margin: 6px 0; }
  .links { font-family: system-ui, sans-serif; font-size: 8.8pt; margin: 4px 0; }
  a { color: #1D6494; text-decoration: underline; word-break: break-all; }
  .ficha { font-family: system-ui, sans-serif; font-size: 8.8pt; color: #262C28; border-top: 1px dashed #D5D2C3; margin-top: 7px; padding-top: 6px; }
  .ficha p { margin: 3px 0; text-align: justify; }
  .ficha ul { margin: 3px 0 6px; padding-left: 18px; }
  .print-bar { font-family: system-ui, sans-serif; background: #FAF7E9; border: 1px solid #171B18; padding: 8px 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; font-size: 9pt; }
  .print-bar button { background: #1D6494; color: #FAF7E9; border: none; padding: 6px 12px; font-weight: 600; cursor: pointer; }
  @media print { .print-bar { display: none; } }
</style>
</head>
<body>
  <div class="print-bar">
    <span>Vista previa lista para imprimir o guardar como <strong>PDF</strong> (en Destino elige «Guardar como PDF»).</span>
    <button type="button" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
  <div class="kene"><span></span><span></span><span></span><span></span></div>
  <h1>${title}</h1>
  ${summaryHtml}
  ${bodyHtml}
</body>
</html>`;
}

export function triggerTextDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBookmarksDocument(
  bookmarks: BookmarkRecord[],
  bundle: ApocunaBundle | null | undefined,
  opts: ExportOptions
): { ok: boolean; error?: string } {
  const enriched = enrichBookmarks(bookmarks, bundle);
  const stamp = new Date().toISOString().slice(0, 10);

  if (opts.format === "md") {
    const md = generateMarkdownExport(enriched, opts);
    triggerTextDownload(md, `apocuna-guardados-${stamp}.md`, "text/markdown;charset=utf-8");
    return { ok: true };
  }

  if (opts.format === "txt") {
    const txt = generatePlainTextExport(enriched, opts);
    triggerTextDownload(txt, `apocuna-guardados-${stamp}.txt`, "text/plain;charset=utf-8");
    return { ok: true };
  }

  // PDF via native browser print engine (zero heavy library bloat, crisp vector text + clickable links)
  const html = generatePrintableHtml(enriched, opts);
  const printWin = window.open("", "_blank", "noopener,noreferrer,width=920,height=780");
  if (!printWin) {
    return {
      ok: false,
      error: "El navegador bloqueó la ventana de impresión. Permite ventanas emergentes para guardar en PDF o exporta en Markdown (.md).",
    };
  }
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
  printWin.focus();
  window.setTimeout(() => {
    try {
      printWin.print();
    } catch {
      // User can click the button inside the print preview window
    }
  }, 350);
  return { ok: true };
}
