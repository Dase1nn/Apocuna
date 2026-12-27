export type ObservatorioSlug =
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
  | "agro_alimentaria"
  | string;

export interface ObservatorioLeyendaSeccion {
  elemento: string;
  descripcion: string;
}

export interface ObservatorioGuiaLeyenda {
  que_es: string;
  leyenda_secciones: ObservatorioLeyendaSeccion[];
  como_usar: string[];
  cobertura_frecuencia?: string;
  llaves_cruce?: string;
  precauciones?: string[];
}

export interface ObservatorioEnlaceSecundario {
  label: string;
  url: string;
}

export interface ObservatorioVisor {
  id: string;
  entidad: string;
  estado?: string;
  ambito?: "peru" | "global" | "regional" | "comunidad" | string;
  titulo: string;
  descripcion: string;
  previewBase?: string;
  metricas?: string[];
  url: string;
  btn?: string;
  enlaces_secundarios?: ObservatorioEnlaceSecundario[];
  guia_leyenda?: ObservatorioGuiaLeyenda;
}

export interface ObservatorioProyectoComunidad {
  id: string;
  autor_colectivo?: string;
  organizacion?: string;
  entidad?: string;
  tipo?: string;
  estado?: string;
  titulo: string;
  descripcion: string;
  previewBase?: string;
  metricas?: string[];
  url: string;
  btn?: string;
  enlaces_secundarios?: ObservatorioEnlaceSecundario[];
  guia_leyenda?: ObservatorioGuiaLeyenda;
}

export interface ObservatorioHerramienta {
  id: string;
  nombre: string;
  institucion: string;
  ambito?: "peru" | "global" | "regional" | "comunidad" | string;
  categoria: string;
  frecuencia?: string;
  utilidad: string;
  url: string;
  previewBase?: string;
  ficha_ref_id?: string;
  guia_leyenda?: ObservatorioGuiaLeyenda;
}

export interface ObservatorioDocumentoGestion {
  id: string;
  titulo: string;
  institucion: string;
  tipo?: string;
  anio?: string | number;
  norma_o_codigo?: string;
  descripcion?: string;
  resumen?: string;
  url: string;
}

export interface ObservatorioImpactCard {
  id: string;
  institucion: string;
  eje: string;
  titulo: string;
  descripcion: string;
  indicadores?: string[];
  url: string;
  btn_label?: string;
  ficha_ref_id?: string;
}

export interface ObservatorioEnsayoDestacado {
  estado: "en_preparacion" | "publicado" | string;
  titulo: string;
  resumen: string;
  nota_slug?: string;
}

export interface ObservatorioPilarAnalitico {
  titulo: string;
  resumen: string;
  pasos_rastreo?: string[];
  ensayo_destacado?: ObservatorioEnsayoDestacado;
}

export interface ObservatorioReferenciasApocuna {
  ceplan_ids?: string[];
  lope_ids?: string[];
  ficha_ids?: string[];
  norma_entidades?: string[];
  radar_keywords?: string[];
}

export interface ObservatorioCatalogo {
  slug: string;
  nombre: string;
  nombre_corto: string;
  subtitulo: string;
  enfoque_experto?: string;
  pilar_analitico?: ObservatorioPilarAnalitico;
  visores_principales: ObservatorioVisor[];
  proyectos_comunidad: ObservatorioProyectoComunidad[];
  caja_herramientas: ObservatorioHerramienta[];
  documentos_gestion: ObservatorioDocumentoGestion[];
  impact_cards: ObservatorioImpactCard[];
  referencias_apocuna?: ObservatorioReferenciasApocuna;
}

export interface ObservatorioTopPaper {
  id: string;
  doi?: string;
  titulo: string;
  autores?: string;
  anio?: number | string;
  fecha_publicacion?: string;
  revista?: string;
  cited_by_count?: number;
  fuente_api?: string;
  open_access?: boolean;
  url: string;
  resumen?: string;
  tema_disciplina?: string;
  ambito?: "global" | "peru";
}

export interface ObservatorioTopPapersBucket {
  global: ObservatorioTopPaper[];
  peru: ObservatorioTopPaper[];
}

export interface ObservatoriosTopPapersPayload {
  generated_at_utc?: string;
  actualizado_utc?: string;
  ventana_desde?: string;
  ventana_hasta?: string;
  frecuencia?: string;
  fuente?: string;
  ventana_anios?: number;
  criterio?: string;
  disciplinas_openalex?: Record<string, string>;
  observatorios: Record<string, ObservatorioTopPapersBucket | ObservatorioTopPaper[]>;
}

export function resolveTopPapersBucket(
  entry?: ObservatorioTopPapersBucket | ObservatorioTopPaper[] | null
): { global: ObservatorioTopPaper[]; peru: ObservatorioTopPaper[]; total: number } {
  if (!entry) {
    return { global: [], peru: [], total: 0 };
  }
  if (Array.isArray(entry)) {
    const peru: ObservatorioTopPaper[] = [];
    const global: ObservatorioTopPaper[] = [];
    for (const paper of entry) {
      if (paper?.ambito === "peru") {
        peru.push(paper);
      } else if (paper) {
        global.push(paper);
      }
    }
    return { global, peru, total: global.length + peru.length };
  }
  const global = Array.isArray(entry.global) ? entry.global : [];
  const peru = Array.isArray(entry.peru) ? entry.peru : [];
  return { global, peru, total: global.length + peru.length };
}

export interface ObservatorioToolModalItem {
  id: string;
  titulo: string;
  entidad: string;
  kind: "visor" | "comunidad" | "herramienta";
  ambitoLabel?: string;
  estadoOCategoria?: string;
  frecuencia?: string;
  descripcion: string;
  previewBase?: string;
  metricas?: string[];
  url: string;
  btnLabel?: string;
  enlaces_secundarios?: ObservatorioEnlaceSecundario[];
  fichaRefId?: string;
  guia_leyenda?: ObservatorioGuiaLeyenda;
}
