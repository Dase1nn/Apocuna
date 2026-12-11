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

export const GRD_SISTEMAS_LOPE_CATALOG: LopeSistemaOption[] = [
  {
    id: "apunte_004",
    nombre: "Invierte.pe (Inversión Pública)",
    relevanciaGrd: "Proyectos de prevención, defensa ribereña y reconstrucción",
  },
  {
    id: "apunte_001",
    nombre: "Presupuesto Público (PP 0068)",
    relevanciaGrd: "Programa Presupuestal de Reducción de Vulnerabilidad y Atención de Emergencias",
  },
  {
    id: "apunte_003",
    nombre: "SINAPLAN / CEPLAN",
    relevanciaGrd: "Política Nacional de Gestión del Riesgo de Desastres (PNGRD al 2050)",
  },
  {
    id: "apunte_005",
    nombre: "Control Gubernamental",
    relevanciaGrd: "Control concurrente en declaratorias de emergencia y obras de prevención",
  },
];
