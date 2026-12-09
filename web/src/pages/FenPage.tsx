import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, FileText } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";

interface Props {
  bundle: ApocunaBundle;
}

const HERO_VISORS = [
  {
    entidad: "SENAMHI • PERÚ",
    estado: "EN VIVO / CADA 10 MIN",
    titulo: "SENAMHI — Imágenes Satelitales GOES-19 y Monitoreo Hidrometeorológico",
    descripcion:
      "Seguimiento satelital multiespectral en tiempo real de topes nubosos, sistemas convectivos profundos, precipitación estimada y avisos meteorológicos.",
    preview: "/assets/fen_previews/senamhi_goes19.png",
    metricas: ["GOES-19 Banda 13 IR", "Tope Nuboso (°C)", "Precipitación 24h", "Quebradas"],
    url: "https://www.senamhi.gob.pe/?p=satelites-goes19",
    btn: "Abrir GOES-19 SENAMHI",
  },
  {
    entidad: "WINDY • ECMWF / GFS",
    estado: "TIEMPO REAL / MULTICAPA",
    titulo: "Windy.com — Foco Perú y Pacífico Oriental (Anomalías Térmicas y Lluvias)",
    descripcion:
      "Visualización interactiva de vientos alisios, temperatura superficial del mar (SST), acumulado de lluvias a 3-10 días y modelos ECMWF / GFS.",
    preview: "/assets/fen_previews/windy_peru.png",
    metricas: ["Modelo ECMWF", "Modelo GFS NOAA", "Anomalía SST / Olas", "Lluvias"],
    url: "https://www.windy.com/-9.190/-75.015?temp,-9.190,-75.015,5",
    btn: "Abrir Mapa Interactivo Windy",
  },
  {
    entidad: "ENFEN • IMARPE • NOAA",
    estado: "ALERTA OFICIAL / EN VIVO",
    titulo: "ENFEN / IMARPE / NOAA — Estado del Sistema de Alerta y Regiones Niño 1+2 y 3.4",
    descripcion:
      "Panel oficial de la Comisión Multisectorial ENFEN e IMARPE junto con NOAA. Mide el Índice Costero El Niño (ICEN) y ondas Kelvin.",
    preview: "/assets/fen_previews/enfen_imarpe.png",
    metricas: ["Índice ICEN / ONI", "Región Niño 1+2", "Región Niño 3.4", "Ondas Kelvin"],
    url: "https://enfen.imarpe.gob.pe/",
    btn: "Portal Oficial ENFEN / IMARPE",
  },
  {
    entidad: "SUNASS • CAMI YAKU",
    estado: "MONITOREO HÍDRICO / EPS",
    titulo: "SUNASS — Centro de Análisis y Monitoreo CAMI Yaku (EPS y Cuencas)",
    descripcion:
      "Plataforma geoespacial e hidroclimática de SUNASS para seguimiento de cuencas aportantes, riesgo en infraestructura de agua potable (EPS) y turbidez.",
    preview: "/assets/fen_previews/sunass_camiyaku.png",
    metricas: ["Cuencas Aportantes", "Riesgo en 50 EPS", "Turbidez", "Continuidad"],
    url: "https://www.gob.pe/institucion/sunass/campa%C3%B1as/21633-cami-yaku",
    btn: "Abrir CAMI Yaku SUNASS",
  },
];

const SIGRID_VISOR = {
  entidad: "CENEPRED • INDECI • COEN • SINPAD",
  estado: "PLATAFORMA GEOESPACIAL CENTRAL • EN VIVO",
  titulo: "INDECI / CENEPRED — SIGRID v3 y Monitoreo Nacional de Peligros y Emergencias",
  descripcion:
    "Infraestructura geoespacial oficial del SINAGERD para consultar escenarios de riesgo por lluvias intensas, inundaciones, movimientos en masa y emergencias SINPAD.",
  preview: "/assets/fen_previews/cenepred_sigrid.png",
  metricas: [
    "Escenarios de Riesgo FEN",
    "Población y Viviendas Expuestas",
    "Quebradas y Fajas Marginales",
    "Emergencias SINPAD / COEN",
  ],
  url: "https://sigrid.cenepred.gob.pe/sigridv3/",
  btn: "Abrir Visor Geoespacial SIGRID v3",
};

const FEN_KEYWORDS = ["nino", "niño", "enfen", "senamhi", "indeci", "lluv", "desastre", "emergenc", "cenepred", "ana ", "hidric", "prevaed", "anin", "riesgo"];

export const FenPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [q, setQ] = useState("");
  const [selectedCats, setSelectedCats] = useState<string[]>([]);

  const tab = (searchParams.get("tab") as "visores" | "radar" | "catalogo") || "visores";
  const impactCards = bundle.catalog?.fen_catalogo?.impact_cards || [];
  const masterTools = bundle.catalog?.fen_catalogo?.master_tools || [];
  const fichas = bundle.catalog?.fichas_tecnicas || [];

  const updateTab = (nextTab: string) => {
    setSearchParams({ tab: nextTab }, { replace: true });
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
    setSelectedCats((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-kicker">OBSERVATORIO DE RIESGO CLIMÁTICO Y PRESUPUESTO FEN</div>
          <h1 className="hero-title">🌊 Monitoreo Fenómeno El Niño (FEN)</h1>
          <p className="hero-subtitle">
            Visores satelitales y oceanográficos en vivo, radar normativo/climático y plataformas para
            auditar el Programa Presupuestal 0068 (PREVAED).
          </p>
        </div>
      </section>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "visores" ? "active" : ""}`}
          onClick={() => updateTab("visores")}
        >
          🛰️ Visores en Vivo (5)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "radar" ? "active" : ""}`}
          onClick={() => updateTab("radar")}
        >
          📡 Radar Legal y Prensa
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "catalogo" ? "active" : ""}`}
          onClick={() => updateTab("catalogo")}
        >
          💰 Presupuesto y Catálogo ({masterTools.length})
        </button>
      </div>

      {tab === "visores" && (
        <>
          <div className="grid-2">
            {HERO_VISORS.map((v) => (
              <article key={v.titulo} className="apoc-card card-accent-blue">
                <div>
                  <div className="card-meta-row">
                    <span className="badge badge-blue">{v.entidad}</span>
                    <span className="badge badge-green">● {v.estado}</span>
                  </div>
                  <img
                    src={v.preview}
                    alt={v.titulo}
                    className="preview-img"
                    style={{ margin: "0.65rem 0", maxHeight: "220px", objectFit: "cover" }}
                  />
                  <h3 className="card-title">{v.titulo}</h3>
                  <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                    {v.descripcion}
                  </p>
                  <div className="filter-chips-row" style={{ marginTop: "0.55rem" }}>
                    {v.metricas.map((m) => (
                      <span key={m} className="badge">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="card-actions">
                  <a href={v.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    {v.btn} <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <article className="apoc-card card-accent-gold" style={{ marginTop: "1rem" }}>
            <div className="grid-2" style={{ alignItems: "center" }}>
              <img src={SIGRID_VISOR.preview} alt={SIGRID_VISOR.titulo} className="preview-img" />
              <div>
                <div className="card-meta-row">
                  <span className="badge badge-gold">{SIGRID_VISOR.entidad}</span>
                  <span className="badge badge-green">● {SIGRID_VISOR.estado}</span>
                </div>
                <h3 className="card-title" style={{ marginTop: "0.5rem" }}>
                  {SIGRID_VISOR.titulo}
                </h3>
                <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                  {SIGRID_VISOR.descripcion}
                </p>
                <div className="filter-chips-row" style={{ marginTop: "0.55rem" }}>
                  {SIGRID_VISOR.metricas.map((m) => (
                    <span key={m} className="badge">
                      {m}
                    </span>
                  ))}
                </div>
                <div className="card-actions" style={{ marginTop: "0.75rem" }}>
                  <a
                    href={SIGRID_VISOR.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    {SIGRID_VISOR.btn} <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>
          </article>
        </>
      )}

      {tab === "radar" && (
        <div className="grid-2">
          <div>
            <h3 style={{ color: "var(--text-title)" }}>
              ⚖️ A. Normas y Canales Oficiales (El Peruano / ENFEN / INDECI)
            </h3>
            <div className="apoc-card card-accent-blue" style={{ marginBottom: "0.75rem" }}>
              <strong className="card-title">Accesos Oficiales Directos en Vivo</strong>
              <div className="card-actions">
                <a href="https://enfen.imarpe.gob.pe/" target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Comunicados ENFEN <ExternalLink size={13} />
                </a>
                <a href="https://www.senamhi.gob.pe/?p=avisos-meteorologicos" target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  Avisos SENAMHI <ExternalLink size={13} />
                </a>
                <a href="https://www.gob.pe/indeci" target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  Reportes COEN / INDECI <ExternalLink size={13} />
                </a>
              </div>
            </div>
            {radarItems.oficiales.length === 0 ? (
              <div className="apoc-card">
                <p className="card-desc">
                  No se detectaron decretos FEN en los boletines indexados del periodo actual; revisa
                  los accesos oficiales superiores o el buscador de El Peruano.
                </p>
              </div>
            ) : (
              radarItems.oficiales.map((n) => (
                <article key={n.id} className="apoc-card" style={{ marginBottom: "0.75rem" }}>
                  <div className="card-meta-row">
                    <span className="badge badge-blue">{n.entidad}</span>
                    <span className="badge">{n.fecha_publicacion}</span>
                  </div>
                  <h4 className="card-title">
                    {n.tipo} {n.numero_raw || n.numero}
                  </h4>
                  <p className="card-desc">{n.sumilla}</p>
                  <div className="card-actions">
                    <Link to={`/norma/${n.id}`} className="btn-primary">
                      Analizar ficha →
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>

          <div>
            <h3 style={{ color: "var(--text-title)" }}>
              📰 B. Prensa Climática y Coyuntura de Emergencias ({radarItems.prensa.length})
            </h3>
            {radarItems.prensa.length === 0 ? (
              <div className="apoc-card">
                <p className="card-desc">
                  Sin notas de emergencia climática en el corte RSS actual. Consulta SENAMHI o INDECI
                  para reportes diarios.
                </p>
              </div>
            ) : (
              radarItems.prensa.map((item) => (
                <article key={item.id} className="apoc-card" style={{ marginBottom: "0.75rem" }}>
                  <div className="card-meta-row">
                    <span className="badge">{item.fuente || "PRENSA"}</span>
                    <span className="badge badge-gold">{item.fecha_iso || ""}</span>
                  </div>
                  <h4 className="card-title">{item.titulo}</h4>
                  <div className="card-actions">
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Leer reporte <ExternalLink size={13} />
                    </a>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "catalogo" && (
        <>
          <h3 style={{ color: "var(--text-title)" }}>💰 Presupuesto PP 0068 e Impacto Sectorial</h3>
          <div className="grid-2" style={{ marginBottom: "1.4rem" }}>
            {impactCards.map((c) => {
              const ficha = resolveFichaForItem(fichas, c.id, c.url);
              return (
                <article key={c.id} className="apoc-card card-accent-gold">
                  <div>
                    <div className="card-meta-row">
                      <span className="badge badge-gold">{c.eje}</span>
                      <span className="badge">{c.institucion}</span>
                    </div>
                    <h4 className="card-title" style={{ marginTop: "0.4rem" }}>
                      {c.titulo}
                    </h4>
                    <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                      {c.descripcion}
                    </p>
                  </div>
                  <div className="card-actions">
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      {c.btn_label || "Abrir plataforma"} <ExternalLink size={13} />
                    </a>
                    {ficha && (
                      <Link to={`/ficha/${ficha.id}?origen=fen`} className="btn-secondary">
                        <FileText size={13} /> Ficha técnica →
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <h3 style={{ color: "var(--text-title)" }}>
            🧭 Catálogo de Herramientas FEN ({filteredTools.length})
          </h3>

          <div className="filters-panel">
            <div className="filter-controls-row">
              <input
                type="text"
                className="input-field"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="🔎 Buscar plataforma (SENAMHI, ENFEN, NOAA, CamiYaku, SIGRID, ANA, PREVAED...)"
              />
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <button
                  type="button"
                  className={`filter-chip ${viewMode === "cards" ? "selected" : ""}`}
                  onClick={() => setViewMode("cards")}
                >
                  🗂️ Tarjetas
                </button>
                <button
                  type="button"
                  className={`filter-chip ${viewMode === "table" ? "selected" : ""}`}
                  onClick={() => setViewMode("table")}
                >
                  📋 Tabla
                </button>
              </div>
            </div>
            <div className="filter-chips-row">
              <strong style={{ fontSize: "0.78rem", marginRight: "0.3rem" }}>Categorías:</strong>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-chip ${selectedCats.includes(cat) ? "selected" : ""}`}
                  onClick={() => toggleCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {viewMode === "cards" ? (
            <div className="grid-cards">
              {filteredTools.map((tool) => {
                const ficha = resolveFichaForItem(fichas, tool.id, tool.url);
                return (
                  <article key={tool.id} className="apoc-card">
                    <div>
                      <div className="card-meta-row">
                        <span className="badge badge-blue">{tool.categoria}</span>
                        <span className="badge">{tool.frecuencia}</span>
                      </div>
                      <div className="card-inst" style={{ marginTop: "0.4rem" }}>
                        {tool.institucion}
                      </div>
                      <h4 className="card-title">{tool.nombre}</h4>
                      <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                        {tool.utilidad}
                      </p>
                    </div>
                    <div className="card-actions">
                      <a href={tool.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                        Abrir <ExternalLink size={13} />
                      </a>
                      {ficha && (
                        <Link to={`/ficha/${ficha.id}?origen=fen`} className="btn-secondary">
                          <FileText size={13} /> Ficha técnica →
                        </Link>
                      )}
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
                    <th>Herramienta / Plataforma</th>
                    <th>Institución</th>
                    <th>Categoría</th>
                    <th>Frecuencia</th>
                    <th>Utilidad</th>
                    <th>Enlace</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTools.map((tool) => (
                    <tr key={tool.id}>
                      <td>
                        <strong>{tool.nombre}</strong>
                      </td>
                      <td>{tool.institucion}</td>
                      <td>{tool.categoria}</td>
                      <td>{tool.frecuencia}</td>
                      <td>{tool.utilidad}</td>
                      <td>
                        <a href={tool.url} target="_blank" rel="noopener noreferrer">
                          Abrir ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
