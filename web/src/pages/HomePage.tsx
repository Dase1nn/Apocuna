import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search } from "lucide-react";
import type { ApocunaBundle, FeedItem } from "../types/apocuna";

interface Props {
  bundle: ApocunaBundle;
}

export const HomePage: React.FC<Props> = ({ bundle }) => {
  const [newsTab, setNewsTab] = useState<"gestion" | "politicas_publicas" | "politica">("gestion");

  const counts = bundle.meta?.counts || {};
  const noticias = bundle.live_feeds?.noticias || [];
  const oportunidadesTotal =
    (counts.cursos || 0) + (counts.becas || 0) + (counts.eventos || 0);

  const groupedNews = useMemo(() => {
    const groups: Record<"gestion" | "politicas_publicas" | "politica", FeedItem[]> = {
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

  const activeNews = groupedNews[newsTab];

  return (
    <div>
      <section className="hero-banner">
        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="hero-banner-inner">
          <div className="hero-kicker">PERÚ • PUBLIC POLICY &amp; GOVERNANCE HUB</div>
          <h1 className="hero-title">Apocuna Hub: Evidencia, Normativa y Datos Públicos</h1>
          <p className="hero-subtitle">
            Plataforma abierta que articula el seguimiento diario de <strong>El Peruano</strong>,
            microdatos con ficha técnica metodológica, políticas nacionales CEPLAN, vigilancia del
            Fenómeno El Niño y biblioteca académica aplicada.
          </p>
        </div>
      </section>

      <section className="grid-4" style={{ marginBottom: "1.25rem" }}>
        <div className="apoc-card card-accent-blue">
          <div>
            <span className="badge badge-blue">⚖️ NORMATIVA DIARIA</span>
            <h3 className="card-title" style={{ marginTop: "0.5rem" }}>
              Rastrea la Norma
            </h3>
            <p className="card-desc">El Peruano clasificado por Polity y Policy.</p>
          </div>
          <div className="card-actions">
            <Link to="/normas" className="btn-primary">
              Ir a Normas →
            </Link>
          </div>
        </div>

        <div className="apoc-card card-accent-green">
          <div>
            <span className="badge badge-green">📊 BASES Y CEPLAN</span>
            <h3 className="card-title" style={{ marginTop: "0.5rem" }}>
              Políticas y Datos
            </h3>
            <p className="card-desc">Microdatos con ficha, CEPLAN y evaluaciones.</p>
          </div>
          <div className="card-actions">
            <Link to="/datos" className="btn-primary">
              Explorar Datos →
            </Link>
          </div>
        </div>

        <div className="apoc-card card-accent-gold">
          <div>
            <span className="badge badge-gold">🌊 RIESGO CLIMÁTICO</span>
            <h3 className="card-title" style={{ marginTop: "0.5rem" }}>
              Monitoreo El Niño
            </h3>
            <p className="card-desc">Visores satelitales, radar y PP 0068 PREVAED.</p>
          </div>
          <div className="card-actions">
            <Link to="/fen" className="btn-primary">
              Abrir Visores →
            </Link>
          </div>
        </div>

        <div className="apoc-card card-accent-pink">
          <div>
            <span className="badge badge-pink">📚 REVISTAS Y ESCUELA</span>
            <h3 className="card-title" style={{ marginTop: "0.5rem" }}>
              Biblioteca y Becas
            </h3>
            <p className="card-desc">Notas, revistas LatAm, cursos y sistemas LOPE.</p>
          </div>
          <div className="card-actions">
            <Link to="/biblioteca" className="btn-primary">
              Ir a Biblioteca →
            </Link>
          </div>
        </div>
      </section>

      <section className="grid-2" style={{ marginBottom: "1.4rem", alignItems: "stretch" }}>
        <div className="grid-2">
          <a href="#radar-noticias" className="kpi-card card-accent-blue">
            <div className="kpi-val">{counts.noticias || 0}</div>
            <div className="kpi-label">📰 Noticias en Radar</div>
            <div className="kpi-sub">Gestión, Políticas y Coyuntura</div>
          </a>
          <Link to="/normas" className="kpi-card card-accent-green">
            <div className="kpi-val">{counts.normas_oficiales || counts.normas_prensa || 0}</div>
            <div className="kpi-label">⚖️ Normas en Seguimiento</div>
            <div className="kpi-sub">Radar regulatorio diario</div>
          </Link>
          <Link to="/datos" className="kpi-card card-accent-gold">
            <div className="kpi-val">{counts.fuentes || 0}</div>
            <div className="kpi-label">🗄️ Fuentes con Ficha</div>
            <div className="kpi-sub">{counts.evaluaciones || 27} evaluaciones públicas</div>
          </Link>
          <Link to="/escuela" className="kpi-card card-accent-pink">
            <div className="kpi-val">{oportunidadesTotal}</div>
            <div className="kpi-label">🎓 Cursos, Becas y Eventos</div>
            <div className="kpi-sub">Sync: {bundle.meta?.last_sync || "Al día"}</div>
          </Link>
        </div>

        <div className="apoc-card card-accent-gold">
          <div>
            <div className="card-meta-row">
              <span className="badge badge-gold">BOLETÍN MATUTINO OFICIAL</span>
              <span className="badge">EL PERUANO</span>
            </div>
            <h3 className="card-title" style={{ marginTop: "0.5rem", fontSize: "1.2rem" }}>
              Edición Diaria de Normas Legales y Trazabilidad IA
            </h3>
            <p className="card-desc" style={{ marginTop: "0.4rem" }}>
              Consulta directa del cuadernillo oficial de Normas Legales de <em>El Peruano</em>,
              clasificadas automáticamente por ejes <strong>Polity</strong> y <strong>Policy</strong> con
              verificación criptográfica SHA-256 y fichas analíticas.
            </p>
          </div>
          <div className="card-actions">
            <a
              href="https://busquedas.elperuano.pe/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Abrir El Peruano <ExternalLink size={14} />
            </a>
            <Link to="/normas" className="btn-secondary">
              <Search size={14} /> Analiza la norma →
            </Link>
          </div>
        </div>
      </section>

      <section id="radar-noticias">
        <h2 style={{ color: "var(--text-title)", marginBottom: "0.25rem" }}>
          📰 Radar de Noticias y Análisis
        </h2>
        <p style={{ color: "var(--text-muted)", marginTop: 0 }}>
          Cada tarjeta permite abrir la nota original en una pestaña nueva para explorar en paralelo.
        </p>

        <div className="tabs-bar">
          <button
            type="button"
            className={`tab-btn ${newsTab === "gestion" ? "active" : ""}`}
            onClick={() => setNewsTab("gestion")}
          >
            📁 Gestión Pública ({groupedNews.gestion.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${newsTab === "politicas_publicas" ? "active" : ""}`}
            onClick={() => setNewsTab("politicas_publicas")}
          >
            📊 Políticas Públicas ({groupedNews.politicas_publicas.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${newsTab === "politica" ? "active" : ""}`}
            onClick={() => setNewsTab("politica")}
          >
            🏛️ Gobernabilidad ({groupedNews.politica.length})
          </button>
        </div>

        <div className="grid-cards">
          {activeNews.map((n) => (
            <article key={n.id} className="apoc-card">
              <div>
                <div className="card-meta-row">
                  <span className="badge">{n.fuente || "PRENSA"}</span>
                  <span className="badge badge-blue">{n.fecha_iso || "Reciente"}</span>
                </div>
                <h4 className="card-title" style={{ marginTop: "0.45rem" }}>
                  {n.titulo}
                </h4>
                {n.resumen && (
                  <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                    {n.resumen.slice(0, 175)}
                    {n.resumen.length > 175 ? "…" : ""}
                  </p>
                )}
              </div>
              <div className="card-actions">
                <a
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  Abrir en pestaña nueva <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
