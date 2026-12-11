export type SistemaConexionDireccion = "entrada" | "salida" | "bidireccional";

export interface SistemaRecursoOficial {
  titulo: string;
  tipo: string;
  url: string;
  descripcion: string;
}

export interface SistemaDatoApocuna {
  titulo: string;
  ruta_interna: string;
  nota: string;
}

export interface SistemaFase {
  orden: number;
  nombre: string;
  periodo: string;
  actor_responsable: string;
  insumos: string[];
  productos: string[];
  soporte_ti: string;
  explicacion: string;
}

export interface SistemaConexionIntersistemica {
  sistema_id: string;
  sistema_nombre: string;
  direccion: SistemaConexionDireccion;
  mecanismo: string;
  explicacion: string;
}

export interface SistemaVinculoCP {
  area_cp: string;
  sectores_estado: string[];
  conceptos: string[];
  explicacion: string;
}

export interface SistemaCuelloBotella {
  escenario: string;
  fase_afectada: string;
  sintoma: string;
  causa_institucional: string;
  evidencia_dato: string;
  palanca_mejora: string;
}

export interface SistemaGuiaInteractiva {
  subtitulo: string;
  fases: SistemaFase[];
  conexiones_intersistemicas: SistemaConexionIntersistemica[];
  vinculos_ciencia_politica: SistemaVinculoCP[];
  cuellos_botella: SistemaCuelloBotella[];
}

export interface SistemaIndicadorClave {
  etiqueta: string;
  valor: string;
  fuente_anio: string;
}

export interface SistemaProblemaCritico {
  titulo: string;
  resumen_evidencia: string;
  indicadores_clave: SistemaIndicadorClave[];
}

export interface SistemaFicha {
  id: string;
  slug: string;
  sistema: string;
  titulo_oficial: string;
  normativa_base: string;
  ente_rector: string;
  ambito_afsp: string;
  curso_referencia: string;
  url_oficial: string;
  url_oficial_label: string;
  url_auditoria_nota: string;
  soportes_informaticos: string[];
  principios_clave: string[];
  resumen_corto: string;
  recursos_oficiales: SistemaRecursoOficial[];
  datos_apocuna: SistemaDatoApocuna[];
  guia_interactiva: SistemaGuiaInteractiva;
  problema_critico: SistemaProblemaCritico;
  ensayo_md: string;
  referencias_apa: string[];
  palabras_ensayo?: number;
}

export interface SistemasBundle {
  generated_at: string;
  total: number;
  items: SistemaFicha[];
  by_id?: Record<string, SistemaFicha>;
}
