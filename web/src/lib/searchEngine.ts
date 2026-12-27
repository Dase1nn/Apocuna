import type { ApocunaBundle, ObservatorioTopPaper } from "../types/apocuna";
import { resolveTopPapersBucket } from "../types/observatorio";
import { resolveFichaForItem } from "./dataService";

export type SearchModuleFilter =
  | "todos"
  | "normas"
  | "datos"
  | "observatorios"
  | "biblioteca"
  | "escuela";

export function getSearchModuleGroup(moduleName: string): SearchModuleFilter | "otros" {
  const m = normalizeText(moduleName);
  if (m.includes("norma")) return "normas";
  if (m.includes("datos") || m.includes("ficha") || m.includes("ceplan") || m.includes("politica")) {
    return "datos";
  }
  if (m.includes("observatorio") || m.includes("nino") || m.includes("fen")) {
    return "observatorios";
  }
  if (m.includes("biblioteca") || m.includes("revista") || m.includes("congreso")) {
    return "biblioteca";
  }
  if (m.includes("escuela") || m.includes("lope") || m.includes("beca")) {
    return "escuela";
  }
  return "otros";
}

export interface SearchHit {
  id: string;
  module: string;
  badge: string;
  title: string;
  subtitle: string;
  to: string;
  externalUrl?: string;
  score: number;
  matchType: "directo" | "asociado";
  matchReason?: string;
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
    definicion:
      "Establece los 11 Sistemas Administrativos del Estado (Presupuesto, Invierte.pe, Abastecimiento, RR.HH., Planeamiento, Control, etc.).",
    ruta: "/escuela?tab=sistemas",
    keywords: ["sistemas administrativos", "ley 29158", "estado", "rectoria", "modernizacion"],
  },
  {
    sigla: "CEPLAN",
    nombre: "Centro Nacional de Planeamiento Estratégico",
    definicion:
      "Ente rector del SINAPLAN que coordina y consolida las Políticas Nacionales Sectoriales, Multisectoriales y el PEDN al 2050.",
    ruta: "/datos?tab=ceplan",
    keywords: ["politicas nacionales", "sinaplan", "planificacion", "pedn", "ceplan"],
  },
  {
    sigla: "SIAF",
    nombre: "Sistema Integrado de Administración Financiera (MEF)",
    definicion:
      "Registra ingresos y gastos públicos (PIA, PIM, Devengado, Girado) consultables en Consulta Amigable.",
    ruta: "/ficha/mef_consulta_amigable",
    keywords: ["consulta amigable", "presupuesto", "gasto publico", "mef", "pia", "pim", "devengado"],
  },
  {
    sigla: "PP 0068",
    nombre: "Programa Presupuestal 0068 (PREVAED)",
    definicion:
      "Programa para Reducción de Vulnerabilidad y Atención de Emergencias por Desastres (clave ante lluvias, huaicos y Fenómeno El Niño).",
    ruta: "/fen?tab=catalogo",
    keywords: ["prevaed", "fen", "el nino", "emergencias", "riesgos", "mef", "lluvias", "desastres"],
  },
  {
    sigla: "FEN",
    nombre: "Fenómeno El Niño / Vigilancia Climática",
    definicion:
      "Monitoreo satelital (GOES-19), oceanográfico (ENFEN/IMARPE), hídrico (SUNASS/ANA) y geoespacial (SIGRID).",
    ruta: "/fen",
    keywords: ["el nino", "senamhi", "enfen", "sigrid", "lluvias", "indeci", "huaicos", "clima"],
  },
  {
    sigla: "ESCALE",
    nombre: "Estadística de la Calidad Educativa (MINEDU)",
    definicion:
      "Microdatos del Censo Educativo, Padrón de Instituciones Educativas (COD_MOD) y Encuesta Nacional a Docentes.",
    ruta: "/ficha/minedu_escale",
    keywords: ["minedu", "educacion", "censo escolar", "colegios", "escuelas", "docentes", "cod_mod"],
  },
  {
    sigla: "ENAHO",
    nombre: "Encuesta Nacional de Hogares (INEI)",
    definicion:
      "Encuesta principal del Perú para medir pobreza monetaria, ingresos, empleo, educación y acceso a programas sociales.",
    ruta: "/ficha/inei_microdatos_enaho_endes",
    keywords: ["inei", "microdatos", "pobreza", "hogares", "empleo", "spss", "stata"],
  },
  {
    sigla: "ENDES",
    nombre: "Encuesta Demográfica y de Salud Familiar (INEI)",
    definicion:
      "Fuente oficial para indicadores de anemia infantil, desnutrición crónica, salud materna, fecundidad y violencia familiar.",
    ruta: "/ficha/inei_microdatos_enaho_endes",
    keywords: ["inei", "anemia", "desnutricion", "salud", "infancia", "genero", "microdatos"],
  },
  {
    sigla: "BCRP",
    nombre: "Banco Central de Reserva del Perú (BCRPData)",
    definicion:
      "Series estadísticas macroeconómicas de PBI, inflación, tipo de cambio, empleo, ingresos y finanzas públicas.",
    ruta: "/ficha/bcrp_series",
    keywords: ["bcrpdata", "pbi", "inflacion", "macroeconomia", "empleo", "economia"],
  },
  {
    sigla: "PNDA",
    nombre: "Plataforma Nacional de Datos Abiertos (PCM)",
    definicion:
      "Catálogo nacional interoperable de datasets abiertos (CSV/JSON) publicados por entidades públicas peruanas.",
    ruta: "/ficha/pcm_datos_abiertos",
    keywords: ["datos abiertos", "pcm", "datasets", "transparencia", "gobierno digital"],
  },
  {
    sigla: "REDATAM",
    nombre: "INEI REDATAM — Censos Nacionales 2017",
    definicion:
      "Procesador censal para tabular microdatos de población, vivienda y necesidades básicas hasta nivel de centro poblado y UBIGEO.",
    ruta: "/ficha/inei_redatam_censo2017",
    keywords: ["censo 2017", "censos nacionales", "ubigeo", "inei", "centro poblado", "vivienda"],
  },
  {
    sigla: "CDC",
    nombre: "Centro Nacional de Epidemiología, Prevención y Control de Enfermedades",
    definicion:
      "Salas situacionales y datasets semanales de dengue, infecciones respiratorias, brotes y vigilancia epidemiológica.",
    ruta: "/ficha/minsa_cdc_peru",
    keywords: ["dengue", "epidemia", "epidemiologia", "minsa", "brotes", "salud"],
  },
  {
    sigla: "REUNIS",
    nombre: "Repositorio Único Nacional de Información en Salud (MINSA)",
    definicion:
      "Tableros de anemia, desnutrición, cobertura de vacunación, recursos humanos en salud y establecimientos.",
    ruta: "/ficha/minsa_reunis",
    keywords: ["minsa", "salud", "anemia", "desnutricion", "padron nominal", "hospitales"],
  },
  {
    sigla: "SIGRID",
    nombre: "Sistema de Información para la Gestión del Riesgo de Desastres (CENEPRED)",
    definicion:
      "Geoportal nacional de susceptibilidad a huaicos, inundaciones, deslizamientos, infraestructura expuesta y planes de prevención.",
    ruta: "/ficha/cenepred_sigrid",
    keywords: ["cenepred", "desastres", "huaicos", "lluvias", "riesgos", "geoportal", "fen"],
  },
  {
    sigla: "INDECI",
    nombre: "Instituto Nacional de Defensa Civil (COEN / SINPAD)",
    definicion:
      "Registro nacional de emergencias, declaratorias de estado de emergencia, daños y respuesta ante desastres.",
    ruta: "/ficha/indeci_coen_sinpad",
    keywords: ["coen", "sinpad", "emergencias", "desastres", "lluvias", "huaicos", "fen"],
  },
  {
    sigla: "SERVIR",
    nombre: "Autoridad Nacional del Servicio Civil y ENAP",
    definicion:
      "Ente rector del Sistema Administrativo de Gestión de Recursos Humanos del Estado, meritocracia y Escuela Nacional de Administración Pública.",
    ruta: "/escuela?tab=sistemas",
    keywords: ["servicio civil", "enap", "recursos humanos", "lope", "cursos", "capacitacion"],
  },
  {
    sigla: "EDEP",
    nombre: "Evaluación de Diseño y Ejecución Presupuestal (MEF)",
    definicion:
      "Evaluaciones independientes del desempeño, lógica causal y ejecución de programas presupuestales en el marco del PpR.",
    ruta: "/datos?tab=ceplan",
    keywords: ["evaluacion", "ppr", "mef", "presupuesto", "programas sociales", "cuna mas"],
  },
  {
    sigla: "PPR",
    nombre: "Presupuesto por Resultados (MEF)",
    definicion:
      "Estrategia de gestión pública que vincula la asignación presupuestal a productos y resultados medibles para la población.",
    ruta: "/datos?tab=ceplan",
    keywords: ["presupuesto por resultados", "mef", "pp 0068", "edep", "gasto publico"],
  },
  {
    sigla: "INFOGOB",
    nombre: "Observatorio para la Gobernabilidad (JNE)",
    definicion:
      "Base histórica electoral del Perú: resultados municipales, regionales y nacionales, autoridades electas, partidos y vacancias.",
    ruta: "/ficha/jne_infogob",
    keywords: ["jne", "elecciones", "partidos", "municipalidades", "regiones", "democracia"],
  },
  {
    sigla: "IPE",
    nombre: "Instituto Peruano de Economía",
    definicion:
      "Centro de análisis económico que publica estudios sobre macroeconomía, empleo, canon, inversión pública e infraestructura.",
    ruta: "/ficha/ipe_incore",
    keywords: ["incore", "economia", "inversion", "canon", "empleo", "regiones"],
  },
  {
    sigla: "INCORE",
    nombre: "Índice de Competitividad Regional (IPE)",
    definicion:
      "Comparador subnacional de 40+ indicadores en 6 pilares (entorno económico, infraestructura, salud, educación, laboral e instituciones).",
    ruta: "/ficha/ipe_incore",
    keywords: ["ipe", "regiones", "descentralizacion", "competitividad", "educacion", "salud"],
  },
  {
    sigla: "GRADE",
    nombre: "Grupo de Análisis para el Desarrollo",
    definicion:
      "Centro de investigación aplicada con evidencia rigurosa sobre educación, pobreza, agricultura, programas sociales y empleo.",
    ruta: "/ficha/grade_evidencia",
    keywords: ["investigacion", "tesis", "educacion", "pobreza", "evaluacion", "politicas publicas"],
  },
  {
    sigla: "CIES",
    nombre: "Consorcio de Investigación Económica y Social",
    definicion:
      "Red académica peruana que financia y difunde investigaciones sobre desarrollo, minería/canon, ambiente, género y gestión pública.",
    ruta: "/ficha/cies_investigaciones",
    keywords: ["investigacion", "tesis", "canon", "descentralizacion", "genero", "conflictos"],
  },
  {
    sigla: "IEP",
    nombre: "Instituto de Estudios Peruanos",
    definicion:
      "Estudios de opinión pública, democracia, partidos políticos, conflictos sociales, desigualdad y repositorio editorial de ciencias sociales.",
    ruta: "/ficha/iep_opinion_repositorio",
    keywords: ["elecciones", "partidos", "conflictos", "opinion", "investigacion", "tesis"],
  },
  {
    sigla: "POLITY / POLICY",
    nombre: "Ejes analíticos Polity y Policy",
    definicion:
      "Polity refiere a la arquitectura e instituciones del Estado; Policy a las políticas públicas sectoriales e intervenciones.",
    ruta: "/normas",
    keywords: ["normas", "el peruano", "gestion publica", "politicas publicas", "ley", "decreto"],
  },
  // Siglas oficiales — Seguridad Ciudadana
  {
    sigla: "ENAPRES",
    nombre: "Encuesta Nacional de Programas Presupuestales (INEI)",
    definicion:
      "Mide victimización, percepción de inseguridad, denuncias y desempeño de programas presupuestales como PP 0030.",
    ruta: "/observatorio/seguridad",
    keywords: ["seguridad", "victimizacion", "delitos", "pp 0030", "inei", "inseguridad"],
  },
  {
    sigla: "DATA-CRIM",
    nombre: "Sistema Integrado de Estadísticas de la Criminalidad y Seguridad Ciudadana (INEI)",
    definicion:
      "Plataforma georreferenciada oficial del INEI que consolida denuncias policiales, homicidios y victimización.",
    ruta: "/observatorio/seguridad",
    keywords: ["datacrim", "criminalidad", "homicidios", "denuncias", "seguridad", "inei"],
  },
  {
    sigla: "SIDPOL",
    nombre: "Sistema de Denuncias Policiales (PNP / MININTER)",
    definicion:
      "Registro administrativo de denuncias por delitos y faltas en comisarías a nivel nacional.",
    ruta: "/observatorio/seguridad",
    keywords: ["mininter", "policia", "pnp", "denuncias", "extorsion", "delitos", "seguridad"],
  },
  {
    sigla: "INPE",
    nombre: "Instituto Nacional Penitenciario",
    definicion:
      "Estadísticas de población penitenciaria, hacinamiento, delitos de ingreso y establecimientos penales del Perú.",
    ruta: "/observatorio/seguridad",
    keywords: ["penales", "carceles", "poblacion penitenciaria", "seguridad", "orden interno"],
  },
  {
    sigla: "MININTER",
    nombre: "Ministerio del Interior — Observatorio Nacional de Seguridad Ciudadana",
    definicion:
      "Ente rector de orden interno, Policía Nacional y Política Nacional Multisectorial de Seguridad Ciudadana al 2030.",
    ruta: "/observatorio/seguridad",
    keywords: ["seguridad ciudadana", "orden interno", "pnp", "sidpol", "pnmsc", "pp 0030"],
  },
  {
    sigla: "DEVIDA",
    nombre: "Comisión Nacional para el Desarrollo y Vida sin Drogas (OPD)",
    definicion:
      "Observatorio Peruano de Drogas: monitoreo de cultivos ilícitos, narcotráfico y políticas de desarrollo alternativo.",
    ruta: "/observatorio/seguridad",
    keywords: ["drogas", "narcotrafico", "cultivos", "seguridad", "crimen organizado"],
  },
  // Siglas oficiales — Salud Pública y Sanidad
  {
    sigla: "SUSALUD",
    nombre: "Superintendencia Nacional de Salud (RENIPRESS)",
    definicion:
      "Registro Nacional de IPRESS, disponibilidad de camas, reclamos de usuarios y supervisión de aseguradoras de salud.",
    ruta: "/observatorio/salud",
    keywords: ["renipress", "ipress", "hospitales", "clinicas", "salud", "aseguramiento"],
  },
  {
    sigla: "DIGEMID",
    nombre: "Dirección General de Medicamentos, Insumos y Drogas (MINSA)",
    definicion:
      "Observatorio Peruano de Productos Farmacéuticos para comparar precios, disponibilidad y stock de medicamentos.",
    ruta: "/observatorio/salud",
    keywords: ["medicamentos", "farmacias", "precios", "stock", "minsa", "salud"],
  },
  {
    sigla: "INS",
    nombre: "Instituto Nacional de Salud",
    definicion:
      "Investigación en salud pública, vigilancia laboratorial, evaluación de tecnologías sanitarias y nutrición (CENAN).",
    ruta: "/observatorio/salud",
    keywords: ["laboratorio", "vigilancia", "cenan", "salud publica", "minsa"],
  },
  {
    sigla: "SENASA",
    nombre: "Servicio Nacional de Sanidad Agraria",
    definicion:
      "Autoridad nacional en sanidad vegetal, sanidad animal e inocuidad agroalimentaria del Perú.",
    ruta: "/observatorio/salud",
    keywords: ["sanidad", "inocuidad", "agropecuario", "alimentos", "plagas", "midagri"],
  },
  {
    sigla: "SANIPES",
    nombre: "Autoridad Nacional de Sanidad e Inocuidad en Pesca y Acuicultura",
    definicion:
      "Supervisión sanitaria e inocuidad de recursos hidrobiológicos, pesca y acuicultura en el Perú.",
    ruta: "/observatorio/salud",
    keywords: ["sanidad", "pesca", "acuicultura", "inocuidad", "alimentos", "produce"],
  },
  {
    sigla: "OPS",
    nombre: "Organización Panamericana de la Salud (PAHO / PLISA)",
    definicion:
      "Plataforma de Información en Salud para las Américas con indicadores comparados de mortalidad, vacunación y sistemas sanitarios.",
    ruta: "/observatorio/salud",
    keywords: ["paho", "plisa", "salud publica", "america latina", "epidemiologia"],
  },
  {
    sigla: "OMS",
    nombre: "Organización Mundial de la Salud (WHO Data / GHO)",
    definicion:
      "Global Health Observatory: estadísticas sanitarias globales, carga de enfermedad y metas ODS de salud.",
    ruta: "/observatorio/salud",
    keywords: ["who", "gho", "salud global", "epidemiologia", "vacunacion"],
  },
  // Siglas oficiales — Conflictividad, Infraestructura y Macro
  {
    sigla: "OEFA",
    nombre: "Organismo de Evaluación y Fiscalización Ambiental",
    definicion:
      "Portal Interactivo de Fiscalización Ambiental (PIFA), emergencias ambientales, sanciones y seguimiento de pasivos.",
    ruta: "/observatorio/conflictividad",
    keywords: ["fiscalizacion ambiental", "mineria", "emergencias ambientales", "conflictos", "minam"],
  },
  {
    sigla: "SENACE",
    nombre: "Servicio Nacional de Certificación Ambiental para las Inversiones Sostenibles",
    definicion:
      "Evaluación de Estudios de Impacto Ambiental detallados (EIA-d) y participación ciudadana en grandes proyectos.",
    ruta: "/observatorio/conflictividad",
    keywords: ["eia", "certificacion ambiental", "proyectos", "infraestructura", "conflictividad"],
  },
  {
    sigla: "GEOCATMIN",
    nombre: "Sistema Geológico y Catastral Minero (INGEMMET)",
    definicion:
      "Geoportal oficial de concesiones mineras, derechos mineros, superposición territorial y geología del Perú.",
    ruta: "/observatorio/conflictividad",
    keywords: ["ingemmet", "catastro minero", "concesiones", "mineria", "territorio", "conflictividad"],
  },
  {
    sigla: "PNISC",
    nombre: "Plan Nacional de Infraestructura Sostenible para la Competitividad (MEF)",
    definicion:
      "Cartera priorizada de grandes proyectos de transporte, energía, agua y conectividad para anticipar zonas calientes territoriales.",
    ruta: "/observatorio/conflictividad",
    keywords: ["infraestructura", "mef", "proyectos", "corredores", "zonas calientes", "conflictividad"],
  },
  {
    sigla: "MMM",
    nombre: "Marco Macroeconómico Multianual (MEF)",
    definicion:
      "Proyecciones oficiales de PBI, precios de commodities, reglas fiscales y transferencias de canon/regalías por 4 años.",
    ruta: "/observatorio/conflictividad",
    keywords: ["macroeconomia", "mef", "commodities", "canon", "regalias", "zonas calientes"],
  },
  {
    sigla: "PROINVERSION",
    nombre: "Agencia de Promoción de la Inversión Privada",
    definicion:
      "Cartera de Asociaciones Público-Privadas (APP), Proyectos en Activos y Obras por Impuestos (OxI) en el Perú.",
    ruta: "/observatorio/conflictividad",
    keywords: ["app", "oxi", "infraestructura", "inversion privada", "concesiones", "conflictividad"],
  },
  {
    sigla: "EJATLAS",
    nombre: "Global Atlas of Environmental Justice",
    definicion:
      "Mapa global colaborativo que documenta conflictos socioambientales, extractivos e infraestructura en Perú y el mundo.",
    ruta: "/observatorio/conflictividad",
    keywords: ["conflictos socioambientales", "justicia ambiental", "mineria", "extractivismo"],
  },
  {
    sigla: "EITI",
    nombre: "Extractive Industries Transparency Initiative (EITI Perú)",
    definicion:
      "Estándar internacional de transparencia de pagos, canon, regalías y rentas mineras e hidrocarburíferas.",
    ruta: "/observatorio/conflictividad",
    keywords: ["extractivas", "transparencia", "canon", "regalias", "mineria", "hidrocarburos"],
  },
  // Siglas oficiales — Integridad, Justicia y Contrataciones
  {
    sigla: "CONOSCE",
    nombre: "Plataforma de Inteligencia de Negocios en Contrataciones Públicas (OECE)",
    definicion:
      "Tableros abiertos del OECE sobre adjudicaciones, proveedores, montos contratados, competencia y alertas en compras públicas.",
    ruta: "/observatorio/integridad",
    keywords: ["oece", "osce", "seace", "contrataciones", "proveedores", "compras publicas", "integridad"],
  },
  {
    sigla: "OECE",
    nombre: "Organismo Especializado para las Contrataciones Públicas Eficientes (ex-OSCE)",
    definicion:
      "Ente supervisor de la Ley General de Contrataciones Públicas N° 32069, registro de proveedores (RNP) y plataforma SEACE/CONOSCE.",
    ruta: "/observatorio/integridad",
    keywords: ["osce", "ley 32069", "contrataciones", "seace", "conosce", "abastecimiento", "integridad"],
  },
  {
    sigla: "SEACE",
    nombre: "Sistema Electrónico de Contrataciones del Estado (OECE)",
    definicion:
      "Buscador oficial de procesos de selección, órdenes de compra, contratos, adendas y expedientes de contratación pública.",
    ruta: "/observatorio/integridad",
    keywords: ["oece", "conosce", "licitaciones", "contratos", "proveedores", "compras publicas", "integridad"],
  },
  {
    sigla: "RNSSC",
    nombre: "Registro Nacional de Sanciones contra Servidores Civiles (SERVIR)",
    definicion:
      "Registro oficial de funcionarios y servidores civiles inhabilitados o destituidos por faltas administrativas o delitos.",
    ruta: "/observatorio/integridad",
    keywords: ["servir", "sanciones", "inhabilitacion", "servidores civiles", "integridad", "corrupcion"],
  },
  {
    sigla: "ICP",
    nombre: "Índice de Capacidad Preventiva frente a la Corrupción (SIP-PCM)",
    definicion:
      "Evaluación periódica de la Secretaría de Integridad Pública (PCM) sobre la implementación del Modelo de Integridad en entidades públicas.",
    ruta: "/observatorio/integridad",
    keywords: ["integridad publica", "pcm", "modelo de integridad", "anticorrupcion", "prevencion"],
  },
  {
    sigla: "UIF",
    nombre: "Unidad de Inteligencia Financiera del Perú (SBS)",
    definicion:
      "Estadísticas de reportes de operaciones sospechosas (ROS), lavado de activos y financiamiento ilícito en el Perú.",
    ruta: "/observatorio/integridad",
    keywords: ["sbs", "lavado de activos", "ros", "corrupcion", "delitos financieros", "integridad"],
  },
  {
    sigla: "CPI",
    nombre: "Corruption Perceptions Index (Transparency International)",
    definicion:
      "Índice global anual de percepción de la corrupción en el sector público que permite comparar al Perú en series históricas.",
    ruta: "/observatorio/integridad",
    keywords: ["transparencia internacional", "corrupcion", "ranking", "integridad", "gobernanza"],
  },
  {
    sigla: "V-DEM",
    nombre: "Varieties of Democracy (V-Dem Institute)",
    definicion:
      "Base comparada global sobre calidad democrática, independencia judicial, estado de derecho y corrupción política.",
    ruta: "/observatorio/integridad",
    keywords: ["vdem", "democracia", "estado de derecho", "justicia", "corrupcion", "instituciones"],
  },
  // Siglas oficiales — Infraestructura, Transporte y Conectividad
  {
    sigla: "INFOBRAS",
    nombre: "Sistema de Información de Obras Públicas (Contraloría General)",
    definicion:
      "Plataforma nacional de seguimiento físico-financiero de obras públicas, obras paralizadas y georreferenciación por CUI.",
    ruta: "/observatorio/infraestructura",
    keywords: ["obras paralizadas", "contraloria", "obras publicas", "cui", "infraestructura", "inversion"],
  },
  {
    sigla: "SSI",
    nombre: "Sistema de Seguimiento de Inversiones (MEF — Invierte.pe)",
    definicion:
      "Consulta oficial del ciclo de inversión pública por Código Único de Inversiones (CUI): viabilidad, expediente técnico y devengado.",
    ruta: "/observatorio/infraestructura",
    keywords: ["invierte.pe", "cui", "mef", "inversion publica", "proyectos", "infraestructura"],
  },
  {
    sigla: "OSITRAN",
    nombre: "Organismo Supervisor de la Inversión en Infraestructura de Transporte de Uso Público",
    definicion:
      "Supervisión y estadísticas de concesiones de carreteras, puertos, aeropuertos, vías férreas y Metro de Lima.",
    ruta: "/observatorio/infraestructura",
    keywords: ["concesiones", "carreteras", "puertos", "aeropuertos", "metro", "transporte", "infraestructura"],
  },
  {
    sigla: "PUNKU",
    nombre: "Plataforma de Estadísticas de Telecomunicaciones (OSIPTEL)",
    definicion:
      "Portal interactivo de acceso a internet fijo y móvil, banda ancha, cobertura distrital y brecha de conectividad digital.",
    ruta: "/observatorio/infraestructura",
    keywords: ["osiptel", "telecomunicaciones", "internet", "banda ancha", "conectividad", "infraestructura"],
  },
  {
    sigla: "OSIPTEL",
    nombre: "Organismo Supervisor de Inversión Privada en Telecomunicaciones",
    definicion:
      "Regulador nacional de telecomunicaciones que publica indicadores de conectividad, calidad de red y cobertura a través de PUNKU.",
    ruta: "/observatorio/infraestructura",
    keywords: ["punku", "internet", "banda ancha", "telecomunicaciones", "conectividad", "brecha digital"],
  },
  {
    sigla: "ONSV",
    nombre: "Observatorio Nacional de Seguridad Vial (MTC)",
    definicion:
      "Estadísticas oficiales de siniestros de tránsito, fatalidades viales, corredores críticos y gestión del transporte terrestre.",
    ruta: "/observatorio/infraestructura",
    keywords: ["mtc", "seguridad vial", "siniestros", "transporte", "carreteras", "movilidad"],
  },
  {
    sigla: "APN",
    nombre: "Autoridad Portuaria Nacional",
    definicion:
      "Boletines estadísticos del sistema portuario peruano: movimiento de carga, contenedores, Callao, Chancay y terminales regionales.",
    ruta: "/observatorio/infraestructura",
    keywords: ["puertos", "callao", "chancay", "carga", "logistica", "comercio exterior", "infraestructura"],
  },
  {
    sigla: "LPI",
    nombre: "Logistics Performance Index (Banco Mundial)",
    definicion:
      "Indicador global comparado de desempeño logístico, infraestructura comercial, aduanas y conectividad de transporte.",
    ruta: "/observatorio/infraestructura",
    keywords: ["banco mundial", "logistica", "puertos", "transporte", "infraestructura", "competitividad"],
  },
  // Siglas oficiales — Educación Básica, Técnica y Universitaria
  {
    sigla: "UMC",
    nombre: "Oficina de Medición de la Calidad de los Aprendizajes (MINEDU)",
    definicion:
      "Ente técnico del MINEDU encargado de las evaluaciones nacionales de logros de aprendizaje (ENLA/ECE) y participación en PISA y ERCE.",
    ruta: "/observatorio/educacion",
    keywords: ["minedu", "enla", "ece", "pisa", "aprendizajes", "educacion", "sicrece"],
  },
  {
    sigla: "SICRECE",
    nombre: "Sistema de Consulta de Resultados de Evaluaciones (UMC — MINEDU)",
    definicion:
      "Plataforma oficial para consultar resultados históricos de evaluaciones censales y muestrales de aprendizaje por región, UGEL y escuela.",
    ruta: "/observatorio/educacion",
    keywords: ["umc", "minedu", "enla", "ece", "aprendizajes", "colegios", "educacion"],
  },
  {
    sigla: "SUNEDU",
    nombre: "Superintendencia Nacional de Educación Superior Universitaria",
    definicion:
      "Supervisa el licenciamiento universitario, publica el registro de grados/títulos y mantiene el Sistema de Información Universitaria (TUNI).",
    ruta: "/observatorio/educacion",
    keywords: ["universidades", "licenciamiento", "tuni", "educacion superior", "grados", "titulos"],
  },
  {
    sigla: "SIAGIE",
    nombre: "Sistema de Información de Apoyo a la Gestión de la Institución Educativa (MINEDU)",
    definicion:
      "Registro administrativo nacional de matrícula escolar, asistencia, traslados y actas de evaluación en educación básica.",
    ruta: "/observatorio/educacion",
    keywords: ["minedu", "matricula", "desercion", "colegios", "escuelas", "educacion"],
  },
  {
    sigla: "SINEACE",
    nombre: "Sistema Nacional de Evaluación, Acreditación y Certificación de la Calidad Educativa",
    definicion:
      "Organismo encargado de acreditar programas educativos y certificar competencias profesionales y técnicas en el Perú.",
    ruta: "/observatorio/educacion",
    keywords: ["acreditacion", "calidad educativa", "certificacion", "universidades", "educacion"],
  },
  // Siglas oficiales — Capital Humano, Habilidades e I+D
  {
    sigla: "CONCYTEC",
    nombre: "Consejo Nacional de Ciencia, Tecnología e Innovación",
    definicion:
      "Ente rector del SINACTI que administra RENACYT, CTI Vitae, el repositorio ALICIA, PerúCRIS y el Censo Nacional de I+D.",
    ruta: "/observatorio/capital_humano",
    keywords: ["ciencia", "tecnologia", "innovacion", "renacyt", "prociencia", "alicia", "capital humano"],
  },
  {
    sigla: "RENACYT",
    nombre: "Registro Nacional Científico, Tecnológico y de Innovación Tecnológica (CONCYTEC)",
    definicion:
      "Directorio oficial y clasificación de investigadores peruanos según producción científica, patentes y proyectos I+D.",
    ruta: "/observatorio/capital_humano",
    keywords: ["concytec", "investigadores", "cti vitae", "ciencia", "idi", "capital humano"],
  },
  {
    sigla: "HCI",
    nombre: "Human Capital Index (Banco Mundial)",
    definicion:
      "Índice comparado del Banco Mundial que estima el capital humano acumulado en salud, supervivencia y escolaridad ajustada por aprendizaje.",
    ruta: "/observatorio/capital_humano",
    keywords: ["banco mundial", "capital humano", "salud", "educacion", "productividad", "habilidades"],
  },
  // Siglas oficiales — Sistema Electoral y Partidos Políticos
  {
    sigla: "ONPE",
    nombre: "Oficina Nacional de Procesos Electorales",
    definicion:
      "Organismo electoral encargado de organizar comicios, publicar actas y resultados oficiales, y supervisar el financiamiento partidario (CLARIDAD).",
    ruta: "/observatorio/electoral",
    keywords: ["elecciones", "electoral", "claridad", "financiamiento partidario", "voto", "actas"],
  },
  {
    sigla: "ROP",
    nombre: "Registro de Organizaciones Políticas (JNE)",
    definicion:
      "Padrón oficial de partidos políticos, movimientos regionales inscritos, directivas, sanciones y padrones de afiliados.",
    ruta: "/observatorio/electoral",
    keywords: ["jne", "partidos politicos", "movimientos regionales", "afiliados", "electoral"],
  },
  {
    sigla: "IDEA",
    nombre: "Instituto Internacional para la Democracia y la Asistencia Electoral",
    definicion:
      "Organismo intergubernamental que publica bases comparadas de participación electoral, financiamiento político y estado de la democracia.",
    ruta: "/observatorio/electoral",
    keywords: ["democracia", "elecciones", "financiamiento politico", "participacion", "electoral"],
  },
  // Siglas oficiales — Calidad Democrática y Derechos
  {
    sigla: "IPYS",
    nombre: "Instituto Prensa y Sociedad",
    definicion:
      "Organización de monitoreo de libertad de prensa, acceso a la información pública y agresiones contra periodistas en Perú y América Latina.",
    ruta: "/observatorio/democracia",
    keywords: ["libertad de prensa", "periodismo", "democracia", "derechos", "informacion publica"],
  },
  {
    sigla: "LAPOP",
    nombre: "Latin American Public Opinion Project (Barómetro de las Américas)",
    definicion:
      "Encuesta comparada de cultura política, apoyo a la democracia, confianza institucional y corrupción en Perú y las Américas.",
    ruta: "/observatorio/democracia",
    keywords: ["opinion publica", "democracia", "confianza institucional", "barometro", "cultura politica"],
  },
  // Siglas oficiales — Trabajo, Informalidad y Previsión Social
  {
    sigla: "SUNAFIL",
    nombre: "Superintendencia Nacional de Fiscalización Laboral",
    definicion:
      "Autoridad responsable de la inspección laboral, cumplimiento de derechos de trabajadores, formalización y seguridad y salud en el trabajo.",
    ruta: "/observatorio/trabajo",
    keywords: ["inspeccion laboral", "trabajo", "informalidad", "sst", "derechos laborales", "mtpe"],
  },
  {
    sigla: "OSEL",
    nombre: "Observatorio Socio Económico Laboral (MTPE)",
    definicion:
      "Red regional del Ministerio de Trabajo que publica diagnósticos del mercado laboral, remuneraciones, empleo juvenil y brechas formativas.",
    ruta: "/observatorio/trabajo",
    keywords: ["mtpe", "empleo", "mercado laboral", "salarios", "trabajo", "regiones"],
  },
  {
    sigla: "AFP",
    nombre: "Administradoras de Fondos de Pensiones (SPP — SBS)",
    definicion:
      "Entidades privadas del Sistema Privado de Pensiones reguladas por la SBS; estadísticas de afiliados, fondos, comisiones y retiros.",
    ruta: "/observatorio/trabajo",
    keywords: ["pensiones", "prevision social", "sbs", "spp", "jubilacion", "trabajo"],
  },
  {
    sigla: "ONP",
    nombre: "Oficina de Normalización Previsional (SNP)",
    definicion:
      "Organismo público que administra el Sistema Nacional de Pensiones, aportes, pensionistas y prestaciones previsionales del Estado.",
    ruta: "/observatorio/trabajo",
    keywords: ["pensiones", "prevision social", "snp", "jubilacion", "aportes", "trabajo"],
  },
  // Siglas oficiales — Agro, Pesca y Seguridad Alimentaria
  {
    sigla: "SIEA",
    nombre: "Sistema Integrado de Estadística Agraria (MIDAGRI)",
    definicion:
      "Plataforma oficial del MIDAGRI con series de producción, superficie cosechada, rendimientos y precios en chacra y mercados mayoristas.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["midagri", "agricultura", "cosechas", "precios", "agro", "produccion agraria"],
  },
  {
    sigla: "SISAP",
    nombre: "Sistema de Abastecimiento y Precios (MIDAGRI)",
    definicion:
      "Monitoreo diario de volúmenes ingresados y precios mayoristas de alimentos agrícolas en Lima Metropolitana y mercados regionales.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["midagri", "precios", "alimentos", "abastecimiento", "mercados", "canasta", "agro"],
  },
  {
    sigla: "CENAGRO",
    nombre: "Censo Nacional Agropecuario (INEI)",
    definicion:
      "Censo estructural de productores, unidades agropecuarias, titulación, riego, crédito agrario y tecnología rural en el Perú.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["inei", "agro", "censo agrario", "productores", "riego", "rural", "midagri"],
  },
  {
    sigla: "IMARPE",
    nombre: "Instituto del Mar del Perú",
    definicion:
      "Entidad científica del sector pesca encargada de evaluar biomasa marina, vedas, desembarques pesqueros y condiciones oceanográficas.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["pesca", "anchoveta", "biomasa", "mar", "enfen", "produce", "seguridad alimentaria"],
  },
  {
    sigla: "FAOSTAT",
    nombre: "Base Estadística Mundial de la FAO",
    definicion:
      "Series comparadas de producción agropecuaria, pesca, emisiones agrícolas, balanza comercial e indicadores de inseguridad alimentaria.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["fao", "seguridad alimentaria", "agricultura", "hambre", "precios", "alimentos"],
  },
  {
    sigla: "WFP",
    nombre: "World Food Programme — Programa Mundial de Alimentos (ONU)",
    definicion:
      "Monitoreo global y nacional de inseguridad alimentaria aguda, vulnerabilidad ante shocks climáticos y acceso a la canasta básica.",
    ruta: "/observatorio/agro_alimentaria",
    keywords: ["pma", "alimentos", "seguridad alimentaria", "canasta basica", "hambre", "clima"],
  },
];

export interface SemanticCluster {
  id: string;
  label: string;
  triggers: string[];
  terms: string[];
}

export const SEMANTIC_CLUSTERS: SemanticCluster[] = [
  {
    id: "pobreza_inclusion",
    label: "Pobreza, hogares e inclusión social",
    triggers: [
      "pobreza",
      "pobre",
      "vulnerabilidad",
      "vulnerable",
      "desigualdad",
      "exclusion",
      "inclusion social",
      "hogares",
      "hogar",
      "focalizacion",
      "enaho",
      "redatam",
      "midis",
      "juntos",
      "pension 65",
      "cuna mas",
      "sisfoh",
      "haku winay",
      "programas sociales",
      "pndis",
    ],
    terms: [
      "pobreza",
      "vulnerabilidad",
      "enaho",
      "inei",
      "redatam",
      "juntos",
      "pension 65",
      "cuna mas",
      "pndis",
      "midis",
      "focalizacion",
      "haku winay",
      "qali warma",
      "hogares",
      "inclusion social",
      "desigualdad",
      "banco mundial",
      "pnud",
      "unicef",
      "grade",
      "cies",
      "incore",
    ],
  },
  {
    id: "salud_nutricion",
    label: "Salud pública, anemia y vigilancia epidemiológica",
    triggers: [
      "anemia",
      "desnutricion",
      "nutricion",
      "alimentacion",
      "salud",
      "dengue",
      "epidemia",
      "epidemiologia",
      "brote",
      "brotes",
      "metaxenicas",
      "enfermedad",
      "hospital",
      "minsa",
      "endes",
      "reunis",
      "cdc",
      "vacunacion",
    ],
    terms: [
      "salud",
      "minsa",
      "reunis",
      "cdc",
      "epidemiologia",
      "dengue",
      "brotes",
      "metaxenicas",
      "anemia",
      "desnutricion",
      "endes",
      "inei",
      "infancia",
      "desarrollo infantil",
      "cuna mas",
      "alimentacion escolar",
      "qali warma",
      "unicef",
      "padron nominal",
    ],
  },
  {
    id: "agua_saneamiento",
    label: "Agua potable, cuencas y saneamiento",
    triggers: [
      "agua",
      "saneamiento",
      "alcantarillado",
      "potable",
      "cuenca",
      "cuencas",
      "hidrico",
      "hidrica",
      "hidrologia",
      "eps",
      "rio",
      "rios",
      "caudal",
      "sunass",
      "ana",
      "cami yaku",
      "snirh",
    ],
    terms: [
      "agua",
      "saneamiento",
      "agua potable",
      "sunass",
      "cami yaku",
      "ana",
      "snirh",
      "hidrico",
      "hidrologia",
      "cuencas",
      "caudal",
      "rios",
      "eps",
      "drenaje",
    ],
  },
  {
    id: "clima_fen_desastres",
    label: "Riesgo climático, FEN y PP 0068",
    triggers: [
      "lluvia",
      "lluvias",
      "precipitacion",
      "huaico",
      "huaicos",
      "deslizamiento",
      "deslizamientos",
      "inundacion",
      "inundaciones",
      "desastre",
      "desastres",
      "emergencia",
      "emergencias",
      "clima",
      "climatico",
      "climatica",
      "fen",
      "el nino",
      "enfen",
      "sigrid",
      "cenepred",
      "indeci",
      "senamhi",
      "sinpad",
      "coen",
      "prevaed",
      "pp 0068",
      "quebrada",
      "quebradas",
      "drenaje",
      "anin",
      "igp",
    ],
    terms: [
      "fen",
      "el nino",
      "enfen",
      "senamhi",
      "sigrid",
      "cenepred",
      "indeci",
      "coen",
      "sinpad",
      "prevaed",
      "pp 0068",
      "huaicos",
      "deslizamientos",
      "quebradas",
      "lluvias",
      "hidrologia",
      "goes-19",
      "drenaje pluvial",
      "anin",
      "igp",
      "censis",
      "dengue",
      "emergencias",
      "riesgo de desastres",
      "cami yaku",
      "windy",
      "noaa",
      "copernicus",
    ],
  },
  {
    id: "corrupcion_control",
    label: "Control gubernamental, integridad y obras",
    triggers: [
      "corrupcion",
      "anticorrupcion",
      "integridad",
      "control",
      "auditoria",
      "contraloria",
      "obra",
      "obras",
      "paralizada",
      "paralizadas",
      "infobras",
      "transparencia",
      "fiscalizacion",
    ],
    terms: [
      "contraloria",
      "control",
      "corrupcion",
      "integridad",
      "obras",
      "alerta de control",
      "reportes",
      "transparencia",
      "invierte.pe",
      "infobras",
      "gestion publica",
      "pcm",
      "videnza",
      "cies",
    ],
  },
  {
    id: "presupuesto_inversion",
    label: "Presupuesto, gasto público, canon e inversión",
    triggers: [
      "presupuesto",
      "presupuestal",
      "gasto",
      "gasto publico",
      "ejecucion",
      "devengado",
      "pia",
      "pim",
      "inversion",
      "inversiones",
      "invierte",
      "invierte.pe",
      "canon",
      "regalias",
      "siaf",
      "ppr",
      "edep",
      "mef",
      "consulta amigable",
      "cui",
      "financiamiento",
    ],
    terms: [
      "mef",
      "siaf",
      "consulta amigable",
      "presupuesto",
      "gasto",
      "pia",
      "pim",
      "devengado",
      "invierte.pe",
      "cui",
      "inversion",
      "canon",
      "ppr",
      "presupuesto por resultados",
      "edep",
      "pp 0068",
      "datos abiertos del mef",
      "airhsp",
      "ipe",
      "videnza",
    ],
  },
  {
    id: "educacion_brecha",
    label: "Educación básica, docentes y brecha escolar",
    triggers: [
      "colegio",
      "colegios",
      "escuela",
      "escuelas",
      "educacion",
      "educativo",
      "educativa",
      "brecha educativa",
      "docente",
      "docentes",
      "profesor",
      "profesores",
      "aprendizaje",
      "aprendizajes",
      "matricula",
      "escolar",
      "escale",
      "minedu",
      "cod_mod",
    ],
    terms: [
      "escale",
      "minedu",
      "educacion",
      "educativos",
      "censo escolar",
      "censo educativo",
      "colegios",
      "docentes",
      "cod_mod",
      "aprendizajes",
      "alimentacion escolar",
      "grade",
      "unicef",
      "becas",
      "pronabec",
      "incore",
    ],
  },
  {
    id: "elecciones_conflictos",
    label: "Elecciones, partidos, democracia y conflictividad",
    triggers: [
      "eleccion",
      "elecciones",
      "electoral",
      "electorales",
      "partido",
      "partidos",
      "democracia",
      "voto",
      "infogob",
      "jne",
      "conflicto",
      "conflictos",
      "conflictividad",
      "protesta",
      "protestas",
      "defensoria",
      "opinion publica",
      "gobernabilidad",
    ],
    terms: [
      "infogob",
      "jne",
      "elecciones",
      "electoral",
      "observatorio electoral",
      "conflictos sociales",
      "conflictividad",
      "defensoria",
      "iep",
      "opinion",
      "polity",
      "transparencia",
      "partidos",
      "gobernanza",
    ],
  },
  {
    id: "descentralizacion_territorio",
    label: "Descentralización, regiones y gobiernos locales",
    triggers: [
      "descentralizacion",
      "municipalidad",
      "municipalidades",
      "municipio",
      "municipios",
      "gobierno local",
      "gobiernos locales",
      "region",
      "regiones",
      "regional",
      "regionales",
      "territorio",
      "territorial",
      "ubigeo",
      "renamu",
      "incore",
      "cideu",
      "gobernanza",
    ],
    terms: [
      "descentralizacion",
      "municipalidades",
      "regiones",
      "regionales",
      "renamu",
      "ubigeo",
      "incore",
      "ipe",
      "cideu",
      "gobernanza territorial",
      "redatam",
      "consulta amigable",
      "canon",
      "inversion",
      "pcm",
      "ceplan",
    ],
  },
  {
    id: "empleo_macro",
    label: "Empleo, ingresos y macroeconomía",
    triggers: [
      "empleo",
      "desempleo",
      "trabajo",
      "laboral",
      "informalidad",
      "salario",
      "ingreso",
      "ingresos",
      "inflacion",
      "precios",
      "pbi",
      "macroeconomia",
      "macroeconomico",
      "economia",
      "economico",
      "bcrp",
      "oit",
      "ilostat",
      "ipe",
    ],
    terms: [
      "bcrp",
      "bcrpdata",
      "pbi",
      "inflacion",
      "macroeconomia",
      "oit",
      "ilostat",
      "empleo",
      "trabajo",
      "enaho",
      "inei",
      "ipe",
      "incore",
      "banco mundial",
      "bid",
      "cepal",
      "cepalstat",
      "cies",
    ],
  },
  {
    id: "investigacion_becas",
    label: "Investigación académica, tesis, becas y evidencia",
    triggers: [
      "tesis",
      "tesista",
      "investigacion",
      "investigaciones",
      "paper",
      "papers",
      "revista",
      "revistas",
      "ensayo",
      "ensayos",
      "beca",
      "becas",
      "posgrado",
      "maestria",
      "pronabec",
      "concytec",
      "curso",
      "cursos",
      "congreso",
      "grade",
      "cies",
      "iep",
    ],
    terms: [
      "tesis",
      "investigacion",
      "investigaciones",
      "becas",
      "pronabec",
      "cursos",
      "grade",
      "cies",
      "iep",
      "revistas",
      "memorias",
      "congresos",
      "ensayo",
      "cepal",
      "bid",
      "banco mundial",
      "enaho",
      "escale",
      "redatam",
      "ciencia",
    ],
  },
  {
    id: "servir_lope",
    label: "Servicio civil y Sistemas Administrativos (LOPE)",
    triggers: [
      "servir",
      "servicio civil",
      "enap",
      "recursos humanos",
      "rrhh",
      "lope",
      "29158",
      "sistema administrativo",
      "sistemas administrativos",
      "rectoria",
      "modernizacion",
      "gestion publica",
      "airhsp",
      "pnda",
    ],
    terms: [
      "lope",
      "29158",
      "sistemas administrativos",
      "servir",
      "enap",
      "servicio civil",
      "recursos humanos",
      "airhsp",
      "modernizacion",
      "gestion publica",
      "pcm",
      "ceplan",
      "siaf",
      "invierte.pe",
      "pnda",
      "datosabiertos",
    ],
  },
  {
    id: "normativa_ceplan",
    label: "Normativa oficial y planeamiento estratégico (CEPLAN)",
    triggers: [
      "ley",
      "leyes",
      "decreto",
      "decretos",
      "norma",
      "normas",
      "reglamento",
      "resolucion",
      "el peruano",
      "politica nacional",
      "politicas nacionales",
      "ceplan",
      "sinaplan",
      "pedn",
      "acuerdo nacional",
      "polity",
      "policy",
    ],
    terms: [
      "el peruano",
      "normas",
      "decreto",
      "ley",
      "resolucion",
      "ceplan",
      "sinaplan",
      "politica nacional",
      "politicas nacionales",
      "polity",
      "policy",
      "lope",
      "acuerdo nacional",
      "edep",
    ],
  },
  {
    id: "genero_juventud",
    label: "Género, niñez, juventud y derechos",
    triggers: [
      "genero",
      "mujer",
      "mujeres",
      "violencia",
      "igualdad",
      "juventud",
      "joven",
      "jovenes",
      "ninez",
      "infancia",
      "adolescente",
      "derechos humanos",
      "unicef",
    ],
    terms: [
      "genero",
      "mujeres",
      "violencia",
      "unicef",
      "juventud",
      "infancia",
      "cuna mas",
      "juntos",
      "endes",
      "derechos humanos",
      "becas",
      "iep",
      "grade",
      "pnud",
    ],
  },
  {
    id: "seguridad_ciudadana",
    label: "Seguridad ciudadana, criminalidad y orden interno",
    triggers: [
      "seguridad",
      "seguridad ciudadana",
      "inseguridad",
      "criminalidad",
      "crimen organizado",
      "delito",
      "delitos",
      "extorsion",
      "sicariato",
      "homicidio",
      "homicidios",
      "choferes",
      "transporte publico",
      "enapres",
      "data-crim",
      "datacrim",
      "sidpol",
      "inpe",
      "penales",
      "carceles",
      "mininter",
      "devida",
      "narcotrafico",
      "pp 0030",
      "policia",
      "pnp",
      "unodc",
    ],
    terms: [
      "seguridad",
      "seguridad ciudadana",
      "enapres",
      "data-crim",
      "datacrim",
      "sidpol",
      "inpe",
      "mininter",
      "devida",
      "pp 0030",
      "victimizacion",
      "extorsion",
      "sicariato",
      "homicidios",
      "criminalidad",
      "crimen organizado",
      "unodc",
      "insight crime",
      "igarape",
      "orden interno",
      "policia",
    ],
  },
  {
    id: "salud_sanidad_observatorio",
    label: "Sistemas de salud, medicamentos y sanidad (SUSALUD, DIGEMID, SENASA)",
    triggers: [
      "susalud",
      "renipress",
      "ipress",
      "digemid",
      "medicamento",
      "medicamentos",
      "farmacia",
      "ins",
      "ietsi",
      "essalud",
      "senasa",
      "sanipes",
      "sanidad",
      "inocuidad",
      "ops",
      "paho",
      "plisa",
      "oms",
      "who",
      "gho",
      "ihme",
      "salud publica",
    ],
    terms: [
      "susalud",
      "renipress",
      "digemid",
      "medicamentos",
      "ins",
      "essalud",
      "senasa",
      "sanipes",
      "sanidad",
      "inocuidad",
      "ops",
      "paho",
      "oms",
      "who",
      "ihme",
      "salud publica",
      "minsa",
      "reunis",
      "cdc",
      "epidemiologia",
      "dengue",
    ],
  },
  {
    id: "conflictividad_infraestructura_macro",
    label: "Conflictividad socioambiental, infraestructura y marco macroeconómico",
    triggers: [
      "oefa",
      "senace",
      "eia",
      "geocatmin",
      "ingemmet",
      "pnisc",
      "mmm",
      "marco macroeconomico",
      "proinversion",
      "app",
      "oxi",
      "ejatlas",
      "eiti",
      "zonas calientes",
      "conflictividad",
      "conflictos socioambientales",
      "mineria",
      "minero",
      "extractivas",
      "corredor minero",
      "commodities",
      "regalias",
      "consulta previa",
      "deforestacion",
      "maap",
      "ocm",
    ],
    terms: [
      "oefa",
      "senace",
      "geocatmin",
      "ingemmet",
      "pnisc",
      "mmm",
      "proinversion",
      "ejatlas",
      "eiti",
      "conflictividad",
      "conflictos",
      "infraestructura",
      "marco macroeconomico",
      "zonas calientes",
      "mineria",
      "canon",
      "regalias",
      "defensoria",
      "global forest watch",
      "acled",
      "maap",
      "cooperaccion",
    ],
  },
  {
    id: "integridad_contrataciones",
    label: "Integridad pública, justicia y contrataciones del Estado",
    triggers: [
      "conosce",
      "oece",
      "osce",
      "seace",
      "rnssc",
      "icp",
      "uif",
      "cpi",
      "v-dem",
      "vdem",
      "contrataciones",
      "contratacion publica",
      "compras publicas",
      "licitacion",
      "licitaciones",
      "proveedores",
      "ley 32069",
      "modelo de integridad",
      "integridad publica",
      "anticorrupcion",
      "corrupcion",
      "lavado de activos",
      "proetica",
      "poder judicial",
      "fiscalia",
      "sanciones",
      "inhabilitacion",
      "ocds",
    ],
    terms: [
      "conosce",
      "oece",
      "seace",
      "rnssc",
      "icp",
      "uif",
      "cpi",
      "v-dem",
      "integridad",
      "contrataciones",
      "compras publicas",
      "proveedores",
      "ley 32069",
      "corrupcion",
      "anticorrupcion",
      "justicia",
      "poder judicial",
      "contraloria",
      "servir",
      "proetica",
      "transparencia",
      "ocds",
      "wgi",
    ],
  },
  {
    id: "infraestructura_conectividad",
    label: "Infraestructura pública, transporte, obras paralizadas y conectividad",
    triggers: [
      "infobras",
      "obras paralizadas",
      "obra paralizada",
      "ssi",
      "ositran",
      "punku",
      "osiptel",
      "onsv",
      "seguridad vial",
      "apn",
      "puerto",
      "puertos",
      "chancay",
      "callao",
      "lpi",
      "logistica",
      "conectividad",
      "banda ancha",
      "telecomunicaciones",
      "brecha digital",
      "carreteras",
      "concesiones",
      "transporte",
      "aeropuertos",
      "mtc",
      "atu",
      "cui",
      "invierte.pe",
    ],
    terms: [
      "infobras",
      "obras paralizadas",
      "ssi",
      "invierte.pe",
      "cui",
      "ositran",
      "punku",
      "osiptel",
      "onsv",
      "seguridad vial",
      "apn",
      "puertos",
      "lpi",
      "logistica",
      "infraestructura",
      "transporte",
      "conectividad",
      "banda ancha",
      "telecomunicaciones",
      "concesiones",
      "mtc",
      "atu",
      "anin",
      "itu",
    ],
  },
  {
    id: "educacion_aprendizajes",
    label: "Educación básica, universitaria, aprendizajes y acreditación",
    triggers: [
      "educacion",
      "umc",
      "sicrece",
      "enla",
      "ece",
      "pisa",
      "erce",
      "sunedu",
      "tuni",
      "siagie",
      "sineace",
      "identicole",
      "pronied",
      "pp 0090",
      "pen 2036",
      "unesco uis",
      "edstats",
      "aprendizajes",
      "licenciamiento",
      "universidades",
      "acreditacion",
    ],
    terms: [
      "educacion",
      "minedu",
      "umc",
      "sicrece",
      "enla",
      "ece",
      "pisa",
      "sunedu",
      "tuni",
      "siagie",
      "sineace",
      "escale",
      "identicole",
      "pronied",
      "pp 0090",
      "aprendizajes",
      "universidades",
      "colegios",
      "docentes",
      "grade",
    ],
  },
  {
    id: "capital_humano_idi",
    label: "Capital humano, habilidades, DIT e I+D",
    triggers: [
      "capital humano",
      "concytec",
      "renacyt",
      "cti vitae",
      "prociencia",
      "perucris",
      "alicia",
      "hci",
      "gii",
      "innovacion",
      "patentes",
      "indecopi",
      "mi carrera",
      "infomidis",
      "redinforma",
      "dit",
      "desarrollo infantil",
      "habilidades",
      "ciencia",
      "investigacion y desarrollo",
      "i+d",
    ],
    terms: [
      "capital humano",
      "concytec",
      "renacyt",
      "cti vitae",
      "prociencia",
      "perucris",
      "alicia",
      "hci",
      "gii",
      "idh",
      "innovacion",
      "ciencia",
      "tecnologia",
      "habilidades",
      "dit",
      "infomidis",
      "mi carrera",
      "patentes",
      "indecopi",
      "pncti",
    ],
  },
  {
    id: "sistema_electoral",
    label: "Sistema electoral, partidos políticos y financiamiento",
    triggers: [
      "onpe",
      "rop",
      "jne",
      "reniec",
      "infogob",
      "claridad",
      "financiamiento partidario",
      "partidos politicos",
      "padron electoral",
      "actas electorales",
      "comicios",
      "elecciones",
      "candidatos",
      "idea",
      "voto electronico",
      "movimientos regionales",
    ],
    terms: [
      "onpe",
      "rop",
      "jne",
      "reniec",
      "infogob",
      "electoral",
      "elecciones",
      "partidos",
      "financiamiento partidario",
      "claridad",
      "idea",
      "voto",
      "comicios",
      "candidatos",
      "padron",
      "participacion",
    ],
  },
  {
    id: "calidad_democratica",
    label: "Calidad democrática, libertad de prensa y derechos ciudadanos",
    triggers: [
      "democracia",
      "calidad democratica",
      "estado de derecho",
      "libertad de prensa",
      "ipys",
      "lapop",
      "barometro",
      "latinobarometro",
      "freedom house",
      "eiu",
      "derechos humanos",
      "pluralismo",
      "opinion publica",
      "cultura politica",
      "participacion ciudadana",
      "confianza institucional",
      "v-dem",
    ],
    terms: [
      "democracia",
      "estado de derecho",
      "libertad de prensa",
      "ipys",
      "lapop",
      "latinobarometro",
      "v-dem",
      "derechos humanos",
      "opinion publica",
      "cultura politica",
      "participacion",
      "confianza institucional",
      "iep",
      "gobernabilidad",
      "institucionalidad",
    ],
  },
  {
    id: "trabajo_prevision",
    label: "Trabajo, informalidad laboral, inspección y previsión social",
    triggers: [
      "trabajo",
      "sunafil",
      "osel",
      "mtpe",
      "informalidad",
      "informalidad laboral",
      "empleo formal",
      "afp",
      "onp",
      "pensiones",
      "prevision social",
      "jubilacion",
      "sst",
      "seguridad y salud en el trabajo",
      "salario minimo",
      "remuneracion",
      "sindicatos",
      "inspeccion laboral",
      "ilostat",
      "oit",
    ],
    terms: [
      "trabajo",
      "empleo",
      "mtpe",
      "sunafil",
      "osel",
      "informalidad",
      "salarios",
      "remuneraciones",
      "afp",
      "onp",
      "pensiones",
      "prevision",
      "sst",
      "oit",
      "ilostat",
      "enaho",
      "sbs",
    ],
  },
  {
    id: "agro_seguridad_alimentaria",
    label: "Agro, pesca, precios de alimentos y seguridad alimentaria",
    triggers: [
      "agro",
      "agricultura",
      "midagri",
      "siea",
      "sisap",
      "cenagro",
      "imarpe",
      "faostat",
      "fao",
      "wfp",
      "pma",
      "seguridad alimentaria",
      "alimentos",
      "canasta basica",
      "precios mayoristas",
      "riego",
      "cosechas",
      "pesca",
      "acuicultura",
      "produce",
      "agraria",
    ],
    terms: [
      "agro",
      "agricultura",
      "midagri",
      "siea",
      "sisap",
      "cenagro",
      "imarpe",
      "pesca",
      "acuicultura",
      "produce",
      "fao",
      "faostat",
      "wfp",
      "seguridad alimentaria",
      "alimentos",
      "canasta",
      "riego",
      "cosechas",
      "senasa",
      "sanipes",
    ],
  },
];

// Backward-compatible flat synonym dictionary derived from clusters & acronyms
const SYNONYM_MAP: Record<string, string[]> = {
  lope: ["lope", "29158", "sistema administrativo", "sistemas administrativos", "rectoria", "servir"],
  "sistemas administrativos": ["sistema", "lope", "29158", "presupuesto", "abastecimiento", "invierte", "servir"],
  ceplan: ["ceplan", "sinaplan", "politica nacional", "politicas nacionales", "pedn", "acuerdo nacional"],
  fen: ["fen", "el nino", "enfen", "senamhi", "sigrid", "prevaed", "pp 0068", "goes", "indeci", "huaicos", "lluvias"],
  mef: ["mef", "economia y finanzas", "consulta amigable", "siaf", "invierte.pe", "airhsp", "ppr", "edep"],
  siaf: ["siaf", "consulta amigable", "mef", "devengado", "pia", "pim", "gasto publico"],
  "pp 0068": ["pp 0068", "prevaed", "fen", "sigrid", "indeci", "cenepred", "lluvias", "desastres"],
  enaho: ["enaho", "inei", "microdatos", "pobreza", "hogares", "empleo"],
  endes: ["endes", "inei", "microdatos", "salud familiar", "anemia", "desnutricion", "genero"],
  escale: ["escale", "minedu", "censo escolar", "censo educativo", "cod_mod", "colegios", "docentes"],
  pnda: ["pnda", "datosabiertos", "datos abiertos", "pcm", "datasets"],
  cdc: ["cdc", "epidemiologia", "dengue", "vigilancia", "dge", "epidemia", "brotes"],
  reunis: ["reunis", "minsa", "salud", "padron nominal", "anemia", "desnutricion"],
  sigrid: ["sigrid", "cenepred", "desastres", "huaicos", "lluvias", "riesgo", "indeci"],
  indeci: ["indeci", "coen", "sinpad", "emergencias", "desastres", "sigrid", "fen"],
  bcrp: ["bcrp", "bcrpdata", "banco central", "pbi", "inflacion", "macroeconomia"],
  infogob: ["infogob", "jne", "elecciones", "electoral", "partidos", "municipalidades", "regiones"],
  jne: ["jne", "infogob", "elecciones", "electoral", "partidos"],
  redatam: ["redatam", "censo 2017", "censos nacionales", "centro poblado", "ubigeo"],
  edep: ["edep", "evaluacion de diseno", "ppr", "mef", "evaluacion"],
  ppr: ["ppr", "presupuesto por resultados", "pp 0068", "edep", "mef"],
  servir: ["servir", "enap", "servicio civil", "recursos humanos", "lope", "gestion publica"],
  ipe: ["ipe", "incore", "economia", "inversion", "canon", "regiones"],
  incore: ["incore", "ipe", "competitividad regional", "regiones", "descentralizacion"],
  grade: ["grade", "investigacion", "educacion", "pobreza", "tesis", "evaluacion"],
  cies: ["cies", "investigacion", "tesis", "canon", "descentralizacion", "conflictos"],
  iep: ["iep", "opinion", "elecciones", "partidos", "conflictos", "investigacion"],
  ubigeo: ["ubigeo", "distrital", "cui", "cod_mod", "redatam", "renamu"],
};

for (const cluster of SEMANTIC_CLUSTERS) {
  for (const trig of cluster.triggers) {
    const existing = SYNONYM_MAP[trig] || [];
    SYNONYM_MAP[trig] = Array.from(new Set([...existing, ...cluster.terms]));
  }
}

const STOPWORDS = new Set([
  "de",
  "del",
  "la",
  "las",
  "el",
  "los",
  "y",
  "e",
  "o",
  "u",
  "en",
  "a",
  "al",
  "con",
  "por",
  "para",
  "sobre",
  "sin",
  "un",
  "una",
  "unos",
  "unas",
  "que",
  "se",
  "su",
  "sus",
  "es",
]);

export function normalizeText(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function tokenizeNormalized(normText: string): string[] {
  return normText
    .split(/[^a-z0-9._-]+/i)
    .map((t) => t.replace(/^[._-]+|[._-]+$/g, ""))
    .filter((t) => t.length >= 2);
}

/**
 * Light Spanish plural & derivational suffix normalization for search matching.
 */
export function stemSpanish(rawToken: string): string {
  let w = normalizeText(rawToken);
  if (w.length < 4) return w;

  if (w.endsWith("ces") && w.length >= 5) {
    w = w.slice(0, -3) + "z";
  } else if (w.endsWith("iones") && w.length >= 7) {
    w = w.slice(0, -5) + "ion";
  } else if (w.endsWith("ades") && w.length >= 6) {
    w = w.slice(0, -4) + "ad";
  } else if (w.length >= 5 && /[lrndjys]es$/.test(w)) {
    w = w.slice(0, -2);
  } else if (w.length >= 4 && /[aeiou]s$/.test(w)) {
    w = w.slice(0, -1);
  }

  if (w.length >= 7 && /(ivos|iva|ivo)$/.test(w)) {
    w = w.replace(/(ivos|iva|ivo)$/, "iv");
  } else if (w.length >= 7 && /(icos|ica|ico)$/.test(w)) {
    w = w.replace(/(icos|ica|ico)$/, "ic");
  } else if (w.length >= 7 && /(arios|aria|ario)$/.test(w)) {
    w = w.replace(/(arios|aria|ario)$/, "ari");
  } else if (w.length >= 7 && /(ados|ada|ado)$/.test(w)) {
    w = w.replace(/(ados|ada|ado)$/, "ad");
  }

  return w;
}

/**
 * Damerau-Levenshtein edit distance (treats adjacent transpositions as cost 1).
 */
export function damerauLevenshtein(a: string, b: string, maxDist = 2): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;

  for (let i = 1; i <= la; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[la][lb];
}

// Build canonical policy & acronym vocabulary for fast typo resolution
const ACRONYM_VOCAB: Set<string> = (() => {
  const set = new Set<string>();
  for (const ac of PERU_ACRONYMS) {
    for (const tok of tokenizeNormalized(normalizeText(ac.sigla))) {
      if (tok.length >= 4) set.add(tok);
    }
  }
  return set;
})();

const CANONICAL_VOCAB: string[] = (() => {
  const vocab = new Set<string>(ACRONYM_VOCAB);
  for (const ac of PERU_ACRONYMS) {
    for (const kw of ac.keywords) {
      for (const tok of tokenizeNormalized(normalizeText(kw))) {
        if (tok.length >= 5) vocab.add(tok);
      }
    }
  }
  for (const cluster of SEMANTIC_CLUSTERS) {
    for (const phrase of [...cluster.triggers, ...cluster.terms]) {
      for (const tok of tokenizeNormalized(normalizeText(phrase))) {
        if (tok.length >= 5) vocab.add(tok);
      }
    }
  }
  return Array.from(vocab);
})();

const CANONICAL_STEMS = new Map<string, string>();
for (const w of CANONICAL_VOCAB) {
  CANONICAL_STEMS.set(stemSpanish(w), w);
}

interface FuzzyCorrection {
  from: string;
  to: string;
}

function resolveFuzzyToken(token: string): FuzzyCorrection | null {
  if (token.length < 5) return null;
  const stem = stemSpanish(token);
  if (CANONICAL_VOCAB.includes(token) || CANONICAL_STEMS.has(stem)) {
    return null;
  }
  const maxDist = token.length >= 7 ? 2 : 1;
  let bestWord: string | null = null;
  let bestScore = Infinity;

  for (const cand of CANONICAL_VOCAB) {
    const dist = damerauLevenshtein(token, cand, maxDist);
    if (dist <= maxDist) {
      if (dist === 2 && cand[0] !== token[0] && cand[cand.length - 1] !== token[token.length - 1]) {
        continue;
      }
      // Prefer lower edit distance, then prefix match, then official acronyms, then shorter words
      const score =
        dist * 100 -
        (cand.startsWith(token) ? 20 : 0) -
        (ACRONYM_VOCAB.has(cand) ? 10 : 0) +
        cand.length * 0.1;
      if (score < bestScore) {
        bestScore = score;
        bestWord = cand;
      }
    }
  }

  return bestWord ? { from: token, to: bestWord } : null;
}

export function expandQueryTerms(rawQuery: string): string[] {
  const norm = normalizeText(rawQuery);
  if (!norm) return [];
  const terms = new Set<string>([norm]);
  const tokens = tokenizeNormalized(norm);
  for (const token of tokens) {
    terms.add(token);
    terms.add(stemSpanish(token));
    const fuzzy = resolveFuzzyToken(token);
    if (fuzzy) {
      terms.add(fuzzy.to);
      terms.add(stemSpanish(fuzzy.to));
    }
  }
  for (const [key, syns] of Object.entries(SYNONYM_MAP)) {
    if (
      norm.includes(key) ||
      syns.some((s) => norm === s) ||
      Array.from(terms).some((t) => t === key || stemSpanish(t) === stemSpanish(key))
    ) {
      terms.add(key);
      syns.forEach((s) => terms.add(s));
    }
  }
  return Array.from(terms);
}

interface ActiveCluster {
  cluster: SemanticCluster;
  triggeredBy: string;
}

interface QueryContext {
  qNorm: string;
  meaningfulTokens: string[];
  meaningfulStems: string[];
  fuzzyCorrections: FuzzyCorrection[];
  activeClusters: ActiveCluster[];
}

function buildQueryContext(rawQuery: string): QueryContext {
  const qNorm = normalizeText(rawQuery);
  const allTokens = tokenizeNormalized(qNorm);
  const filtered = allTokens.filter((t) => !STOPWORDS.has(t));
  const meaningfulTokens = filtered.length > 0 ? filtered : allTokens;
  const meaningfulStems = meaningfulTokens.map(stemSpanish);

  const fuzzyCorrections: FuzzyCorrection[] = [];
  const effectiveTerms = new Set<string>([qNorm, ...meaningfulTokens, ...meaningfulStems]);

  for (const tok of meaningfulTokens) {
    const corr = resolveFuzzyToken(tok);
    if (corr) {
      fuzzyCorrections.push(corr);
      effectiveTerms.add(corr.to);
      effectiveTerms.add(stemSpanish(corr.to));
    }
  }

  const activeClusters: ActiveCluster[] = [];
  for (const cluster of SEMANTIC_CLUSTERS) {
    let matchedTrigger: string | null = null;
    for (const trig of cluster.triggers) {
      const trigTokens = tokenizeNormalized(trig);
      if (trigTokens.length > 1) {
        if (qNorm.includes(trig)) {
          matchedTrigger = trig;
          break;
        }
      } else {
        const trigStem = stemSpanish(trig);
        if (effectiveTerms.has(trig) || effectiveTerms.has(trigStem)) {
          const fuzzyHit = fuzzyCorrections.find((fc) => fc.to === trig || stemSpanish(fc.to) === trigStem);
          matchedTrigger = fuzzyHit ? fuzzyHit.to.toUpperCase() : trig;
          break;
        }
      }
    }
    if (matchedTrigger) {
      activeClusters.push({ cluster, triggeredBy: matchedTrigger });
    }
  }

  return {
    qNorm,
    meaningfulTokens,
    meaningfulStems,
    fuzzyCorrections,
    activeClusters,
  };
}

interface MatchEvaluation {
  score: number;
  matchType: "directo" | "asociado";
  matchReason?: string;
}

function containsTerm(normText: string, tokenSet: Set<string>, stemSet: Set<string>, term: string): boolean {
  if (term.includes(" ") || term.includes(".")) {
    return normText.includes(term);
  }
  if (tokenSet.has(term) || stemSet.has(stemSpanish(term))) {
    return true;
  }
  return term.length >= 4 && normText.includes(term);
}

function evaluateCandidate(
  primaryRaw: string,
  secondaryRaw: string,
  ctx: QueryContext
): MatchEvaluation | null {
  const pNorm = normalizeText(primaryRaw);
  const sNorm = normalizeText(secondaryRaw);
  const fullNorm = `${pNorm} ${sNorm}`.trim();
  if (!fullNorm) return null;

  const pTokens = tokenizeNormalized(pNorm);
  const sTokens = tokenizeNormalized(sNorm);
  const pTokenSet = new Set(pTokens);
  const sTokenSet = new Set(sTokens);
  const pStemSet = new Set(pTokens.map(stemSpanish));
  const sStemSet = new Set(sTokens.map(stemSpanish));
  const allTokenSet = new Set([...pTokens, ...sTokens]);
  const allStemSet = new Set([...pStemSet, ...sStemSet]);

  let directScore = 0;
  let directHitsCount = 0;
  let usedFuzzy: FuzzyCorrection | null = null;

  // Whole-query substring match
  if (ctx.qNorm.length >= 3) {
    if (pNorm.includes(ctx.qNorm)) {
      directScore += 22;
    } else if (sNorm.includes(ctx.qNorm)) {
      directScore += 14;
    }
  }

  // Per-token direct, stem, and fuzzy match
  for (let i = 0; i < ctx.meaningfulTokens.length; i++) {
    const tok = ctx.meaningfulTokens[i];
    const stem = ctx.meaningfulStems[i];
    const fuzzy = ctx.fuzzyCorrections.find((fc) => fc.from === tok);

    if (pTokenSet.has(tok) || pStemSet.has(stem)) {
      directScore += 12;
      directHitsCount++;
    } else if (sTokenSet.has(tok) || sStemSet.has(stem)) {
      directScore += 7;
      directHitsCount++;
    } else if (fuzzy) {
      const target = fuzzy.to;
      const targetStem = stemSpanish(target);
      if (pTokenSet.has(target) || pStemSet.has(targetStem) || pNorm.includes(target)) {
        directScore += 10;
        directHitsCount++;
        usedFuzzy = fuzzy;
      } else if (sTokenSet.has(target) || sStemSet.has(targetStem) || sNorm.includes(target)) {
        directScore += 6;
        directHitsCount++;
        usedFuzzy = fuzzy;
      }
    } else if (tok.length >= 4 && pNorm.includes(tok)) {
      directScore += 11;
      directHitsCount++;
    } else if (tok.length >= 4 && sNorm.includes(tok)) {
      directScore += 6;
      directHitsCount++;
    } else if (tok.length >= 5) {
      // Fallback fuzzy match against item tokens (max distance 1)
      let matchedItemTok: string | null = null;
      for (const cand of allTokenSet) {
        if (cand.length >= 5 && damerauLevenshtein(tok, cand, 1) <= 1) {
          matchedItemTok = cand;
          break;
        }
      }
      if (matchedItemTok) {
        directScore += pTokenSet.has(matchedItemTok) ? 8 : 5;
        directHitsCount++;
        usedFuzzy = { from: tok, to: matchedItemTok };
      }
    }
  }

  if (ctx.meaningfulTokens.length > 1 && directHitsCount === ctx.meaningfulTokens.length) {
    directScore += 10;
  }

  if (directScore > 0) {
    return {
      score: directScore + 20, // Ensure direct hits consistently outrank associated hits
      matchType: "directo",
      matchReason: usedFuzzy
        ? `Aproximación tipográfica «${usedFuzzy.from}» → ${usedFuzzy.to.toUpperCase()}`
        : undefined,
    };
  }

  // Semantic / thematic association scoring
  let bestAssocScore = 0;
  let bestAssocReason: string | undefined;

  for (const { cluster, triggeredBy } of ctx.activeClusters) {
    let clusterScore = 0;
    let matchedTerms = 0;

    for (const term of cluster.terms) {
      if (containsTerm(pNorm, pTokenSet, pStemSet, term)) {
        clusterScore += 6;
        matchedTerms++;
      } else if (containsTerm(sNorm, sTokenSet, sStemSet, term)) {
        clusterScore += 3;
        matchedTerms++;
      } else if (containsTerm(fullNorm, allTokenSet, allStemSet, term)) {
        clusterScore += 3;
        matchedTerms++;
      }
    }

    if (matchedTerms > 0) {
      const totalClusterScore = clusterScore + Math.min(matchedTerms, 4) * 2;
      if (totalClusterScore > bestAssocScore) {
        bestAssocScore = totalClusterScore;
        bestAssocReason = `Asociado a «${triggeredBy}» → ${cluster.label}`;
      }
    }
  }

  if (bestAssocScore > 0) {
    return {
      score: bestAssocScore,
      matchType: "asociado",
      matchReason: bestAssocReason,
    };
  }

  return null;
}

export function searchApocunaGlobal(bundle: ApocunaBundle, rawQuery: string, limit = 24): SearchHit[] {
  const ctx = buildQueryContext(rawQuery);
  if (!ctx.qNorm) return [];

  const hits: SearchHit[] = [];
  const pushHit = (
    base: Omit<SearchHit, "score" | "matchType" | "matchReason">,
    primaryRaw: string,
    secondaryRaw: string,
    boost = 0
  ) => {
    const evalRes = evaluateCandidate(primaryRaw, secondaryRaw, ctx);
    if (!evalRes) return;
    hits.push({
      ...base,
      score: evalRes.score + boost,
      matchType: evalRes.matchType,
      matchReason: evalRes.matchReason,
    });
  };

  // 1. Siglas / Glosario directo
  for (const ac of PERU_ACRONYMS) {
    pushHit(
      {
        id: `acr_${ac.sigla}`,
        module: "Glosario y Siglas",
        badge: ac.sigla,
        title: `${ac.sigla} — ${ac.nombre}`,
        subtitle: ac.definicion,
        to: ac.ruta,
      },
      `${ac.sigla} ${ac.nombre}`,
      `${ac.definicion} ${ac.keywords.join(" ")}`,
      5
    );
  }

  // 2. Sistemas LOPE & Guías (Escuela)
  for (const sub of bundle.catalog.estudiantes || []) {
    const items = sub.apuntes || sub.tarjetas || [];
    for (const item of items) {
      const isLope = sub.id === "est_sub_5";
      pushHit(
        {
          id: `est_${item.id}`,
          module: isLope ? "Sistemas LOPE" : "Escuela y Becas",
          badge: isLope ? "LOPE" : "GUÍA",
          title: item.sistema || item.titulo || item.nombre || "Recurso formativo",
          subtitle: item.resumen || item.descripcion || item.descripcion_corta || item.normativa || sub.subseccion,
          to: isLope ? `/sistema/${item.id}` : "/escuela?tab=cursos",
          externalUrl: item.url,
        },
        `${item.sistema || ""} ${item.titulo || ""} ${item.nombre || ""} ${sub.subseccion}`,
        `${item.resumen || item.descripcion || item.descripcion_corta || ""} ${item.normativa || ""} ${item.fuente || ""}`,
        isLope ? 3 : 1
      );
    }
  }

  // 3. Cursos y Becas
  for (const c of bundle.catalog.cursos || []) {
    const descCorta = (c as { descripcion_corta?: string }).descripcion_corta || "";
    pushHit(
      {
        id: `cur_${c.id}`,
        module: "Escuela y Becas",
        badge: "CURSO",
        title: c.nombre,
        subtitle: `${c.proveedor} · ${c.modalidad} · ${c.costo}`,
        to: "/escuela?tab=cursos",
        externalUrl: c.url,
      },
      `${c.nombre} ${c.proveedor}`,
      `${descCorta} ${c.tema || ""} ${c.modalidad} ${c.certificacion || ""}`
    );
  }

  for (const b of bundle.catalog.becas || []) {
    pushHit(
      {
        id: `bec_${b.id}`,
        module: "Escuela y Becas",
        badge: "BECA",
        title: b.nombre,
        subtitle: `${b.institucion} · ${b.tipo}`,
        to: "/escuela?tab=becas",
        externalUrl: b.url,
      },
      `${b.nombre} ${b.institucion}`,
      `${b.tipo} becas pronabec posgrado estudio`,
      2
    );
  }

  // 4. Fuentes de Datos y Microdatos
  for (const f of bundle.catalog.fuentes || []) {
    pushHit(
      {
        id: `fnt_${f.id}`,
        module: "Políticas y Datos",
        badge: f.tipo.toUpperCase(),
        title: f.nombre,
        subtitle: `${f.institucion} · ${f.bloque}`,
        to: f.ficha_id ? `/ficha/${f.ficha_id}` : "/datos?tab=datos",
        externalUrl: f.url,
      },
      `${f.nombre} ${f.institucion} ${f.bloque}`,
      `${f.descripcion_corta} ${f.tipo}`,
      2
    );
  }

  // 5. Fichas Técnicas
  const fichasTecnicas = bundle.catalog.fichas_tecnicas || [];
  for (const ft of fichasTecnicas) {
    const modulosPrincipales = (ft.contenido_variables?.modulos_principales || []).join(" ");
    const varsDesc = ft.contenido_variables?.descripcion || "";
    pushHit(
      {
        id: `ft_${ft.id}`,
        module: "Fichas Técnicas",
        badge: "FICHA TÉCNICA",
        title: ft.nombre,
        subtitle: `${ft.institucion} · Llaves: ${ft.alcance_cobertura?.llaves_cruce || "Ver ficha"}`,
        to: `/ficha/${ft.id}`,
        externalUrl: ft.url_oficial,
      },
      `${ft.nombre} ${ft.institucion} ${(ft.aliases || []).join(" ")} ${ft.categoria || ""}`,
      `${ft.resumen_ejecutivo || ""} ${varsDesc} ${modulosPrincipales} ${ft.alcance_cobertura?.llaves_cruce || ""} ${(ft.usos_aplicaciones || []).join(" ")}`,
      3
    );
  }

  // 6. Normas de El Peruano
  for (const n of bundle.live_feeds.normas_oficiales || []) {
    pushHit(
      {
        id: `nrm_${n.id}`,
        module: "Rastrea la Norma",
        badge: (n.eje || "NORMA").toUpperCase(),
        title: `${n.tipo || "Norma"} ${n.numero_raw || n.numero || ""}`.trim(),
        subtitle: `${n.entidad || ""} · ${(n.sumilla || "").slice(0, 110)}`,
        to: `/norma/${n.id}`,
        externalUrl: n.url_oficial,
      },
      `${n.tipo || ""} ${n.numero_raw || n.numero || ""} ${n.entidad || ""} ${n.subtema || ""}`,
      `${n.sumilla || ""} ${n.que_dispone || ""} ${n.eje || ""}`,
      1
    );
  }

  // 7. Evaluaciones y Políticas Nacionales CEPLAN
  for (const ev of bundle.catalog.evaluaciones || []) {
    pushHit(
      {
        id: `ev_${ev.id}`,
        module: "CEPLAN y Evaluaciones",
        badge: ev.tipo_evaluacion || "EVALUACIÓN",
        title: ev.titulo,
        subtitle: `${ev.programa_o_ambito || ""} · ${ev.entidad_evaluadora || ""}`,
        to: "/datos?tab=ceplan",
        externalUrl: ev.url,
      },
      `${ev.titulo} ${ev.programa_o_ambito || ""} ${ev.entidad_evaluadora || ""}`,
      `${ev.politica_publica || ""} ${ev.hallazgo_clave || ""} ${ev.tipo_evaluacion || ""}`
    );
  }

  for (const pol of bundle.catalog.politicas_nacionales || []) {
    pushHit(
      {
        id: `pol_${pol.id}`,
        module: "CEPLAN y Políticas",
        badge: "POLÍTICA NACIONAL",
        title: pol.nombre,
        subtitle: `${pol.entidad_rectora || "CEPLAN"} · ${pol.norma_aprobacion || pol.tipo || ""}`,
        to: "/datos?tab=ceplan",
        externalUrl: pol.url_oficial,
      },
      `${pol.nombre} ${pol.alias || ""} ${pol.entidad_rectora || ""}`,
      `${pol.tipo || ""} ${pol.norma_aprobacion || ""} ceplan sinaplan politica nacional`,
      1
    );
  }

  // 8. Herramientas FEN & Tarjetas de Impacto
  for (const tool of bundle.catalog.fen_catalogo?.master_tools || []) {
    const ficha = resolveFichaForItem(fichasTecnicas, tool.id, tool.url);
    pushHit(
      {
        id: `fen_${tool.id}`,
        module: "Observatorios",
        badge: `FEN · ${tool.categoria.toUpperCase()}`,
        title: tool.nombre,
        subtitle: `${tool.institucion} · ${tool.utilidad.slice(0, 100)}`,
        to: ficha ? `/ficha/${ficha.id}` : "/fen?tab=catalogo",
        externalUrl: tool.url,
      },
      `${tool.nombre} ${tool.institucion} ${tool.categoria}`,
      `${tool.utilidad}`,
      1
    );
  }

  for (const card of bundle.catalog.fen_catalogo?.impact_cards || []) {
    const ficha = resolveFichaForItem(fichasTecnicas, card.id, card.url);
    pushHit(
      {
        id: `fen_card_${card.id}`,
        module: "Observatorios",
        badge: `FEN · ${card.eje.toUpperCase()}`,
        title: card.titulo,
        subtitle: `${card.institucion} · ${card.descripcion.slice(0, 100)}`,
        to: ficha ? `/ficha/${ficha.id}` : "/fen?tab=catalogo",
        externalUrl: card.url,
      },
      `${card.titulo} ${card.institucion} ${card.eje}`,
      `${card.descripcion} ${(card.indicadores || []).join(" ")}`
    );
  }

  // 8B. Observatorios Temáticos (Seguridad, Salud, Conflictividad y futuros) + Top 5 Papers
  for (const obs of bundle.catalog.observatorios || []) {
    const obsPath = obs.slug === "fen" ? "/fen" : `/observatorio/${obs.slug}`;
    pushHit(
      {
        id: `obs_hub_${obs.slug}`,
        module: "Observatorios",
        badge: obs.nombre_corto.toUpperCase(),
        title: obs.nombre,
        subtitle: obs.subtitulo,
        to: obsPath,
      },
      `${obs.nombre} ${obs.nombre_corto} ${obs.pilar_analitico?.titulo || ""}`,
      `${obs.subtitulo} ${obs.enfoque_experto || ""} ${obs.pilar_analitico?.resumen || ""} ${(obs.referencias_apocuna?.radar_keywords || []).join(" ")}`,
      4
    );

    for (const visor of obs.visores_principales || []) {
      pushHit(
        {
          id: `obs_vis_${obs.slug}_${visor.id}`,
          module: "Observatorios",
          badge: `${obs.nombre_corto.toUpperCase()} · VISOR`,
          title: visor.titulo,
          subtitle: `${visor.entidad} · ${visor.descripcion.slice(0, 105)}`,
          to: `${obsPath}?tab=visores`,
          externalUrl: visor.url,
        },
        `${visor.titulo} ${visor.entidad} ${obs.nombre_corto}`,
        `${visor.descripcion} ${(visor.metricas || []).join(" ")} ${visor.guia_leyenda?.que_es || ""}`,
        2
      );
    }

    for (const proj of obs.proyectos_comunidad || []) {
      const autor = proj.autor_colectivo || proj.organizacion || proj.entidad || "Comunidad Perú";
      pushHit(
        {
          id: `obs_com_${obs.slug}_${proj.id}`,
          module: "Observatorios",
          badge: "COMUNIDAD PERÚ",
          title: proj.titulo,
          subtitle: `${autor} · ${proj.descripcion.slice(0, 105)}`,
          to: `${obsPath}?tab=visores`,
          externalUrl: proj.url,
        },
        `${proj.titulo} ${autor} ${obs.nombre_corto} comunidad peru`,
        `${proj.descripcion} ${(proj.metricas || []).join(" ")} ${proj.guia_leyenda?.que_es || ""}`,
        2
      );
    }

    for (const tool of obs.caja_herramientas || []) {
      pushHit(
        {
          id: `obs_tool_${obs.slug}_${tool.id}`,
          module: "Observatorios",
          badge: tool.categoria.toUpperCase(),
          title: tool.nombre,
          subtitle: `${tool.institucion} · ${tool.utilidad.slice(0, 100)}`,
          to: `${obsPath}?tab=catalogo`,
          externalUrl: tool.url,
        },
        `${tool.nombre} ${tool.institucion} ${tool.categoria} ${obs.nombre_corto}`,
        `${tool.utilidad} ${tool.guia_leyenda?.que_es || ""} ${tool.guia_leyenda?.llaves_cruce || ""}`,
        1
      );
    }

    for (const doc of obs.documentos_gestion || []) {
      pushHit(
        {
          id: `obs_doc_${obs.slug}_${doc.id}`,
          module: "Observatorios",
          badge: (doc.tipo || "GESTIÓN").toUpperCase(),
          title: doc.titulo,
          subtitle: `${doc.institucion}${doc.anio ? ` (${doc.anio})` : ""} · ${(doc.descripcion || doc.resumen || "").slice(0, 95)}`,
          to: `${obsPath}?tab=catalogo`,
          externalUrl: doc.url,
        },
        `${doc.titulo} ${doc.institucion} ${doc.norma_o_codigo || ""} ${obs.nombre_corto}`,
        `${doc.descripcion || doc.resumen || ""} ${doc.tipo || ""}`,
        1
      );
    }
  }

  const topPapersByObs = bundle.live_feeds.observatorios_top_papers?.observatorios || {};
  for (const [obsSlug, entry] of Object.entries(topPapersByObs)) {
    const targetPath = obsSlug === "fen" ? "/fen?tab=radar" : `/observatorio/${obsSlug}?tab=radar`;
    const bucket = resolveTopPapersBucket(entry);
    const taggedPapers: Array<{ paper: ObservatorioTopPaper; scope: "peru" | "global" }> = [
      ...bucket.peru.map((paper) => ({ paper, scope: "peru" as const })),
      ...bucket.global.map((paper) => ({ paper, scope: "global" as const })),
    ];
    for (const { paper, scope } of taggedPapers) {
      const scopeLabel = scope === "peru" ? "PERÚ" : "GLOBAL";
      pushHit(
        {
          id: `obs_paper_${obsSlug}_${scope}_${paper.id}`,
          module: "Observatorios",
          badge: `TOP PAPER ${scopeLabel} · ${obsSlug.toUpperCase()}`,
          title: paper.titulo,
          subtitle: `${paper.revista || "Revista científica"} (${paper.anio || ""})${typeof paper.cited_by_count === "number" ? ` · ${paper.cited_by_count} citas` : ""}`,
          to: targetPath,
          externalUrl: paper.url,
        },
        `${paper.titulo} ${paper.revista || ""} ${paper.tema_disciplina || ""} ${obsSlug} ${scope === "peru" ? "peru" : "global"}`,
        `${paper.resumen || ""} ${paper.autores || ""}`,
        1
      );
    }
  }

  // 9. Notas, Revistas, Papers, Memorias y Congresos
  for (const nota of bundle.notas || []) {
    const bodyExcerpt = (nota.contenido_md || "").slice(0, 4000);
    pushHit(
      {
        id: `nota_${nota.id}`,
        module: "Biblioteca y Revistas",
        badge: "ENSAYO",
        title: nota.titulo,
        subtitle: `${nota.autor ? `${nota.autor} · ` : ""}${nota.resumen.slice(0, 110)}`,
        to: `/nota/${nota.id}`,
      },
      `${nota.titulo} ${nota.autor || ""} ${nota.tipo}`,
      `${nota.resumen} ${bodyExcerpt}`,
      2
    );
  }

  for (const rev of bundle.catalog.revistas_gestion?.revistas || []) {
    pushHit(
      {
        id: `rev_${rev.id}`,
        module: "Biblioteca y Revistas",
        badge: "REVISTA",
        title: rev.titulo,
        subtitle: `${rev.institucion} · ${rev.pais_alcance}`,
        to: "/biblioteca?tab=revistas",
        externalUrl: rev.url,
      },
      `${rev.titulo} ${rev.institucion}`,
      `${rev.descripcion} ${rev.tipo} ${rev.pais_alcance}`
    );
  }

  for (const mem of bundle.catalog.revistas_gestion?.memorias_congresos || []) {
    pushHit(
      {
        id: `mem_${mem.id}`,
        module: "Biblioteca y Revistas",
        badge: "MEMORIA CONGRESO",
        title: mem.titulo,
        subtitle: `${mem.institucion} · ${mem.alcance}`,
        to: "/biblioteca?tab=congresos",
        externalUrl: mem.url,
      },
      `${mem.titulo} ${mem.institucion} ${mem.alcance}`,
      `${mem.descripcion} ${mem.tipo}`
    );
  }

  for (const ev of bundle.catalog.eventos || []) {
    pushHit(
      {
        id: `evt_${ev.id}`,
        module: "Biblioteca y Revistas",
        badge: (ev.tipo || "CONGRESO").toUpperCase(),
        title: ev.titulo,
        subtitle: `${ev.tematica} · ${ev.fecha_limite}`,
        to: "/biblioteca?tab=congresos",
        externalUrl: ev.enlace,
      },
      `${ev.titulo} ${ev.tematica} ${ev.tipo}`,
      `${ev.descripcion} ${ev.fecha_limite}`
    );
  }

  for (const p of bundle.catalog.revistas_gestion?.papers_ensayos || []) {
    pushHit(
      {
        id: `pap_${p.id}`,
        module: "Biblioteca y Revistas",
        badge: p.tipo.toUpperCase(),
        title: p.titulo,
        subtitle: `${p.revista} (${p.anio}) · ${p.ambito}`,
        to: "/biblioteca?tab=revistas",
        externalUrl: p.url,
      },
      `${p.titulo} ${p.revista} ${p.ambito}`,
      `${p.resumen} ${p.tipo}`
    );
  }

  for (const ac of bundle.live_feeds.academico || []) {
    pushHit(
      {
        id: `acad_${ac.id}`,
        module: "Biblioteca y Revistas",
        badge: "INVESTIGACIÓN",
        title: ac.titulo,
        subtitle: `${ac.fuente || ""} · ${ac.autores || ""}`.replace(/^ · | · $/g, ""),
        to: "/biblioteca?tab=revistas",
        externalUrl: ac.url,
      },
      `${ac.titulo} ${ac.fuente || ""} ${ac.categoria || ""}`,
      `${ac.resumen || ""} ${ac.autores || ""}`
    );
  }

  // 10. Informes Sectoriales
  for (const inf of bundle.catalog.informes_sectoriales || []) {
    const ficha = inf.ficha_id
      ? fichasTecnicas.find((f) => f.id === inf.ficha_id)
      : resolveFichaForItem(fichasTecnicas, inf.id, inf.url);
    pushHit(
      {
        id: `inf_${inf.id}`,
        module: "Políticas y Datos",
        badge: (inf.tipo || "INFORME").toUpperCase(),
        title: inf.nombre,
        subtitle: `${inf.institucion} · ${inf.bloque}`,
        to: ficha ? `/ficha/${ficha.id}` : "/datos?tab=alertas",
        externalUrl: inf.url,
      },
      `${inf.nombre} ${inf.institucion} ${inf.bloque}`,
      `${inf.descripcion_corta} ${inf.tipo}`
    );
  }

  // 11. Feeds en vivo (Noticias, Prensa Legal, Alertas de Políticas y Alertas de Eventos)
  for (const item of bundle.live_feeds.noticias || []) {
    pushHit(
      {
        id: `not_${item.id}`,
        module: "Noticias y Coyuntura",
        badge: (item.grupo || item.categoria || "NOTICIA").toUpperCase(),
        title: item.titulo,
        subtitle: `${item.fuente || "Radar"} · ${item.fecha_iso || ""}`.replace(/ · $/, ""),
        to: "/#radar-noticias",
        externalUrl: item.url,
      },
      `${item.titulo} ${item.fuente || ""} ${item.grupo || ""} ${item.categoria || ""}`,
      `${item.resumen || ""}`
    );
  }

  for (const item of bundle.live_feeds.normas_prensa || []) {
    pushHit(
      {
        id: `npr_${item.id}`,
        module: "Rastrea la Norma",
        badge: "PRENSA LEGAL",
        title: item.titulo,
        subtitle: `${item.fuente || item.entidad || "Prensa"} · ${item.tipo_norma || item.fecha_iso || ""}`.replace(/ · $/, ""),
        to: "/normas?tab=prensa",
        externalUrl: item.url,
      },
      `${item.titulo} ${item.fuente || ""} ${item.entidad || ""} ${item.tipo_norma || ""}`,
      `${item.resumen || ""} ${item.categoria || ""}`
    );
  }

  for (const item of bundle.live_feeds.polity_alertas || []) {
    pushHit(
      {
        id: `pal_${item.id}`,
        module: "Políticas y Datos",
        badge: "ALERTA POLÍTICAS",
        title: item.titulo,
        subtitle: `${item.fuente || item.entidad || "Alerta"} · ${item.fecha_iso || ""}`.replace(/ · $/, ""),
        to: "/datos?tab=alertas",
        externalUrl: item.url,
      },
      `${item.titulo} ${item.fuente || ""} ${item.entidad || ""} ${item.categoria || ""}`,
      `${item.resumen || ""}`
    );
  }

  for (const item of bundle.live_feeds.eventos_alertas || []) {
    pushHit(
      {
        id: `eal_${item.id}`,
        module: "Biblioteca y Revistas",
        badge: "ALERTA EVENTO",
        title: item.titulo,
        subtitle: `${item.fuente || "Convocatoria"} · ${item.fecha_iso || ""}`.replace(/ · $/, ""),
        to: "/biblioteca?tab=congresos",
        externalUrl: item.url,
      },
      `${item.titulo} ${item.fuente || ""} ${item.categoria || ""}`,
      `${item.resumen || ""}`
    );
  }

  const directHits = hits.filter((h) => h.matchType === "directo").sort((a, b) => b.score - a.score);
  const associatedHits = hits.filter((h) => h.matchType === "asociado").sort((a, b) => b.score - a.score);

  if (!Number.isFinite(limit) || limit <= 0) {
    return [...directHits, ...associatedHits];
  }

  if (directHits.length > 0 && associatedHits.length > 0) {
    const minAssocTarget = Math.min(associatedHits.length, Math.max(6, Math.floor(limit * 0.4)));
    const directTake = Math.min(directHits.length, Math.max(limit - minAssocTarget, Math.ceil(limit * 0.6)));
    const assocTake = Math.min(associatedHits.length, limit - directTake);
    const extraDirect = Math.min(directHits.length - directTake, limit - directTake - assocTake);
    return [
      ...directHits.slice(0, directTake + extraDirect),
      ...associatedHits.slice(0, assocTake),
    ];
  }

  return [...directHits, ...associatedHits].slice(0, limit);
}
