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

export type ObservatorioAreaSlug =
  | "fen"
  | "seguridad"
  | "salud"
  | "conflictividad"
  | "integridad"
  | "infraestructura"
  | "educacion"
  | "capital_humano"
  | "electoral"
  | "democracia"
  | "trabajo"
  | "agro_alimentaria";

export type ObservatorioAxisId = "territorio" | "estado" | "sociedad";

export const OBSERVATORIO_AXES: Array<{
  id: ObservatorioAxisId;
  label: string;
  chipLabel: string;
}> = [
  {
    id: "territorio",
    label: "Territorio, Clima e Infraestructura",
    chipLabel: "Territorio y Clima",
  },
  {
    id: "estado",
    label: "Estado, Justicia y Democracia",
    chipLabel: "Estado y Democracia",
  },
  {
    id: "sociedad",
    label: "Servicios, Capital Humano y Trabajo",
    chipLabel: "Educación, Salud y Trabajo",
  },
];

export const THEMATIC_AREA_GROUPS: Array<{
  id: ObservatorioAxisId | "transversal";
  label: string;
}> = [
  ...OBSERVATORIO_AXES.map(({ id, label }) => ({ id, label })),
  { id: "transversal", label: "Transversales y Métodos" },
];

export type ThematicAreaId =
  | "grd"
  | "seguridad"
  | "salud"
  | "conflictividad"
  | "integridad"
  | "infraestructura"
  | "educacion"
  | "capital_humano"
  | "electoral"
  | "democracia"
  | "trabajo"
  | "agro_alimentaria"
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
  observatorioSlug?: ObservatorioAreaSlug;
  /** Agrupación visual por eje temático para onboarding y cuenta */
  axisGroup: ObservatorioAxisId | "transversal";
  /** Exactamente 1 valor corto y disjunto por área para respetar el límite de 20 ítems / 600 chars de firestore.rules */
  sectorValues: string[];
  /** Valores históricos aceptados al leer perfiles existentes en Firestore */
  legacySectorValues?: string[];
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
    shortDesc: "Seguimiento de servicios públicos, seguridad, salud y alertas FEN.",
    defaultArea: "sociales",
    defaultEjes: ["policy"],
  },
  {
    id: "otro",
    label: "Consultoría / Otro",
    shortDesc: "Cooperación internacional, ONG y análisis regulatorio.",
    defaultArea: "conflictividad",
    defaultEjes: ["policy", "polity"],
  },
];

export const THEMATIC_AREAS_CATALOG: ThematicAreaOption[] = [
  {
    id: "grd",
    label: "Riesgo de Desastres, Clima y Territorio",
    shortLabel: "GRD y Clima",
    shortDesc: "Monitoreo El Niño, declaratorias de emergencia, PP 0068 y CENEPRED.",
    observatorioSlug: "fen",
    axisGroup: "territorio",
    sectorValues: ["GRD y El Niño"],
    legacySectorValues: [
      "GRD y Desastres",
      "Clima y El Niño",
      "Gestión del Riesgo de Desastres (GRD)",
      "Clima y Fenómeno El Niño (FEN)",
      "Territorio y Descentralización",
      "Inversión y PP 0068",
    ],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: ["pedn_2050"],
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
    ],
    featuredRoute: "/fen",
    featuredLabel: "Observatorio El Niño y GRD",
  },
  {
    id: "seguridad",
    label: "Seguridad Ciudadana y Orden Interno",
    shortLabel: "Seguridad",
    shortDesc: "DATA-CRIM, SIDPOL, criminalidad organizada, INPE, DEVIDA y PP 0030.",
    observatorioSlug: "seguridad",
    axisGroup: "estado",
    sectorValues: ["Seguridad Ciudadana"],
    legacySectorValues: ["Orden Interno"],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: ["pn_seguridad_ciudadana_2030"],
    defaultLopeIds: ["apunte_001", "apunte_005", "apunte_011"],
    defaultFenAlerts: false,
    keywords: [
      "seguridad",
      "delito",
      "criminal",
      "extorsion",
      "sicariato",
      "homicidio",
      "policia",
      "mininter",
      "inpe",
      "penitenci",
      "devida",
      "sidpol",
      "enapres",
      "data-crim",
      "orden interno",
      "pp 0030",
      "migraciones",
    ],
    featuredRoute: "/observatorio/seguridad",
    featuredLabel: "Observatorio de Seguridad",
  },
  {
    id: "salud",
    label: "Salud Pública, Vigilancia y Sanidad",
    shortLabel: "Salud Pública",
    shortDesc: "SUSALUD, DIGEMID, INS, vigilancia epidemiológica, SENASA y SANIPES.",
    observatorioSlug: "salud",
    axisGroup: "sociedad",
    sectorValues: ["Salud Pública"],
    legacySectorValues: ["Sanidad y Vigilancia"],
    defaultEjes: ["policy"],
    defaultCeplanIds: ["pn_sst_2030"],
    defaultLopeIds: ["apunte_001", "apunte_005", "apunte_007"],
    defaultFenAlerts: false,
    keywords: [
      "salud",
      "minsa",
      "essalud",
      "susalud",
      "digemid",
      "ins",
      "sis",
      "dengue",
      "epidemi",
      "anemia",
      "medicament",
      "hospital",
      "vacun",
      "senasa",
      "sanipes",
      "sanidad",
      "inocuidad",
    ],
    featuredRoute: "/observatorio/salud",
    featuredLabel: "Observatorio de Salud Pública",
  },
  {
    id: "conflictividad",
    label: "Conflictividad, Infraestructura y Macro",
    shortLabel: "Conflictividad",
    shortDesc: "Zonas calientes: Planes de Infraestructura + Marco Macroeconómico, OEFA, SENACE y canon.",
    observatorioSlug: "conflictividad",
    axisGroup: "territorio",
    sectorValues: ["Conflictividad Social"],
    legacySectorValues: ["Infraestructura y Macro"],
    defaultEjes: ["policy", "polity", "politics"],
    defaultCeplanIds: ["pn_ambiente_2030", "pn_transporte_urbano"],
    defaultLopeIds: ["apunte_003", "apunte_004", "apunte_005", "apunte_001"],
    defaultFenAlerts: false,
    keywords: [
      "conflicto",
      "conflictividad",
      "mineri",
      "hidrocarb",
      "oefa",
      "senace",
      "geocatmin",
      "proinversion",
      "pnisc",
      "infraestructura",
      "canon",
      "regalia",
      "socioambient",
      "defensoria",
      "extractiv",
      "corredor",
      "eia",
      "consulta previa",
    ],
    featuredRoute: "/observatorio/conflictividad",
    featuredLabel: "Observatorio de Conflictividad",
  },
  {
    id: "integridad",
    label: "Integridad, Justicia y Contrataciones",
    shortLabel: "Integridad",
    shortDesc: "CONOSCE/OECE, SEACE, ICP-PCM, RNSSC, UIF-Perú, CPI y control anticorrupción.",
    observatorioSlug: "integridad",
    axisGroup: "estado",
    sectorValues: ["Integridad Pública"],
    legacySectorValues: ["Contrataciones"],
    defaultEjes: ["polity", "policy"],
    defaultCeplanIds: ["pn_modernizacion_2030", "pn_derechos_humanos_2040"],
    defaultLopeIds: ["apunte_005", "apunte_007", "apunte_011", "apunte_002"],
    defaultFenAlerts: false,
    keywords: [
      "integridad",
      "corrupc",
      "anticorrupc",
      "contratac",
      "conosce",
      "oece",
      "seace",
      "rnssc",
      "icp",
      "uif",
      "justicia",
      "poder judicial",
      "fiscalia",
      "procuraduria",
      "ley 32069",
      "sancion",
      "transparencia",
    ],
    featuredRoute: "/observatorio/integridad",
    featuredLabel: "Observatorio de Integridad",
  },
  {
    id: "infraestructura",
    label: "Infraestructura, Transporte y Conectividad",
    shortLabel: "Infraestructura",
    shortDesc: "INFOBRAS, SSI Invierte.pe, OSITRAN, PUNKU-OSIPTEL, ONSV, APN y brechas.",
    observatorioSlug: "infraestructura",
    axisGroup: "territorio",
    sectorValues: ["Infraestructura"],
    legacySectorValues: ["Transporte y Conectividad"],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: ["pn_transporte_urbano", "pn_seguridad_vial_2030"],
    defaultLopeIds: ["apunte_004", "apunte_001", "apunte_007", "apunte_005"],
    defaultFenAlerts: false,
    keywords: [
      "infraestructura",
      "infobras",
      "obras paralizadas",
      "ssi",
      "invierte",
      "ositran",
      "punku",
      "osiptel",
      "conectividad",
      "banda ancha",
      "transporte",
      "onsv",
      "seguridad vial",
      "apn",
      "puerto",
      "carretera",
      "mtc",
      "atu",
    ],
    featuredRoute: "/observatorio/infraestructura",
    featuredLabel: "Observatorio de Infraestructura",
  },
  {
    id: "educacion",
    label: "Educación Básica, Técnica y Universitaria",
    shortLabel: "Educación",
    shortDesc: "SICRECE/UMC, SUNEDU, Identicole, SINEACE, PISA, UNESCO UIS y PP 0090.",
    observatorioSlug: "educacion",
    axisGroup: "sociedad",
    sectorValues: ["Educación"],
    defaultEjes: ["policy"],
    defaultCeplanIds: ["pedn_2050"],
    defaultLopeIds: ["apunte_001", "apunte_003", "apunte_004", "apunte_006"],
    defaultFenAlerts: false,
    keywords: [
      "educaci",
      "minedu",
      "umc",
      "sicrece",
      "enla",
      "sunedu",
      "sineace",
      "siagie",
      "escale",
      "pronied",
      "identicole",
      "pisa",
      "universidad",
      "colegio",
      "docente",
      "aprendizaje",
      "pp 0090",
    ],
    featuredRoute: "/observatorio/educacion",
    featuredLabel: "Observatorio de Educación",
  },
  {
    id: "capital_humano",
    label: "Capital Humano, Habilidades e I+D",
    shortLabel: "Capital Humano",
    shortDesc: "DIT, CONCYTEC/RENACYT, PROCIENCIA, Mi Carrera, HCI, GII e IDH.",
    observatorioSlug: "capital_humano",
    axisGroup: "sociedad",
    sectorValues: ["Capital Humano e I+D"],
    defaultEjes: ["policy"],
    defaultCeplanIds: ["pn_cti", "pn_inclusion_social_2030"],
    defaultLopeIds: ["apunte_003", "apunte_001", "apunte_006"],
    defaultFenAlerts: false,
    keywords: [
      "capital humano",
      "concytec",
      "renacyt",
      "prociencia",
      "alicia",
      "perucris",
      "ciencia",
      "tecnologia",
      "innovacion",
      "habilidades",
      "desarrollo infantil",
      "infomidis",
      "hci",
      "mi carrera",
      "patente",
      "indecopi",
    ],
    featuredRoute: "/observatorio/capital_humano",
    featuredLabel: "Observatorio de Capital Humano",
  },
  {
    id: "electoral",
    label: "Sistema Electoral y Partidos Políticos",
    shortLabel: "Electoral",
    shortDesc: "ONPE, ROP, JNE, financiamiento partidario, voto electrónico e IDEA.",
    observatorioSlug: "electoral",
    axisGroup: "estado",
    sectorValues: ["Sistema Electoral"],
    defaultEjes: ["politics", "polity"],
    defaultCeplanIds: ["pn_modernizacion_2030"],
    defaultLopeIds: ["apunte_002", "apunte_005", "apunte_003"],
    defaultFenAlerts: false,
    keywords: [
      "electoral",
      "eleccion",
      "onpe",
      "jne",
      "reniec",
      "rop",
      "partido",
      "voto",
      "financiamiento partidario",
      "infogob",
      "candidat",
      "padron",
      "comicios",
      "idea",
    ],
    featuredRoute: "/observatorio/electoral",
    featuredLabel: "Observatorio Electoral",
  },
  {
    id: "democracia",
    label: "Calidad Democrática y Derechos",
    shortLabel: "Democracia",
    shortDesc: "Estado de derecho, libertad de prensa, IPYS, LAPOP, Latinobarómetro e índices globales.",
    observatorioSlug: "democracia",
    axisGroup: "estado",
    sectorValues: ["Calidad Democrática"],
    defaultEjes: ["politics", "polity"],
    defaultCeplanIds: ["pn_derechos_humanos_2040"],
    defaultLopeIds: ["apunte_002", "apunte_005", "apunte_011"],
    defaultFenAlerts: false,
    keywords: [
      "democracia",
      "democrati",
      "estado de derecho",
      "libertad de prensa",
      "ipys",
      "lapop",
      "latinobarometro",
      "derechos humanos",
      "ciudadania",
      "participacion",
      "opinion publica",
      "v-dem",
      "pluralismo",
      "gobernabilidad",
    ],
    featuredRoute: "/observatorio/democracia",
    featuredLabel: "Observatorio de Democracia",
  },
  {
    id: "trabajo",
    label: "Trabajo, Informalidad y Previsión Social",
    shortLabel: "Trabajo",
    shortDesc: "MTPE, SUNAFIL, OSEL, empleo formal/informal, salarios, AFP/ONP y protección social.",
    observatorioSlug: "trabajo",
    axisGroup: "sociedad",
    sectorValues: ["Trabajo e Informalidad"],
    defaultEjes: ["policy", "polity"],
    defaultCeplanIds: ["pn_sst_2030"],
    defaultLopeIds: ["apunte_001", "apunte_006", "apunte_005"],
    defaultFenAlerts: false,
    keywords: [
      "trabajo",
      "empleo",
      "laboral",
      "informalidad",
      "sunafil",
      "mtpe",
      "osel",
      "salario",
      "remuneracion",
      "afp",
      "onp",
      "pension",
      "prevision",
      "essalud",
      "sst",
      "desempleo",
    ],
    featuredRoute: "/observatorio/trabajo",
    featuredLabel: "Observatorio de Trabajo",
  },
  {
    id: "agro_alimentaria",
    label: "Agro, Pesca y Seguridad Alimentaria",
    shortLabel: "Agro y Pesca",
    shortDesc: "MIDAGRI, SIEA, SISAP, CENAGRO, IMARPE, FAOSTAT, WFP y cadenas rurales.",
    observatorioSlug: "agro_alimentaria",
    axisGroup: "territorio",
    sectorValues: ["Agro y Alimentación"],
    defaultEjes: ["policy"],
    defaultCeplanIds: ["pn_ambiente_2030", "pedn_2050"],
    defaultLopeIds: ["apunte_001", "apunte_003", "apunte_004"],
    defaultFenAlerts: false,
    keywords: [
      "agro",
      "agricul",
      "midagri",
      "siea",
      "sisap",
      "cenagro",
      "imarpe",
      "pesca",
      "acuicult",
      "faostat",
      "fao",
      "wfp",
      "alimenta",
      "seguridad alimentaria",
      "canasta",
      "riego",
      "campes",
    ],
    featuredRoute: "/observatorio/agro_alimentaria",
    featuredLabel: "Observatorio Agro y Alimentación",
  },
  {
    id: "economia",
    label: "Economía y Presupuesto Público",
    shortLabel: "Economía y PP",
    shortDesc: "Créditos suplementarios, Invierte.pe, contrataciones y SIAF.",
    axisGroup: "transversal",
    sectorValues: ["Economía y Finanzas"],
    legacySectorValues: ["Inversión Pública", "Contrataciones y Abastecimiento"],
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
    label: "Políticas Sociales e Inclusión",
    shortLabel: "Políticas Sociales",
    shortDesc: "Inclusión social, saneamiento, programas MIDIS y reducción de pobreza.",
    axisGroup: "transversal",
    sectorValues: ["Inclusión Social"],
    legacySectorValues: [
      "Educación y Brechas",
      "Salud y Seguridad Social",
      "Desarrollo e Inclusión Social",
      "Trabajo y Empleo",
    ],
    defaultEjes: ["policy"],
    defaultCeplanIds: ["pn_inclusion_social_2030"],
    defaultLopeIds: ["apunte_001", "apunte_003", "apunte_006", "apunte_002"],
    defaultFenAlerts: false,
    keywords: [
      "midis",
      "pobreza",
      "social",
      "juntos",
      "pension 65",
      "cuna mas",
      "programa",
      "vivienda",
      "saneamiento",
      "genero",
      "protecc",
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
    axisGroup: "transversal",
    sectorValues: ["Servicio Civil y LOPE"],
    legacySectorValues: [
      "Control e Integridad",
      "Modernización y Servicio Civil",
      "Control y Transparencia",
      "Justicia y Defensa Jurídica",
      "Descentralización y GORE",
    ],
    defaultEjes: ["polity", "politics"],
    defaultCeplanIds: ["pn_modernizacion_2030"],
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
    axisGroup: "transversal",
    sectorValues: ["Microdatos y Censos"],
    legacySectorValues: [
      "Evaluación Aplicada",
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
    relevanciaGrd: "Asignación PpR, créditos suplementarios y PP 0068 / PP 0030",
  },
  {
    id: "apunte_002",
    nombre: "Modernización del Estado (PNMGP 2030)",
    relevanciaGrd: "Simplificación, calidad regulatoria y gobierno abierto",
  },
  {
    id: "apunte_003",
    nombre: "Planeamiento Estratégico (CEPLAN)",
    relevanciaGrd: "PEDN 2050, políticas nacionales y planes territoriales PEI/POI",
  },
  {
    id: "apunte_004",
    nombre: "Inversión Pública (Invierte.pe)",
    relevanciaGrd: "PMI, expedientes, prevención y obras públicas estratégicas",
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
    sectores: ["GRD y El Niño"],
    politicas_ceplan_ids: ["pedn_2050"],
    sistemas_lope: ["apunte_004", "apunte_001", "apunte_003", "apunte_005"],
    alertas_fen: true,
  },
};

export const GRD_SUBFOCOS_CATALOG: GrdSubfocoOption[] = [
  {
    id: "fen_alertas",
    label: "Monitoreo El Niño y alertas SENAMHI/ENFEN",
    sectorValue: "Clima y El Niño",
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
    shortDesc: "PEDN 2050, planes territoriales y cartografía SIGRID de riesgos.",
    defaultSelected: true,
    relatedLopeIds: ["apunte_003"],
  },
  {
    id: "normas_grd",
    label: "Normas de Emergencia y GRD",
    sectorValue: "GRD y Desastres",
    shortDesc: "Decretos de emergencia, declaratorias, transferencias y control en El Peruano.",
    defaultSelected: true,
    relatedLopeIds: ["apunte_005"],
  },
  {
    id: "microdatos_territoriales",
    label: "Microdatos y Datos Territoriales",
    sectorValue: "Microdatos y Censos",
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
  const fallback = chosen.length > 0 ? chosen : [THEMATIC_AREAS_CATALOG[0]];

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

  // Enforce firestore.rules strict string-list limits (<= 20 items, joined <= 600 chars)
  const boundedSectores: string[] = [];
  let charBudget = 0;
  for (const s of sectoresSet) {
    if (boundedSectores.length >= 20) break;
    const addedLen = (boundedSectores.length > 0 ? 1 : 0) + s.length;
    if (charBudget + addedLen > 580) break;
    boundedSectores.push(s);
    charBudget += addedLen;
  }

  return {
    ejes: Array.from(ejesSet).slice(0, 3),
    sectores: boundedSectores,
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
    const allKnown = [...area.sectorValues, ...(area.legacySectorValues || [])];
    if (allKnown.some((sv) => sectors.has(sv))) {
      matched.push(area.id);
    }
  }
  if (matched.length === 0 && intereses.alertas_fen) {
    matched.push("grd");
  }
  return matched.length > 0 ? matched : ["grd"];
}

export function getObservatorioSlugsForIntereses(
  intereses?: UserIntereses
): ObservatorioAreaSlug[] {
  const areaIds = detectAreasFromIntereses(intereses);
  const slugs: ObservatorioAreaSlug[] = [];
  for (const id of areaIds) {
    const area = THEMATIC_AREAS_CATALOG.find((a) => a.id === id);
    if (area?.observatorioSlug && !slugs.includes(area.observatorioSlug)) {
      slugs.push(area.observatorioSlug);
    }
  }
  if (intereses?.alertas_fen && !slugs.includes("fen")) {
    slugs.unshift("fen");
  }
  return slugs;
}

export function getAreaSummaryLabel(intereses?: UserIntereses): string {
  const areaIds = detectAreasFromIntereses(intereses);
  if (areaIds.length === 1) {
    return THEMATIC_AREAS_CATALOG.find((a) => a.id === areaIds[0])?.label || "Personalizado";
  }
  return (
    areaIds
      .slice(0, 2)
      .map((id) => THEMATIC_AREAS_CATALOG.find((a) => a.id === id)?.shortLabel || id)
      .join(" · ") + (areaIds.length > 2 ? ` +${areaIds.length - 2}` : "")
  );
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
