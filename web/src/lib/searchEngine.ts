import type { ApocunaBundle } from "../types/apocuna";

export interface SearchHit {
  id: string;
  module: string;
  badge: string;
  title: string;
  subtitle: string;
  to: string;
  externalUrl?: string;
  score: number;
}

export interface AcronymEntry {
  sigla: string;
  nombre: string;
  definicion: string;
  ruta: string;
  keywords: string[];
}

export const PERU_ACRONYMS: AcronymEntry[] = [
  {
    sigla: "LOPE",
    nombre: "Ley Orgánica del Poder Ejecutivo (Ley N° 29158)",
    definicion: "Establece los 11 Sistemas Administrativos del Estado (Presupuesto, Invierte.pe, Abastecimiento, RR.HH., Planeamiento, Control, etc.).",
    ruta: "/escuela?tab=sistemas",
    keywords: ["sistemas administrativos", "ley 29158", "estado", "rectoria"],
  },
  {
    sigla: "CEPLAN",
    nombre: "Centro Nacional de Planeamiento Estratégico",
    definicion: "Ente rector del SINAPLAN que coordina y consolida las Políticas Nacionales Sectoriales y Multisectoriales.",
    ruta: "/datos?tab=ceplan",
    keywords: ["politicas nacionales", "sinaplan", "planificacion", "pedn"],
  },
  {
    sigla: "SIAF",
    nombre: "Sistema Integrado de Administración Financiera (MEF)",
    definicion: "Registra ingresos y gastos públicos (PIA, PIM, Devengado, Girado) consultables en Consulta Amigable.",
    ruta: "/ficha/mef_consulta_amigable",
    keywords: ["consulta amigable", "presupuesto", "gasto publico", "mef", "pia", "pim"],
  },
  {
    sigla: "PP 0068",
    nombre: "Programa Presupuestal 0068 (PREVAED)",
    definicion: "Programa para Reducción de Vulnerabilidad y Atención de Emergencias por Desastres (clave ante lluvias y Fenómeno El Niño).",
    ruta: "/fen?tab=catalogo",
    keywords: ["prevaed", "fen", "el nino", "emergencias", "riesgos", "mef"],
  },
  {
    sigla: "FEN",
    nombre: "Fenómeno El Niño / Vigilancia Climática",
    definicion: "Monitoreo satelital (GOES-19), oceanográfico (ENFEN/IMARPE), hídrico (SUNASS/ANA) y geoespacial (SIGRID).",
    ruta: "/fen",
    keywords: ["el nino", "senamhi", "enfen", "sigrid", "lluvias", "indeci"],
  },
  {
    sigla: "ESCALE",
    nombre: "Estadística de la Calidad Educativa (MINEDU)",
    definicion: "Microdatos del Censo Educativo, Padrón de Instituciones Educativas (COD_MOD) y Encuesta Nacional a Docentes.",
    ruta: "/ficha/minedu_escale",
    keywords: ["minedu", "educacion", "censo escolar", "colegios", "cod_mod"],
  },
  {
    sigla: "ENAHO",
    nombre: "Encuesta Nacional de Hogares (INEI)",
    definicion: "Encuesta principal del Perú para medir pobreza monetaria, ingresos, empleo, educación y acceso a programas sociales.",
    ruta: "/ficha/inei_microdatos_enaho_endes",
    keywords: ["inei", "microdatos", "pobreza", "hogares", "spss", "stata"],
  },
  {
    sigla: "POLITY / POLICY",
    nombre: "Ejes analíticos Polity y Policy",
    definicion: "Polity refiere a la arquitectura e instituciones del Estado; Policy a las políticas públicas sectoriales e intervenciones.",
    ruta: "/normas",
    keywords: ["normas", "el peruano", "gestion publica", "politicas publicas"],
  },
];

const SYNONYM_MAP: Record<string, string[]> = {
  lope: ["lope", "29158", "sistema administrativo", "sistemas administrativos", "rectoria"],
  "sistemas administrativos": ["sistema", "lope", "29158", "presupuesto", "abastecimiento", "invierte", "servir"],
  ceplan: ["ceplan", "sinaplan", "politica nacional", "politicas nacionales"],
  fen: ["fen", "el nino", "enfen", "senamhi", "sigrid", "prevead", "prevaed", "goes", "indeci"],
  mef: ["mef", "economia y finanzas", "consulta amigable", "siaf", "invierte.pe", "airhsp"],
  siaf: ["siaf", "consulta amigable", "mef", "devengado", "pia", "pim"],
  enaho: ["enaho", "inei", "microdatos", "pobreza", "hogares"],
  endes: ["endes", "inei", "microdatos", "salud familiar", "anemia"],
  escale: ["escale", "minedu", "censo escolar", "censo educativo", "cod_mod"],
  pnda: ["pnda", "datosabiertos", "datos abiertos", "pcm"],
  cdc: ["cdc", "epidemiologia", "dengue", "vigilancia", "dge"],
  reunis: ["reunis", "minsa", "salud", "padron nominal"],
  bcrp: ["bcrp", "bcrpdata", "banco central", "pbi", "inflacion"],
  jne: ["jne", "infogob", "elecciones", "electoral"],
  redatam: ["redatam", "censo 2017", "censos nacionales", "centro poblado"],
  edep: ["edep", "evaluacion de diseno", "ppr"],
  ppr: ["ppr", "presupuesto por resultados", "pp 0068"],
  servir: ["servir", "enap", "servicio civil", "recursos humanos"],
  ubigeo: ["ubigeo", "distrital", "cui", "cod_mod"],
};

export function normalizeText(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function expandQueryTerms(rawQuery: string): string[] {
  const norm = normalizeText(rawQuery);
  if (!norm) return [];
  const terms = new Set<string>([norm]);
  for (const token of norm.split(/\s+/)) {
    if (token.length >= 2) terms.add(token);
  }
  for (const [key, syns] of Object.entries(SYNONYM_MAP)) {
    if (norm.includes(key) || syns.some((s) => norm === s)) {
      terms.add(key);
      syns.forEach((s) => terms.add(s));
    }
  }
  return Array.from(terms);
}

function scoreMatch(haystack: string, queryNorm: string, expanded: string[]): number {
  const h = normalizeText(haystack);
  if (!h) return 0;
  if (h.includes(queryNorm)) return 10;
  let score = 0;
  for (const term of expanded) {
    if (h.includes(term)) score += 3;
  }
  return score;
}

export function searchApocunaGlobal(bundle: ApocunaBundle, rawQuery: string, limit = 24): SearchHit[] {
  const qNorm = normalizeText(rawQuery);
  if (!qNorm) return [];
  const expanded = expandQueryTerms(rawQuery);
  const hits: SearchHit[] = [];

  // 1. Siglas / Glosario directo
  for (const ac of PERU_ACRONYMS) {
    const s = scoreMatch(`${ac.sigla} ${ac.nombre} ${ac.definicion} ${ac.keywords.join(" ")}`, qNorm, expanded);
    if (s > 0) {
      hits.push({
        id: `acr_${ac.sigla}`,
        module: "Glosario y Siglas",
        badge: ac.sigla,
        title: `${ac.sigla} — ${ac.nombre}`,
        subtitle: ac.definicion,
        to: ac.ruta,
        score: s + 4,
      });
    }
  }

  // 2. Sistemas LOPE & Guías (Escuela)
  for (const sub of bundle.catalog.estudiantes || []) {
    const items = sub.apuntes || sub.tarjetas || [];
    for (const item of items) {
      const text = `${item.sistema || ""} ${item.titulo || ""} ${item.resumen || item.descripcion || ""} ${item.normativa || ""} ${sub.subseccion}`;
      const s = scoreMatch(text, qNorm, expanded);
      if (s > 0) {
        const isLope = sub.id === "est_sub_5";
        hits.push({
          id: `est_${item.id}`,
          module: isLope ? "Sistemas LOPE" : "Escuela y Becas",
          badge: isLope ? "LOPE" : "GUÍA",
          title: item.sistema || item.titulo || "Recurso formativo",
          subtitle: item.resumen || item.descripcion || item.normativa || sub.subseccion,
          to: isLope ? "/escuela?tab=sistemas" : "/escuela?tab=cursos",
          externalUrl: item.url,
          score: s + (isLope ? 2 : 0),
        });
      }
    }
  }

  // 3. Cursos
  for (const c of bundle.catalog.cursos || []) {
    const s = scoreMatch(`${c.nombre} ${c.proveedor} ${c.tema || ""} ${c.modalidad}`, qNorm, expanded);
    if (s > 0) {
      hits.push({
        id: `cur_${c.id}`,
        module: "Escuela y Becas",
        badge: "CURSO",
        title: c.nombre,
        subtitle: `${c.proveedor} · ${c.modalidad} · ${c.costo}`,
        to: "/escuela?tab=cursos",
        externalUrl: c.url,
        score: s,
      });
    }
  }

  // 4. Fuentes de Datos y Microdatos
  for (const f of bundle.catalog.fuentes || []) {
    const s = scoreMatch(`${f.nombre} ${f.institucion} ${f.descripcion_corta} ${f.bloque} ${f.tipo}`, qNorm, expanded);
    if (s > 0) {
      hits.push({
        id: `fnt_${f.id}`,
        module: "Políticas y Datos",
        badge: f.tipo.toUpperCase(),
        title: f.nombre,
        subtitle: `${f.institucion} · ${f.bloque}`,
        to: f.ficha_id ? `/ficha/${f.ficha_id}` : "/datos?tab=datos",
        externalUrl: f.url,
        score: s + 1,
      });
    }
  }

  // 5. Fichas Técnicas
  for (const ft of bundle.catalog.fichas_tecnicas || []) {
    const s = scoreMatch(
      `${ft.nombre} ${ft.institucion} ${ft.resumen_ejecutivo || ""} ${ft.alcance_cobertura?.llaves_cruce || ""}`,
      qNorm,
      expanded
    );
    if (s > 0) {
      hits.push({
        id: `ft_${ft.id}`,
        module: "Fichas Técnicas",
        badge: "FICHA TÉCNICA",
        title: ft.nombre,
        subtitle: `${ft.institucion} · Llaves: ${ft.alcance_cobertura?.llaves_cruce || "Ver ficha"}`,
        to: `/ficha/${ft.id}`,
        externalUrl: ft.url_oficial,
        score: s + 2,
      });
    }
  }

  // 6. Normas de El Peruano
  for (const n of bundle.live_feeds.normas_oficiales || []) {
    const s = scoreMatch(
      `${n.numero_raw || n.numero || ""} ${n.tipo || ""} ${n.entidad || ""} ${n.sumilla || ""} ${n.que_dispone || ""} ${n.subtema || ""} ${n.eje || ""}`,
      qNorm,
      expanded
    );
    if (s > 0) {
      hits.push({
        id: `nrm_${n.id}`,
        module: "Rastrea la Norma",
        badge: (n.eje || "NORMA").toUpperCase(),
        title: `${n.tipo || "Norma"} ${n.numero_raw || n.numero || ""}`.trim(),
        subtitle: `${n.entidad || ""} · ${(n.sumilla || "").slice(0, 110)}`,
        to: `/norma/${n.id}`,
        externalUrl: n.url_oficial,
        score: s + 1,
      });
    }
  }

  // 7. Evaluaciones y Políticas CEPLAN
  for (const ev of bundle.catalog.evaluaciones || []) {
    const s = scoreMatch(
      `${ev.titulo} ${ev.programa_o_ambito || ""} ${ev.politica_publica || ""} ${ev.entidad_evaluadora || ""} ${ev.hallazgo_clave || ""}`,
      qNorm,
      expanded
    );
    if (s > 0) {
      hits.push({
        id: `ev_${ev.id}`,
        module: "CEPLAN y Evaluaciones",
        badge: ev.tipo_evaluacion || "EVALUACIÓN",
        title: ev.titulo,
        subtitle: `${ev.programa_o_ambito || ""} · ${ev.entidad_evaluadora || ""}`,
        to: "/datos?tab=ceplan",
        externalUrl: ev.url,
        score: s,
      });
    }
  }

  // 8. Herramientas FEN
  for (const tool of bundle.catalog.fen_catalogo?.master_tools || []) {
    const s = scoreMatch(`${tool.nombre} ${tool.institucion} ${tool.categoria} ${tool.utilidad}`, qNorm, expanded);
    if (s > 0) {
      hits.push({
        id: `fen_${tool.id}`,
        module: "Monitoreo El Niño",
        badge: tool.categoria.toUpperCase(),
        title: tool.nombre,
        subtitle: `${tool.institucion} · ${tool.utilidad.slice(0, 100)}`,
        to: "/fen?tab=catalogo",
        externalUrl: tool.url,
        score: s,
      });
    }
  }

  // 9. Notas y Revistas
  for (const nota of bundle.notas || []) {
    const s = scoreMatch(`${nota.titulo} ${nota.resumen}`, qNorm, expanded);
    if (s > 0) {
      hits.push({
        id: `nota_${nota.id}`,
        module: "Biblioteca y Revistas",
        badge: "ENSAYO",
        title: nota.titulo,
        subtitle: nota.resumen.slice(0, 110),
        to: `/nota/${nota.id}`,
        score: s,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}
