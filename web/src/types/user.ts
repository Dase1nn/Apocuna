export type PerfilRol =
  | "estudiante"
  | "investigador"
  | "gestor_publico"
  | "periodista"
  | "ciudadano"
  | "otro";

export type TemaPreferido = "auto" | "oscuro" | "claro";
export type FrecuenciaResumen = "diario" | "semanal" | "ninguno";
export type ViewMode = "personalized" | "base";

export type ThematicAreaId =
  | "grd"
  | "economia"
  | "sociales"
  | "instituciones"
  | "metodologia";

export interface UserIntereses {
  ejes: ("policy" | "polity" | "politics")[];
  sectores: string[];
  politicas_ceplan_ids: string[];
  sistemas_lope: string[];
  alertas_fen: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  perfil: PerfilRol;
  intereses: UserIntereses;
  tema: TemaPreferido;
  frecuencia_resumen: FrecuenciaResumen;
  privacidad_aceptada: boolean;
  /** Solo en memoria/localStorage (NO se envía a Firestore porque firestore.rules usa hasOnlyAllowedFields) */
  isDemo?: boolean;
  subEnfoqueLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleOption {
  id: PerfilRol;
  label: string;
  shortDesc: string;
  defaultArea: ThematicAreaId;
  defaultEjes: ("policy" | "polity" | "politics")[];
}

export interface ThematicAreaOption {
  id: ThematicAreaId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  sectorValues: string[];
  defaultEjes: ("policy" | "polity" | "politics")[];
  defaultCeplanIds: string[];
  defaultLopeIds: string[];
  defaultFenAlerts: boolean;
  keywords: string[];
  featuredRoute: string;
  featuredLabel: string;
}

export interface GrdSubfocoOption {
  id: string;
  label: string;
  sectorValue: string;
  shortDesc: string;
  defaultSelected: boolean;
  activatesFenAlerts?: boolean;
  relatedLopeIds?: string[];
}

export interface LopeSistemaOption {
  id: string;
  nombre: string;
  relevanciaGrd: string;
}

export const USER_ROLES_CATALOG: RoleOption[] = [
  {
    id: "estudiante",
    label: "Estudiante",
    shortDesc: "Ciencia Política, Derecho, Economía o Gestión Pública.",
    defaultArea: "grd",
    defaultEjes: ["policy", "polity"],
  },
  {
    id: "investigador",
    label: "Investigador / Tesista",
    shortDesc: "Microdatos, papers arbitrados y evaluación empírica.",
    defaultArea: "metodologia",
    defaultEjes: ["policy", "polity", "politics"],
  },
  {
    id: "gestor_publico",
    label: "Gestor Público",
    shortDesc: "Normativa diaria, presupuesto y los 11 sistemas LOPE.",
    defaultArea: "economia",
    defaultEjes: ["policy", "polity"],
  },
  {
    id: "periodista",
    label: "Periodista / Analista",
    shortDesc: "Alertas de control, normas de impacto y fuentes citables.",
    defaultArea: "instituciones",
    defaultEjes: ["politics", "polity"],
  },
  {
    id: "ciudadano",
    label: "Ciudadano / Sociedad Civil",
    shortDesc: "Seguimiento de servicios públicos, programas sociales y alertas FEN.",
    defaultArea: "sociales",
    defaultEjes: ["policy"],
  },
  {
    id: "otro",
    label: "Consultoría / Otro",
    shortDesc: "Cooperación internacional, ONG y análisis regulatorio.",
    defaultArea: "economia",
    defaultEjes: ["policy", "polity"],
  },
];

export const THEMATIC_AREAS_CATALOG: ThematicAreaOption[] = [
  {
    id: "grd",
    label: "Riesgo de Desastres, Clima y Territorio",
    shortLabel: "GRD y Clima",
    shortDesc: "Monitoreo El Niño, declaratorias de emergencia, PP 0068 y CENEPRED.",
    sectorValues: [
      "Gestión del Riesgo de Desastres (GRD)",
      "Clima y Fenómeno El Niño (FEN)",
      "Territorio y Descentralización",
      "Inversión y PP 0068",
    ],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: ["PNGRD_2050"],
    defaultLopeIds: ["apunte_004", "apunte_001", "apunte_003", "apunte_005"],
    defaultFenAlerts: true,
    keywords: [
      "emergencia",
      "riesgo",
      "desastre",
      "nino",
      "fen",
      "lluvia",
      "inundaci",
      "cenepred",
      "indeci",
      "senamhi",
      "anin",
      "clima",
      "ambient",
      "agua",
      "territori",
      "pp 0068",
      "reconstrucc",
      "infraestructura",
    ],
    featuredRoute: "/fen",
    featuredLabel: "Monitoreo El Niño",
  },
  {
    id: "economia",
    label: "Economía y Presupuesto Público",
    shortLabel: "Economía y PP",
    shortDesc: "Créditos suplementarios, Invierte.pe, contrataciones y SIAF.",
    sectorValues: [
      "Economía y Finanzas",
      "Inversión Pública",
      "Contrataciones y Abastecimiento",
    ],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: [],
    defaultLopeIds: ["apunte_001", "apunte_004", "apunte_007", "apunte_008"],
    defaultFenAlerts: false,
    keywords: [
      "presupuesto",
      "inversion",
      "mef",
      "siaf",
      "tesoro",
      "deuda",
      "credito",
      "transferencia",
      "canon",
      "ppr",
      "obra",
      "gasto",
      "financiam",
      "tributar",
      "contabil",
      "contratac",
      "oece",
      "seace",
      "economia",
    ],
    featuredRoute: "/escuela?tab=sistemas",
    featuredLabel: "Sistemas LOPE",
  },
  {
    id: "sociales",
    label: "Políticas Sociales y Brechas",
    shortLabel: "Políticas Sociales",
    shortDesc: "Salud, educación, inclusión social, saneamiento y empleo.",
    sectorValues: [
      "Salud y Seguridad Social",
      "Educación",
      "Desarrollo e Inclusión Social",
      "Trabajo y Empleo",
    ],
    defaultEjes: ["policy"],
    defaultCeplanIds: [],
    defaultLopeIds: ["apunte_001", "apunte_003", "apunte_006", "apunte_002"],
    defaultFenAlerts: false,
    keywords: [
      "salud",
      "minsa",
      "essalud",
      "educaci",
      "minedu",
      "midis",
      "pobreza",
      "social",
      "juntos",
      "pension 65",
      "cuna mas",
      "programa",
      "vivienda",
      "saneamiento",
      "empleo",
      "trabajo",
      "genero",
      "protecc",
      "alimenta",
      "beca",
    ],
    featuredRoute: "/datos?tab=ceplan",
    featuredLabel: "CEPLAN y Evaluaciones",
  },
  {
    id: "instituciones",
    label: "Instituciones, Servicio Civil y Control",
    shortLabel: "Instituciones",
    shortDesc: "Reforma del Estado, SERVIR, Contraloría y defensa jurídica.",
    sectorValues: [
      "Modernización y Servicio Civil",
      "Control y Transparencia",
      "Justicia y Defensa Jurídica",
      "Descentralización y GORE",
    ],
    defaultEjes: ["polity", "politics"],
    defaultCeplanIds: [],
    defaultLopeIds: ["apunte_002", "apunte_005", "apunte_006", "apunte_011"],
    defaultFenAlerts: false,
    keywords: [
      "control",
      "contraloria",
      "servir",
      "modernizac",
      "pcm",
      "procuraduria",
      "defensa juridica",
      "transparencia",
      "corrupc",
      "servicio civil",
      "reforma",
      "reglamento",
      "organizacion",
      "rof",
      "mof",
      "tupa",
      "descentraliz",
      "congreso",
      "electoral",
      "integridad",
    ],
    featuredRoute: "/normas",
    featuredLabel: "Rastrea la Norma",
  },
  {
    id: "metodologia",
    label: "Metodología, Microdatos y Evaluación",
    shortLabel: "Datos y Métodos",
    shortDesc: "ENAHO, ENDES, OpenAlex, Crossref, guías R/Python y ensayos.",
    sectorValues: [
      "Microdatos y Datos Territoriales",
      "Evaluación e Investigación Aplicada",
    ],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: [],
    defaultLopeIds: ["apunte_003", "apunte_002", "apunte_001", "apunte_005"],
    defaultFenAlerts: false,
    keywords: [
      "estadistic",
      "inei",
      "enaho",
      "endes",
      "censo",
      "microdato",
      "evaluacion",
      "datos abiertos",
      "encuesta",
      "indicador",
      "ceplan",
      "registro",
      "interoperab",
      "metodolog",
    ],
    featuredRoute: "/datos?tab=datos",
    featuredLabel: "Datos y Microdatos",
  },
];

export const ALL_LOPE_OPTIONS: LopeSistemaOption[] = [
  {
    id: "apunte_001",
    nombre: "Presupuesto Público (D.L. 1440)",
    relevanciaGrd: "Asignación PpR, créditos suplementarios y PP 0068",
  },
  {
    id: "apunte_002",
    nombre: "Modernización del Estado (PNMGP 2030)",
    relevanciaGrd: "Simplificación, calidad regulatoria y gobierno abierto",
  },
  {
    id: "apunte_003",
    nombre: "Planeamiento Estratégico (CEPLAN)",
    relevanciaGrd: "PEDN, políticas nacionales (incl. PNGRD 2050) y PEI/POI",
  },
  {
    id: "apunte_004",
    nombre: "Inversión Pública (Invierte.pe)",
    relevanciaGrd: "PMI, expedientes, prevención y obras públicas",
  },
  {
    id: "apunte_005",
    nombre: "Control Gubernamental (CGR)",
    relevanciaGrd: "Control simultáneo, concurrente y posterior",
  },
  {
    id: "apunte_006",
    nombre: "Recursos Humanos (SERVIR)",
    relevanciaGrd: "Servicio civil, meritocracia y gestión de talento",
  },
  {
    id: "apunte_007",
    nombre: "Abastecimiento (D.L. 1439 / Ley 32069)",
    relevanciaGrd: "Contrataciones públicas, OECE y cadena logística",
  },
  {
    id: "apunte_008",
    nombre: "Tesorería (D.L. 1441)",
    relevanciaGrd: "Cuenta Única del Tesoro y gestión de liquidez",
  },
  {
    id: "apunte_009",
    nombre: "Contabilidad Pública (D.L. 1438)",
    relevanciaGrd: "Cuenta General de la República y estándares NICSP",
  },
  {
    id: "apunte_010",
    nombre: "Endeudamiento Público (D.L. 1437)",
    relevanciaGrd: "Sostenibilidad fiscal y gestión de pasivos",
  },
  {
    id: "apunte_011",
    nombre: "Defensa Jurídica del Estado (PGE)",
    relevanciaGrd: "Procuradurías públicas y reparaciones civiles",
  },
];

export const GRD_DEMO_PRESET: {
  perfil: PerfilRol;
  subEnfoqueLabel: string;
  intereses: UserIntereses;
} = {
  perfil: "estudiante",
  subEnfoqueLabel: "Riesgo de Desastres, Clima y Territorio",
  intereses: {
    ejes: ["policy", "polity"],
    sectores: [
      "Gestión del Riesgo de Desastres (GRD)",
      "Clima y Fenómeno El Niño (FEN)",
      "Territorio y Descentralización",
      "Inversión y PP 0068",
    ],
    politicas_ceplan_ids: ["PNGRD_2050"],
    sistemas_lope: ["apunte_004", "apunte_001", "apunte_003", "apunte_005"],
    alertas_fen: true,
  },
};

export const GRD_SUBFOCOS_CATALOG: GrdSubfocoOption[] = [
  {
    id: "fen_alertas",
    label: "Monitoreo El Niño y alertas SENAMHI/ENFEN",
    sectorValue: "Clima y Fenómeno El Niño (FEN)",
    shortDesc: "Comunicados ENFEN, avisos meteorológicos, cuencas y alertas COEN/INDECI.",
    defaultSelected: true,
    activatesFenAlerts: true,
  },
  {
    id: "pp0068_invierte",
    label: "Presupuesto PP 0068 e Invierte.pe",
    sectorValue: "Inversión y PP 0068",
    shortDesc: "Ejecución presupuestal en reducción de vulnerabilidad y proyectos de prevención.",
    defaultSelected: true,
    relatedLopeIds: ["apunte_004", "apunte_001"],
  },
  {
    id: "sinaplan_cenepred",
    label: "Planeamiento Territorial SINAPLAN/CENEPRED",
    sectorValue: "Territorio y Descentralización",
    shortDesc: "PNGRD al 2050, planes territoriales y cartografía SIGRID de riesgos.",
    defaultSelected: true,
    relatedLopeIds: ["apunte_003"],
  },
  {
    id: "normas_grd",
    label: "Normas de Emergencia y GRD",
    sectorValue: "Gestión del Riesgo de Desastres (GRD)",
    shortDesc: "Decretos de emergencia, declaratorias, transferencias y control en El Peruano.",
    defaultSelected: true,
    relatedLopeIds: ["apunte_005"],
  },
  {
    id: "microdatos_territoriales",
    label: "Microdatos y Datos Territoriales",
    sectorValue: "Microdatos y Datos Territoriales",
    shortDesc: "ENAHO, censos, series departamentales y fichas metodológicas para tesis y cursos.",
    defaultSelected: false,
  },
];

export const GRD_SISTEMAS_LOPE_CATALOG: LopeSistemaOption[] = ALL_LOPE_OPTIONS.filter((s) =>
  ["apunte_004", "apunte_001", "apunte_003", "apunte_005"].includes(s.id)
);

export function getRoleLabel(role: PerfilRol): string {
  return USER_ROLES_CATALOG.find((r) => r.id === role)?.label || "Estudiante";
}

export function buildInteresesForAreas(
  role: PerfilRol,
  areaIds: ThematicAreaId[],
  customLopeIds?: string[]
): UserIntereses {
  const chosen = THEMATIC_AREAS_CATALOG.filter((a) => areaIds.includes(a.id));
  const fallback =
    chosen.length > 0
      ? chosen
      : [THEMATIC_AREAS_CATALOG[0]];

  const ejesSet = new Set<"policy" | "polity" | "politics">();
  const sectoresSet = new Set<string>();
  const ceplanSet = new Set<string>();
  const lopeSet = new Set<string>(customLopeIds || []);
  let alertasFen = false;

  const roleOpt = USER_ROLES_CATALOG.find((r) => r.id === role);
  if (roleOpt) roleOpt.defaultEjes.forEach((e) => ejesSet.add(e));

  for (const area of fallback) {
    area.defaultEjes.forEach((e) => ejesSet.add(e));
    area.sectorValues.forEach((s) => sectoresSet.add(s));
    area.defaultCeplanIds.forEach((c) => ceplanSet.add(c));
    if (!customLopeIds || customLopeIds.length === 0) {
      area.defaultLopeIds.forEach((l) => lopeSet.add(l));
    }
    if (area.defaultFenAlerts) alertasFen = true;
  }

  return {
    ejes: Array.from(ejesSet).slice(0, 3),
    sectores: Array.from(sectoresSet).slice(0, 20),
    politicas_ceplan_ids: Array.from(ceplanSet).slice(0, 25),
    sistemas_lope: Array.from(lopeSet).slice(0, 11),
    alertas_fen: alertasFen,
  };
}

export function detectAreasFromIntereses(intereses?: UserIntereses): ThematicAreaId[] {
  if (!intereses) return ["grd"];
  const sectors = new Set(intereses.sectores || []);
  const matched: ThematicAreaId[] = [];
  for (const area of THEMATIC_AREAS_CATALOG) {
    if (area.sectorValues.some((sv) => sectors.has(sv))) {
      matched.push(area.id);
    }
  }
  if (matched.length === 0 && intereses.alertas_fen) {
    matched.push("grd");
  }
  return matched.length > 0 ? matched : ["grd"];
}

export function getAreaSummaryLabel(intereses?: UserIntereses): string {
  const areaIds = detectAreasFromIntereses(intereses);
  if (areaIds.length === 1) {
    return THEMATIC_AREAS_CATALOG.find((a) => a.id === areaIds[0])?.label || "Personalizado";
  }
  return areaIds
    .slice(0, 2)
    .map((id) => THEMATIC_AREAS_CATALOG.find((a) => a.id === id)?.shortLabel || id)
    .join(" · ") + (areaIds.length > 2 ? ` +${areaIds.length - 2}` : "");
}

export function getPersonalizationKeywords(intereses?: UserIntereses): string[] {
  const areaIds = detectAreasFromIntereses(intereses);
  const kw = new Set<string>();
  for (const id of areaIds) {
    const area = THEMATIC_AREAS_CATALOG.find((a) => a.id === id);
    if (area) area.keywords.forEach((k) => kw.add(k));
  }
  return Array.from(kw);
}
