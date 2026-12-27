import type {
  ObservatorioCatalogo,
  ObservatoriosTopPapersPayload,
} from "./observatorio";

export type {
  ObservatorioCatalogo,
  ObservatorioDocumentoGestion,
  ObservatorioEnsayoDestacado,
  ObservatorioGuiaLeyenda,
  ObservatorioHerramienta,
  ObservatorioImpactCard,
  ObservatorioLeyendaSeccion,
  ObservatorioPilarAnalitico,
  ObservatorioProyectoComunidad,
  ObservatorioReferenciasApocuna,
  ObservatorioSlug,
  ObservatorioToolModalItem,
  ObservatorioTopPaper,
  ObservatorioVisor,
  ObservatoriosTopPapersPayload,
} from "./observatorio";

export interface PoliticaRelacionada {
  id: string;
  tipo_alineacion?: string;
  evidencia?: string | null;
}

export interface NormaCitada {
  tipo?: string;
  numero?: string;
  anio?: string | null;
  relacion_detectada?: string;
  url?: string | null;
}

export interface RepercusionEsperada {
  efecto: string;
  articulo?: string;
  cita?: string;
}

export interface NormaOficial {
  id: string;
  op?: string;
  tipo?: string;
  numero?: string;
  numero_raw?: string;
  anio?: string;
  entidad?: string;
  fecha?: string;
  fecha_publicacion?: string;
  sumilla?: string;
  url_oficial?: string;
  eje?: string;
  subtema?: string;
  prioridad?: string;
  motivo_clasificacion?: string;
  politica_nacional?: PoliticaRelacionada[];
  normas_citadas?: NormaCitada[];
  que_dispone?: string;
  repercusiones_esperadas?: RepercusionEsperada[];
  preguntas_a_verificar?: string[];
  estado?: string;
  modelo?: string;
  fecha_ia?: string;
  hash_texto?: string;
}

export interface FuenteItem {
  id: string;
  bloque: string;
  nombre: string;
  institucion: string;
  descripcion_corta: string;
  url: string;
  tipo: string;
  ficha_id?: string;
}

export interface FichaCaptura {
  ruta: string;
  pie: string;
}

export interface FichaReferencia {
  titulo: string;
  autores?: string;
  anio?: string;
  uso_especifico?: string;
  url?: string;
}

export interface FichaTecnica {
  id: string;
  aliases?: string[];
  nombre: string;
  institucion: string;
  categoria?: string;
  tipo_insumo?: string;
  frecuencia?: string;
  acceso?: string;
  url_oficial?: string;
  resumen_ejecutivo?: string;
  /** ID de la ficha técnica general/matriz de uso (p. ej. mef_consulta_amigable). */
  ficha_base_id?: string;
  /** Slug del observatorio temático propietario (p. ej. "educacion", "salud"). */
  observatorio_slug?: string;
  guia_acceso?: string[];
  /** Guía práctica para interpretar cifras, ratios y brechas propias de esta temática. */
  interpretacion_indicadores?: string[];
  capturas_acceso?: FichaCaptura[];
  contenido_variables?: {
    descripcion?: string;
    modulos_principales?: string[];
    formatos?: string[];
  };
  alcance_cobertura?: {
    unidad_analisis?: string;
    cobertura_geografica?: string;
    cobertura_temporal?: string;
    llaves_cruce?: string;
  };
  usos_aplicaciones?: string[];
  precauciones_metodologicas?: string[];
  investigaciones_referencia?: FichaReferencia[];
}

export interface EvaluacionPolitica {
  id: string;
  nivel_prioridad?: string;
  programa_o_ambito?: string;
  politica_publica?: string;
  tipo_evaluacion?: string;
  anio?: string | number;
  entidad_evaluadora?: string;
  titulo: string;
  hallazgo_clave?: string;
  url?: string;
}

export interface PoliticaNacional {
  id: string;
  nombre: string;
  alias?: string;
  tipo?: string;
  norma_aprobacion?: string;
  entidad_rectora?: string;
  url_oficial?: string;
  estado?: string;
}

export interface FenImpactCard {
  id: string;
  institucion: string;
  eje: string;
  titulo: string;
  descripcion: string;
  indicadores?: string[];
  url: string;
  btn_label?: string;
}

export interface FenTool {
  id: string;
  nombre: string;
  institucion: string;
  categoria: string;
  frecuencia: string;
  utilidad: string;
  url: string;
}

export interface RevistaItem {
  id: string;
  titulo: string;
  institucion: string;
  pais_alcance: string;
  tipo: string;
  acceso: string;
  frecuencia: string;
  descripcion: string;
  url: string;
}

export interface MemoriaCongreso {
  id: string;
  titulo: string;
  institucion: string;
  alcance: string;
  tipo: string;
  descripcion: string;
  url: string;
}

export interface PaperEnsayo {
  id: string;
  anio: string | number;
  revista: string;
  ambito: string;
  tipo: string;
  titulo: string;
  resumen: string;
  url: string;
}

export interface EstudianteApunte {
  id: string;
  sistema?: string;
  curso?: string;
  titulo?: string;
  nombre?: string;
  resumen?: string;
  normativa?: string;
  descripcion?: string;
  descripcion_corta?: string;
  fuente?: string;
  institucion?: string;
  frecuencia?: string;
  url?: string;
}

export interface EstudianteSubseccion {
  id: string;
  subseccion: string;
  tarjetas?: EstudianteApunte[];
  apuntes?: EstudianteApunte[];
}

export interface CursoItem {
  id: string;
  nombre: string;
  proveedor: string;
  modalidad: string;
  costo: string;
  idioma: string;
  certificacion?: string;
  tema?: string;
  url: string;
}

export interface BecaItem {
  id: string;
  nombre: string;
  institucion: string;
  tipo: string;
  url: string;
  verificado_en?: string;
}

export interface EventoItem {
  id: string;
  tipo: string;
  titulo: string;
  tematica: string;
  fecha_limite: string;
  enlace: string;
  descripcion: string;
}

export interface FeedItem {
  id: string;
  titulo: string;
  fuente?: string;
  entidad?: string;
  categoria?: string;
  grupo?: string;
  tipo_norma?: string;
  autores?: string;
  fecha_iso?: string;
  url: string;
  resumen?: string;
}

export interface NotaEnsayo {
  id: string;
  titulo: string;
  fecha: string;
  tipo: string;
  autor: string;
  imagen?: string;
  maqueta?: string;
  maqueta_altura?: number;
  resumen: string;
  contenido_md: string;
}

export type NovedadMotivoKene = "caminos" | "semilla" | "tejido" | "rio" | "estrella";
export type NovedadPaletaAcento = "green" | "blue" | "pink" | "gold";

export interface NovedadSlide {
  id: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  fecha: string;
  motivo_kene: NovedadMotivoKene;
  paleta_acento: NovedadPaletaAcento;
  /** Captura real acercada al elemento de la interfaz (Light). */
  imagen_light?: string;
  /** Captura real acercada al elemento de la interfaz (Dark). */
  imagen_dark?: string;
  imagen_alt?: string;
  cta_label: string;
  cta_ruta: string;
}

export interface NovedadesCatalogo {
  version_id: string;
  fecha_publicacion: string;
  titulo_edicion?: string;
  slides: NovedadSlide[];
}

export interface ApocunaBundle {
  meta: {
    generated_at_utc: string;
    last_sync: string;
    estado_pipeline?: Record<string, unknown>;
    counts: Record<string, number>;
  };
  catalog: {
    fuentes: FuenteItem[];
    fichas_tecnicas: FichaTecnica[];
    evaluaciones: EvaluacionPolitica[];
    politicas_nacionales: PoliticaNacional[];
    informes_sectoriales: FuenteItem[];
    fen_catalogo: {
      impact_cards: FenImpactCard[];
      master_tools: FenTool[];
    };
    observatorios?: ObservatorioCatalogo[];
    revistas_gestion: {
      revistas: RevistaItem[];
      memorias_congresos: MemoriaCongreso[];
      papers_ensayos: PaperEnsayo[];
    };
    estudiantes: EstudianteSubseccion[];
    cursos: CursoItem[];
    becas: BecaItem[];
    eventos: EventoItem[];
    novedades?: NovedadesCatalogo | null;
  };
  live_feeds: {
    normas_oficiales: NormaOficial[];
    normas_prensa: FeedItem[];
    noticias: FeedItem[];
    polity_alertas: FeedItem[];
    academico: FeedItem[];
    eventos_alertas: FeedItem[];
    observatorios_top_papers?: ObservatoriosTopPapersPayload;
  };
  notas: NotaEnsayo[];
  _source?: "firestore" | "snapshot";
}

export type ThemeMode = "auto" | "dark" | "light";
