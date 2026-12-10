import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Database,
  ExternalLink,
  Scale,
  Waves,
} from "lucide-react";
import type { ApocunaBundle, FeedItem } from "../types/apocuna";
import {
  cleanNewsSummary,
  formatEntityName,
  formatHumanDate,
} from "../lib/formatters";

interface Props {
  bundle: ApocunaBundle;
}

type NewsTab = "gestion" | "politicas_publicas" | "politica";

export const HomePage: React.FC<Props> = ({ bundle }) => {
  const [newsTab, setNewsTab] = useState<NewsTab>("politicas_publicas");
  const [visibleLimit, setVisibleLimit] = useState(6);

  const noticias = bundle.live_feeds?.noticias || [];
  const oficiales = bundle.live_feeds?.normas_oficiales || [];
  const fuentes = bundle.catalog?.fuentes || [];
  const cursos = bundle.catalog?.cursos || [];
  const becas = bundle.catalog?.becas || [];
  const eventos = bundle.catalog?.eventos || [];
  const oportunidadesTotal = cursos.length + becas.length + eventos.length;

  const latestNorms = useMemo(() => oficiales.slice(0, 3), [oficiales]);

  const groupedNews = useMemo(() => {
    const groups: Record<NewsTab, FeedItem[]> = {
      gestion: [],
      politicas_publicas: [],
      politica: [],
    };
    for (const item of noticias) {
      const cat = (item.categoria || "").toLowerCase();
      if (cat.includes("gest")) groups.gestion.push(item);
      else if (cat.includes("politicas") || cat.includes("políticas"))
        groups.politicas_publicas.push(item);
      else groups.politica.push(item);
    }
    return groups;
  }, [noticias]);

  const effectiveTab: NewsTab =
    groupedNews[newsTab].length > 0
      ? newsTab
      : groupedNews.politicas_publicas.length > 0
      ? "politicas_publicas"
      : groupedNews.gestion.length > 0
      ? "gestion"
      : "politica";

  const activeNews = groupedNews[effectiveTab];
  const visibleNews = activeNews.slice(0, visibleLimit);

  const handleTabChange = (next: NewsTab) => {
    setNewsTab(next);
    setVisibleLimit(6);
  };

  return (
    <div>
      <header className="page-header">
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>
        <h1 className="page-title">Apocuna Hub: Evidencia, Normativa y Datos Públicos</h1>
        <p className="page-lead">
          Observatorio abierto que articula el seguimiento diario de <strong>El Peruano</strong>,
          microdatos con ficha metodológica, políticas nacionales CEPLAN, vigilancia del Fenómeno El
          Niño y biblioteca académica aplicada.
        </p>

        <div className="metric-strip" aria-label="Resumen del catálogo activo">
          <Link to="/normas" className="metric-inline-link">
            <strong>{oficiales.length}</strong>
            <span>normas en seguimiento</span>
          </Link>
          <Link to="/datos" className="metric-inline-link">
            <strong>{fuentes.length}</strong>
            <span>fuentes con ficha técnica</span>
          </Link>
          <a href="#radar-noticias" className="metric-inline-link">
            <strong>{noticias.length}</strong>
            <span>noticias en radar</span>
          </a>
          <Link to="/escuela" className="metric-inline-link">
            <strong>{oportunidadesTotal}</strong>
            <span>cursos, becas y eventos</span>
          </Link>
        </div>
      </header>

      <section className="home-briefing-grid" aria-label="Briefing diario y accesos por tarea">
        <div id="edicion-diaria" className="spotlight-panel accent-gold">
          <div className="spotlight-body">
            <div className="card-meta-row">
              <span className="badge badge-gold">Edición diaria · El Peruano</span>
              <span className="badge badge-mono">{oficiales.length} fichas</span>
            </div>

            <h2 className="spotlight-title">Normas Legales clasificadas por Polity y Policy</h2>
            <p className="card-desc">
              Seguimiento automatizado del cuadernillo oficial con alineación a Políticas Nacionales
              CEPLAN, citas verificables y trazabilidad criptográfica.
            </p>

            {latestNorms.length > 0 && (
              <ul className="daily-norm-list" aria-label="Últimas normas indexadas">
                {latestNorms.map((n) => {
                  const isPolicy = (n.eje || "").toLowerCase() === "policy";
                  return (
                    <li key={n.id} className="daily-norm-item">
                      <Link to={`/norma/${n.id}`} className="daily-norm-link">
                        <div className="daily-norm-top">
                          <span className="daily-norm-num">
                            {n.tipo} {n.numero_raw || n.numero}
                          </span>
                          <div className="badge-group">
                            <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                              {isPolicy ? "Policy" : "Polity"}
                            </span>
                            {n.fecha_publicacion && (
                              <span className="badge badge-mono">
                                {formatHumanDate(n.fecha_publicacion)}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="card-inst">{formatEntityName(n.entidad)}</span>
                        {n.sumilla && <span className="daily-norm-sumilla">{n.sumilla}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="action-row">
              <Link to="/normas" className="btn-primary">
                Explorar Rastrea la Norma
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <a
                href="https://busquedas.elperuano.pe/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                Abrir El Peruano
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <aside id="acceso-tarea" className="task-rail-panel" aria-labelledby="task-rail-heading">
          <h2 id="task-rail-heading" className="task-rail-heading">
            Acceso por tarea
          </h2>
          <p className="card-footnote" style={{ margin: 0 }}>
            Ingresa directo al módulo según el insumo que necesitas para investigar o gestionar.
          </p>
          <div className="task-list">
            <Link to="/datos" className="task-link-row">
              <span className="task-link-left">
                <Database size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Descargar microdatos con ficha</span>
                  <span className="task-link-sub">
                    ENAHO, ESCALE, MEF, CEPLAN y guías de acceso paso a paso
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/fen" className="task-link-row">
              <span className="task-link-left">
                <Waves size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Monitorear Fenómeno El Niño</span>
                  <span className="task-link-sub">
                    GOES-19, ENFEN, SIGRID, CAMI Yaku y presupuesto PP 0068
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/biblioteca" className="task-link-row">
              <span className="task-link-left">
                <BookOpen size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Leer ensayos y revistas arbitradas</span>
                  <span className="task-link-sub">
                    Maquetas interactivas propias, revistas LatAm y congresos
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/escuela" className="task-link-row">
              <span className="task-link-left">
                <Scale size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Formación pública y Sistemas LOPE</span>
                  <span className="task-link-sub">
                    Cursos abiertos (ENAP, MIT, BID), becas y 11 sistemas rectores
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </section>

      <section id="radar-noticias" aria-labelledby="radar-heading">
        <div className="section-head-bar">
          <div>
            <h2 id="radar-heading" className="section-heading">
              Radar de Noticias y Coyuntura
            </h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Selección temática con apertura directa en pestaña nueva para lectura en paralelo.
            </p>
          </div>
        </div>

        <div className="tabs-toolbar">
          <div className="tabs-bar" role="tablist" aria-label="Categorías del radar de noticias">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "politicas_publicas"}
              className={`tab-btn ${effectiveTab === "politicas_publicas" ? "active" : ""}`}
              onClick={() => handleTabChange("politicas_publicas")}
            >
              <span>Políticas Públicas</span>
              <span className="tab-count">{groupedNews.politicas_publicas.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "gestion"}
              className={`tab-btn ${effectiveTab === "gestion" ? "active" : ""}`}
              onClick={() => handleTabChange("gestion")}
            >
              <span>Gestión Pública</span>
              <span className="tab-count">{groupedNews.gestion.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "politica"}
              className={`tab-btn ${effectiveTab === "politica" ? "active" : ""}`}
              onClick={() => handleTabChange("politica")}
            >
              <span>Gobernabilidad</span>
              <span className="tab-count">{groupedNews.politica.length}</span>
            </button>
          </div>
        </div>

        <div className="grid-3">
          {visibleNews.map((n) => {
            const summary = cleanNewsSummary(n.titulo, n.resumen);
            return (
              <article key={n.id} className="apoc-card apoc-card--interactive">
                <div className="card-meta-row">
                  <span className="badge">{n.fuente || "Prensa"}</span>
                  {n.fecha_iso && (
                    <span className="badge badge-mono">{formatHumanDate(n.fecha_iso)}</span>
                  )}
                </div>
                <h3 className="card-title">{n.titulo}</h3>
                {summary && <p className="card-desc">{summary}</p>}
                <div className="card-actions">
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-quiet"
                  >
                    Leer en fuente
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {activeNews.length > visibleLimit && (
          <div className="pagination-bar">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setVisibleLimit((prev) => prev + 9)}
            >
              Mostrar más noticias ({activeNews.length - visibleLimit} restantes)
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
