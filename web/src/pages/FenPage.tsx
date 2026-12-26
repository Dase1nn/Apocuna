import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, FileText, LayoutGrid, List, RotateCcw } from "lucide-react";
import type { ApocunaBundle, FenImpactCard, ObservatorioPilarAnalitico } from "../types/apocuna";
import { resolveTopPapersBucket } from "../types/observatorio";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";
import { cleanNewsSummary, formatEntityName, formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";
import { ObservatorioPilarCard, ObservatorioTopPapersSection } from "./ObservatorioPage";

type FenImpactExtended = FenImpactCard & {
  url_secundaria?: string;
  label_secundaria?: string;
};

interface Props {
  bundle: ApocunaBundle;
}

const HERO_VISORS = [
  {
    entidad: "SENAMHI · Perú",
    estado: "Actualización cada 10 min",
    titulo: "Imágenes Satelitales GOES-19 y Monitoreo Hidrometeorológico",
    descripcion:
      "Seguimiento satelital multiespectral en tiempo real de topes nubosos, sistemas convectivos profundos, precipitación estimada y avisos meteorológicos.",
    previewBase: "/assets/fen_previews/senamhi_goes19",
    metricas: ["GOES-19 Banda 13 IR", "Tope nuboso (°C)", "Precipitación 24 h", "Quebradas"],
    url: "https://www.senamhi.gob.pe/?p=satelites-goes19",
    btn: "Abrir GOES-19 SENAMHI",
    enlaces_secundarios: [
      { label: "Avisos Meteorológicos", url: "https://www.senamhi.gob.pe/?p=avisos-meteorologicos" },
      { label: "Monitoreo Hidrológico", url: "https://www.senamhi.gob.pe/?p=monitoreo-hidrologico" },
    ],
  },
  {
    entidad: "Windy · ECMWF / GFS",
    estado: "Tiempo real multicapa",
    titulo: "Foco Perú y Pacífico Oriental (Anomalías Térmicas y Lluvias)",
    descripcion:
      "Visualización interactiva de vientos alisios, temperatura superficial del mar (SST), acumulado de lluvias a 3–10 días y modelos ECMWF / GFS.",
    previewBase: "/assets/fen_previews/windy_peru",
    metricas: ["Modelo ECMWF", "Modelo GFS NOAA", "Anomalía SST", "Lluvias"],
    url: "https://www.windy.com/-9.190/-75.015?temp,-9.190,-75.015,5",
    btn: "Abrir mapa Windy",
    enlaces_secundarios: [] as Array<{ label: string; url: string }>,
  },
  {
    entidad: "ENFEN · IMARPE · NOAA",
    estado: "Alerta oficial",
    titulo: "Estado del Sistema de Alerta y Regiones Niño 1+2 y 3.4",
    descripcion:
      "Panel oficial de la Comisión Multisectorial ENFEN e IMARPE junto con NOAA. Mide el Índice Costero El Niño (ICEN) y ondas Kelvin.",
    previewBase: "/assets/fen_previews/enfen_imarpe",
    metricas: ["Índice ICEN / ONI", "Región Niño 1+2", "Región Niño 3.4", "Ondas Kelvin"],
    url: "https://enfen.imarpe.gob.pe/",
    btn: "Portal oficial ENFEN",
    enlaces_secundarios: [
      {
        label: "NOAA ENSO Diagnostic",
        url: "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/",
      },
    ],
  },
  {
    entidad: "SUNASS · CAMI Yaku",
    estado: "Monitoreo hídrico EPS",
    titulo: "Centro de Análisis y Monitoreo CAMI Yaku (EPS y Cuencas)",
    descripcion:
      "Plataforma geoespacial e hidroclimática de SUNASS para seguimiento de cuencas aportantes, riesgo en infraestructura de agua potable (EPS) y turbidez.",
    previewBase: "/assets/fen_previews/sunass_camiyaku",
    metricas: ["Cuencas aportantes", "50 EPS", "Turbidez", "Continuidad"],
    url: "https://www.gob.pe/institucion/sunass/campa%C3%B1as/21633-cami-yaku",
    btn: "Abrir CAMI Yaku",
    enlaces_secundarios: [
      { label: "Portal Institucional SUNASS", url: "https://www.gob.pe/sunass" },
    ],
  },
];

const SIGRID_VISOR = {
  entidad: "CENEPRED · INDECI · COEN · SINPAD",
  estado: "Plataforma geoespacial central",
  titulo: "SIGRID v3 y Monitoreo Nacional de Peligros y Emergencias",
  descripcion:
    "Infraestructura geoespacial oficial del SINAGERD para consultar escenarios de riesgo por lluvias intensas, inundaciones, movimientos en masa y emergencias SINPAD.",
  previewBase: "/assets/fen_previews/cenepred_sigrid",
  metricas: [
    "Escenarios de riesgo FEN",
    "Población y viviendas expuestas",
    "Quebradas y fajas marginales",
    "Emergencias SINPAD / COEN",
  ],
  url: "https://sigrid.cenepred.gob.pe/sigridv3/",
  btn: "Abrir visor SIGRID v3",
  enlaces_secundarios: [
    { label: "INDECI / Reportes COEN", url: "https://www.gob.pe/indeci" },
    { label: "Portal CENEPRED", url: "https://www.gob.pe/cenepred" },
  ],
};

const FEN_ENFOQUE_EXPERTO =
  "Monitorear El Niño en el Perú exige conectar señales oceánico-atmosféricas con exposición territorial, respuesta sanitaria y capacidad fiscal. Un análisis riguroso no se limita al mapa satelital de lluvias: cruza el estado oficial del Pacífico (ENFEN / NOAA), la alerta temprana hidrometeorológica (SENAMHI / Windy), la población e infraestructura expuesta (SIGRID v3 / SINPAD), el impacto en agua y brotes (SUNASS CAMI Yaku / ANA / CDC Perú) y la ejecución del PP 0068 PREVAED.";

const FEN_PILAR_ANALITICO: ObservatorioPilarAnalitico = {
  titulo: "Cómo leer una emergencia climática desde la señal oceánica hasta el gasto público",
  resumen:
    "Ruta operativa para investigadores, gestores públicos y periodistas que siguen El Niño Costero, lluvias intensas y gestión del riesgo de desastres en el Perú.",
  pasos_rastreo: [
    "Señal oceánica oficial: revisa comunicados ENFEN (índice ICEN en Niño 1+2) y NOAA (ONI en Niño 3.4) para confirmar nivel de alerta y ondas Kelvin.",
    "Pronóstico y vigilancia diaria: contrasta topes nubosos GOES-19, avisos meteorológicos, activación de quebradas y umbrales de ríos en SENAMHI y modelos ECMWF/GFS en Windy.",
    "Exposición territorial y daños: superpón escenarios de riesgo, viviendas y centros poblados en SIGRID v3 (CENEPRED) con reportes operativos SINPAD/COEN (INDECI).",
    "Servicios críticos y salud: evalúa vulnerabilidad de cuencas y EPS en CAMI Yaku (SUNASS), reservorios en SNIRH (ANA) y brotes post-lluvias en CDC Perú (MINSA).",
    "Capacidad fiscal y control: audita el devengado del PP 0068 PREVAED y FONDES en Consulta Amigable (MEF), cartera ANIN y control concurrente de Contraloría.",
  ],
  ensayo_destacado: {
    estado: "en_preparacion",
    titulo: "De la alerta ENFEN al gasto ejecutado: anatomía de la prevención ante El Niño en el Perú",
    resumen:
      "Nota técnica en preparación sobre las brechas entre las declaratorias de emergencia, el planeamiento territorial (SIGRID/SINAGERD) y la ejecución oportuna del PP 0068 en regiones críticas.",
    nota_slug: "el_nino_gestion_riesgo_peru",
  },
};

const FEN_KEYWORDS = [
  "nino",
  "niño",
  "enfen",
  "senamhi",
  "indeci",
  "lluv",
  "desastre",
  "emergenc",
  "cenepred",
  "ana ",
  "hidric",
  "prevaed",
  "anin",
  "riesgo",
];

export const FenPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const tabRaw = searchParams.get("tab");
  const tab: "visores" | "radar" | "catalogo" =
    tabRaw === "radar" || tabRaw === "catalogo" ? tabRaw : "visores";
  const q = searchParams.get("q") || "";
  const rawCats = searchParams.get("cats") || "";
  const selectedCats = useMemo(() => rawCats.split("|").filter(Boolean), [rawCats]);

  const impactCards = (bundle.catalog?.fen_catalogo?.impact_cards || []) as FenImpactExtended[];
  const masterTools = bundle.catalog?.fen_catalogo?.master_tools || [];
  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const topPapersPayload = bundle.live_feeds?.observatorios_top_papers;
  const fenTopPapersBucket = useMemo(
    () => resolveTopPapersBucket(topPapersPayload?.observatorios?.fen),
    [topPapersPayload]
  );

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const categories = useMemo(
    () => Array.from(new Set(masterTools.map((t) => t.categoria).filter(Boolean))),
    [masterTools]
  );

  const filteredTools = useMemo(() => {
    const qNorm = normalizeText(q);
    return masterTools.filter((t) => {
      if (selectedCats.length > 0 && !selectedCats.includes(t.categoria)) return false;
      if (qNorm) {
        const blob = normalizeText(`${t.nombre} ${t.institucion} ${t.categoria} ${t.utilidad}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [masterTools, selectedCats, q]);

  const radarItems = useMemo(() => {
    const matchFen = (txt: string) => {
      const n = normalizeText(txt);
      return FEN_KEYWORDS.some((kw) => n.includes(kw));
    };
    const oficiales = (bundle.live_feeds?.normas_oficiales || []).filter((n) =>
      matchFen(`${n.entidad || ""} ${n.sumilla || ""} ${n.subtema || ""} ${n.que_dispone || ""}`)
    );
    const prensa = (bundle.live_feeds?.noticias || [])
      .concat(bundle.live_feeds?.normas_prensa || [])
      .filter((x) => matchFen(`${x.titulo} ${x.resumen || ""} ${x.fuente || ""}`));
    return { oficiales, prensa };
  }, [bundle.live_feeds]);

  const toggleCat = (c: string) => {
    const updated = selectedCats.includes(c)
      ? selectedCats.filter((x) => x !== c)
      : [...selectedCats, c];
    updateParam("cats", updated.join("|"));
  };

  return (
    <div>
      <header className="page-header">
        <div className="obs-breadcrumb">
          <Link to="/observatorios" className="btn-quiet obs-back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Observatorios</span>
          </Link>
        </div>
        <h1 className="page-title">Monitoreo El Niño</h1>
        <p className="page-lead">
          Visores oficiales en vivo, alertas ENFEN/SENAMHI y seguimiento presupuestal PP 0068.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones de Monitoreo El Niño">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "visores"}
            className={`tab-btn ${tab === "visores" ? "active" : ""}`}
            onClick={() => updateParam("tab", "visores")}
          >
            <span>Visores en Vivo</span>
            <span className="tab-count">5</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "radar"}
            className={`tab-btn ${tab === "radar" ? "active" : ""}`}
            onClick={() => updateParam("tab", "radar")}
          >
            <span>Radar Legal y Papers</span>
            <span className="tab-count">
              {radarItems.oficiales.length + radarItems.prensa.length + fenTopPapersBucket.total}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "catalogo"}
            className={`tab-btn ${tab === "catalogo" ? "active" : ""}`}
            onClick={() => updateParam("tab", "catalogo")}
          >
            <span>Presupuesto y Catálogo</span>
            <span className="tab-count">{masterTools.length}</span>
          </button>
        </div>
      </div>

      {tab === "visores" && (
        <div className="obs-tab-stack">
          <ObservatorioPilarCard
            nombreCorto="El Niño y GRD"
            enfoqueExperto={FEN_ENFOQUE_EXPERTO}
            pilar={FEN_PILAR_ANALITICO}
            notas={bundle.notas || []}
            headingId="fen-pilar-heading"
          />

          <div className="grid-2">
            {HERO_VISORS.map((v, idx) => (
              <article key={v.titulo} className="apoc-card apoc-card--interactive accent-blue">
                <div className="card-meta-row">
                  <span className="badge badge-blue">{v.entidad}</span>
                  <span className="badge badge-green">{v.estado}</span>
                </div>
                <div className="preview-frame">
                  <img
                    src={`${v.previewBase}_480.webp`}
                    srcSet={`${v.previewBase}_480.webp 480w, ${v.previewBase}_960.webp 960w`}
                    sizes="(max-width: 640px) 92vw, (max-width: 1200px) 46vw, 540px"
                    alt={v.titulo}
                    width={960}
                    height={540}
                    decoding="async"
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="preview-img"
                  />
                </div>
                <h2 className="card-title">{v.titulo}</h2>
                <p className="card-desc">{v.descripcion}</p>
                <div className="badge-group">
                  {v.metricas.map((m) => (
                    <span key={m} className="badge">
                      {m}
                    </span>
                  ))}
                </div>
                <div className="card-actions">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    {v.btn}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <BookmarkButton
                    compact
                    item={{
                      itemId: `visor_${v.entidad.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
                      itemType: "fen",
                      title: v.titulo,
                      url: v.url,
                    }}
                  />
                  {v.enlaces_secundarios.map((sec) => (
                    <a
                      key={sec.url}
                      href={sec.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      {sec.label}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <article className="panel panel-framed accent-gold">
            <div className="panel-body grid-2" style={{ alignItems: "center" }}>
              <div className="preview-frame">
                <img
                  src={`${SIGRID_VISOR.previewBase}_480.webp`}
                  srcSet={`${SIGRID_VISOR.previewBase}_480.webp 480w, ${SIGRID_VISOR.previewBase}_960.webp 960w`}
                  sizes="(max-width: 640px) 92vw, 540px"
                  alt={SIGRID_VISOR.titulo}
                  width={960}
                  height={540}
                  decoding="async"
                  loading="lazy"
                  className="preview-img"
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                <div className="badge-group">
                  <span className="badge badge-gold">{SIGRID_VISOR.entidad}</span>
                  <span className="badge badge-green">{SIGRID_VISOR.estado}</span>
                </div>
                <h2 className="card-title card-title-editorial">{SIGRID_VISOR.titulo}</h2>
                <p className="card-desc">{SIGRID_VISOR.descripcion}</p>
                <div className="badge-group">
                  {SIGRID_VISOR.metricas.map((m) => (
                    <span key={m} className="badge">
                      {m}
                    </span>
                  ))}
                </div>
                <div className="action-row">
                  <a
                    href={SIGRID_VISOR.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    {SIGRID_VISOR.btn}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  {SIGRID_VISOR.enlaces_secundarios.map((sec) => (
                    <a
                      key={sec.url}
                      href={sec.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      {sec.label}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {tab === "radar" && (
        <div className="obs-tab-stack">
          <ObservatorioTopPapersSection
            papersPeru={fenTopPapersBucket.peru}
            papersGlobal={fenTopPapersBucket.global}
            observatorioNombre="El Niño y Gestión del Riesgo de Desastres"
            observatorioSlug="fen"
            actualizadoUtc={
              topPapersPayload?.generated_at_utc || topPapersPayload?.actualizado_utc
            }
            criterio={
              topPapersPayload?.criterio ||
              (topPapersPayload?.ventana_desde && topPapersPayload?.ventana_hasta
                ? `Top 5 Perú y Top 5 Global más citados en gobernanza del riesgo de desastres y clima (${topPapersPayload.ventana_desde} a ${topPapersPayload.ventana_hasta} · ${topPapersPayload.fuente || "OpenAlex / Crossref"}).`
                : undefined)
            }
          />

          <div className="grid-2">
          <section>
            <h2 className="section-heading">Normas y Canales Oficiales</h2>
            <div className="panel panel-body accent-blue" style={{ marginBottom: "0.9rem" }}>
              <h3 className="card-title">Accesos oficiales en vivo</h3>
              <div className="action-row" style={{ marginTop: "0.65rem" }}>
                <a
                  href="https://enfen.imarpe.gob.pe/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  Comunicados ENFEN
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://www.senamhi.gob.pe/?p=avisos-meteorologicos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  Avisos SENAMHI
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://www.gob.pe/indeci"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  Reportes COEN / INDECI
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://busquedas.elperuano.pe/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  El Peruano (Normas)
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://www.gob.pe/anin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  ANIN (Infraestructura)
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            {radarItems.oficiales.length === 0 ? (
              <div className="panel panel-body">
                <p className="card-desc">
                  No se detectaron decretos FEN en el corte actual de El Peruano; consulta los
                  accesos oficiales superiores para avisos emitidos hoy.
                </p>
              </div>
            ) : (
              <div className="obs-radar-list">
                {radarItems.oficiales.map((n) => (
                  <article key={n.id} className="apoc-card apoc-card--interactive">
                    <div className="card-meta-row">
                      <span className="badge badge-blue">{formatEntityName(n.entidad)}</span>
                      {n.fecha_publicacion && (
                        <span className="badge badge-mono">
                          {formatHumanDate(n.fecha_publicacion)}
                        </span>
                      )}
                    </div>
                    <h3 className="card-title">
                      {n.tipo} {n.numero_raw || n.numero}
                    </h3>
                    <p className="card-desc">{n.sumilla}</p>
                    <div className="card-actions">
                      <Link to={`/norma/${n.id}`} className="btn-secondary">
                        Analizar ficha
                      </Link>
                      <BookmarkButton
                        compact
                        item={{
                          itemId: n.id,
                          itemType: "norma",
                          title: `${n.tipo || "Norma"} ${n.numero_raw || n.numero || ""}`.trim(),
                          url: `/norma/${n.id}`,
                        }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="section-heading">
              Prensa y Alertas Afines ({radarItems.prensa.length})
            </h2>
            {radarItems.prensa.length === 0 ? (
              <div className="panel panel-body">
                <p className="card-desc">
                  Sin notas de emergencia climática en el corte actual. Revisa SENAMHI o INDECI para
                  boletines diarios.
                </p>
              </div>
            ) : (
              <div className="obs-radar-list">
                {radarItems.prensa.map((item) => {
                  const summary = cleanNewsSummary(item.titulo, item.resumen);
                  return (
                    <article key={item.id} className="apoc-card apoc-card--interactive">
                      <div className="card-meta-row">
                        <span className="badge">{item.fuente || "Prensa"}</span>
                        {item.fecha_iso && (
                          <span className="badge badge-mono">{formatHumanDate(item.fecha_iso)}</span>
                        )}
                      </div>
                      <h3 className="card-title">{item.titulo}</h3>
                      {summary && <p className="card-desc">{summary}</p>}
                      <div className="card-actions">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Leer reporte
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
          </div>
        </div>
      )}

      {tab === "catalogo" && (
        <div className="obs-tab-stack">
          <section aria-labelledby="pp0068-heading">
            <h2 id="pp0068-heading" className="section-heading">
              Presupuesto PP 0068 e Impacto Sectorial
            </h2>
            <div className="grid-2">
              {impactCards.map((c) => {
                const ficha = resolveFichaForItem(fichas, c.id, c.url);
                return (
                  <article key={c.id} className="apoc-card apoc-card--interactive accent-gold">
                    <div className="card-meta-row">
                      <span className="badge badge-gold">{c.eje}</span>
                      <span className="badge">{c.institucion}</span>
                    </div>
                    <h3 className="card-title">{c.titulo}</h3>
                    <p className="card-desc">{c.descripcion}</p>
                    {c.indicadores && c.indicadores.length > 0 && (
                      <div className="badge-group">
                        {c.indicadores.map((ind) => (
                          <span key={ind} className="badge">
                            {ind}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="card-actions">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                      >
                        {(c.btn_label || "Abrir plataforma").replace(/\s*↗\s*$/, "")}
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <BookmarkButton
                        compact
                        item={{
                          itemId: `impact_${c.id}`,
                          itemType: "fen",
                          title: c.titulo,
                          url: c.url,
                        }}
                      />
                      {ficha && (
                        <Link to={`/ficha/${ficha.id}?origen=fen`} className="btn-quiet">
                          <FileText size={14} aria-hidden="true" />
                          Ficha técnica
                        </Link>
                      )}
                      {c.url_secundaria && (
                        <a
                          href={c.url_secundaria}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          {c.label_secundaria || "Portal adicional"}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="fen-catalog-heading">
            <div className="section-head-bar">
              <h2 id="fen-catalog-heading" className="section-heading">
                Catálogo de Herramientas FEN ({filteredTools.length})
              </h2>
              <div className="view-switcher" role="group" aria-label="Formato del catálogo FEN">
                <button
                  type="button"
                  className={`view-switch-btn ${viewMode === "cards" ? "active" : ""}`}
                  aria-pressed={viewMode === "cards"}
                  onClick={() => setViewMode("cards")}
                >
                  <LayoutGrid size={15} aria-hidden="true" />
                  <span>Tarjetas</span>
                </button>
                <button
                  type="button"
                  className={`view-switch-btn ${viewMode === "table" ? "active" : ""}`}
                  aria-pressed={viewMode === "table"}
                  onClick={() => setViewMode("table")}
                >
                  <List size={15} aria-hidden="true" />
                  <span>Tabla</span>
                </button>
              </div>
            </div>

            <div className="filters-panel">
              <div className="filter-controls-row">
                <div className="field-group">
                  <label htmlFor="fen-search-input" className="field-label">
                    Buscar herramienta o institución
                  </label>
                  <input
                    id="fen-search-input"
                    type="search"
                    className="input-field"
                    value={q}
                    onChange={(e) => updateParam("q", e.target.value)}
                    placeholder="SENAMHI, ENFEN, NOAA, CAMI Yaku, SIGRID, ANA, PREVAED…"
                  />
                </div>
                {(q || selectedCats.length > 0) && (
                  <div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSearchParams({ tab: "catalogo" }, { replace: true })}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Limpiar filtros
                    </button>
                  </div>
                )}
              </div>

              <div className="filter-chips-row">
                <span className="filter-chips-label">Categorías:</span>
                {categories.map((cat) => {
                  const selected = selectedCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`filter-chip ${selected ? "selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => toggleCat(cat)}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredTools.length === 0 ? (
              <EmptyFilterState
                title="No hay herramientas FEN con esos filtros"
                onReset={() => setSearchParams({ tab: "catalogo" }, { replace: true })}
              />
            ) : viewMode === "cards" ? (
              <div className="grid-cards">
                {filteredTools.map((tool) => {
                  const ficha = resolveFichaForItem(fichas, tool.id, tool.url);
                  return (
                    <article key={tool.id} className="apoc-card apoc-card--interactive">
                      <div className="card-meta-row">
                        <span className="badge badge-blue">{tool.categoria}</span>
                        <span className="badge">{tool.frecuencia}</span>
                      </div>
                      <div className="card-inst">{tool.institucion}</div>
                      <h3 className="card-title">{tool.nombre}</h3>
                      <p className="card-desc">{tool.utilidad}</p>
                      <div className="card-actions">
                        {ficha && (
                          <Link to={`/ficha/${ficha.id}?origen=fen`} className="btn-secondary">
                            <FileText size={14} aria-hidden="true" />
                            Ficha técnica
                          </Link>
                        )}
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Abrir plataforma
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        <BookmarkButton
                          compact
                          item={{
                            itemId: ficha ? ficha.id : `tool_${tool.id}`,
                            itemType: ficha ? "ficha_tecnica" : "fen",
                            title: tool.nombre,
                            url: ficha ? `/ficha/${ficha.id}?origen=fen` : tool.url,
                          }}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Herramienta / Plataforma</th>
                      <th scope="col">Institución</th>
                      <th scope="col">Categoría</th>
                      <th scope="col">Frecuencia</th>
                      <th scope="col">Utilidad</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTools.map((tool) => {
                      const ficha = resolveFichaForItem(fichas, tool.id, tool.url);
                      return (
                        <tr key={tool.id}>
                          <td>
                            <strong>{tool.nombre}</strong>
                          </td>
                          <td>{tool.institucion}</td>
                          <td>{tool.categoria}</td>
                          <td>{tool.frecuencia}</td>
                          <td>{tool.utilidad}</td>
                          <td>
                            <div className="obs-table-actions">
                              {ficha && (
                                <Link to={`/ficha/${ficha.id}?origen=fen`} className="btn-quiet">
                                  Ficha
                                </Link>
                              )}
                              <a href={tool.url} target="_blank" rel="noopener noreferrer">
                                Abrir
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
