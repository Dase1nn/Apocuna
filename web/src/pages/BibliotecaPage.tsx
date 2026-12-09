import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";

interface Props {
  bundle: ApocunaBundle;
}

const RUBIK_KENE_TILES: Array<{ bg: string; label: string; isCenter?: boolean }> = [
  { bg: "var(--kene-blue)", label: "N" },
  { bg: "var(--kene-gold)", label: "R" },
  { bg: "var(--kene-pink)", label: "L" },
  { bg: "var(--kene-green)", label: "A" },
  { bg: "var(--kene-paper)", label: "3×3", isCenter: true },
  { bg: "var(--kene-blue)", label: "E" },
  { bg: "var(--kene-pink)", label: "S" },
  { bg: "var(--kene-green)", label: "I" },
  { bg: "var(--kene-gold)", label: "T" },
];

const RubikKeneHeader: React.FC = () => (
  <div
    className="preview-img"
    style={{
      margin: "0.65rem 0",
      minHeight: "200px",
      background: "var(--surface-elevated)",
      padding: "0.9rem 1.05rem",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      gap: "0.75rem",
    }}
    aria-label="Diagrama visual Cubo de Rubik y Gobernanza Territorial"
  >
    <div className="kene-strip" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>

    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        flexWrap: "wrap",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 42px)",
          gridTemplateRows: "repeat(3, 42px)",
          gap: "4px",
          padding: "5px",
          background: "var(--kene-ink)",
          border: "2px solid var(--surface-border)",
          boxShadow: "4px 4px 0px var(--kene-ink)",
          flexShrink: 0,
        }}
      >
        {RUBIK_KENE_TILES.map((tile, idx) => (
          <div
            key={idx}
            style={{
              background: tile.bg,
              color: tile.isCenter ? "var(--kene-ink)" : "#171B18",
              border: tile.isCenter ? "2px solid var(--kene-ink)" : "1px solid rgba(23,27,24,0.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-mono)",
              fontSize: tile.isCenter ? "0.72rem" : "0.75rem",
              fontWeight: 800,
              letterSpacing: "0.02em",
            }}
          >
            {tile.label}
          </div>
        ))}
      </div>

      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            fontWeight: 700,
            color: "var(--text-accent)",
            letterSpacing: "0.05em",
            marginBottom: "0.3rem",
          }}
        >
          MODELO 3×3×3 · ARQUITECTURA MULTINIVEL
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.32rem",
            fontSize: "0.78rem",
            color: "var(--text-body)",
          }}
        >
          <div>
            <strong>Niveles:</strong> Nacional · Regional · Local
          </div>
          <div>
            <strong>Ejes:</strong> Institucional · Económico · Ambiental · Espacial
          </div>
          <div>
            <strong>Mecánica:</strong> Centros fijos y conmutadores
          </div>
        </div>
      </div>
    </div>

    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontFamily: "var(--font-mono)",
        fontSize: "0.68rem",
        color: "var(--text-muted)",
        borderTop: "1px dashed var(--surface-border-muted)",
        paddingTop: "0.4rem",
      }}
    >
      <span>SIMULACIÓN 3D EN VIVO</span>
      <span>SINAPLAN · LOPE · DESCENTRALIZACIÓN</span>
    </div>
  </div>
);

export const BibliotecaPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [qRev, setQRev] = useState("");
  const [alcance, setAlcance] = useState<"Todos" | "Perú" | "LatAm">("Todos");

  const tab = (searchParams.get("tab") as "revistas" | "notas" | "congresos") || "revistas";

  const revistas = bundle.catalog?.revistas_gestion?.revistas || [];
  const papers = bundle.catalog?.revistas_gestion?.papers_ensayos || [];
  const memorias = bundle.catalog?.revistas_gestion?.memorias_congresos || [];
  const academico = bundle.live_feeds?.academico || [];
  const eventos = bundle.catalog?.eventos || [];
  const alertas = bundle.live_feeds?.eventos_alertas || [];
  const notas = bundle.notas || [];

  const updateTab = (t: string) => setSearchParams({ tab: t }, { replace: true });

  const filteredRevistas = useMemo(() => {
    const qNorm = normalizeText(qRev);
    return revistas.filter((r) => {
      if (alcance === "Perú" && !normalizeText(r.pais_alcance).includes("peru")) return false;
      if (alcance === "LatAm" && normalizeText(r.pais_alcance) === "peru") return false;
      if (qNorm) {
        const blob = normalizeText(`${r.titulo} ${r.institucion} ${r.pais_alcance} ${r.descripcion}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [revistas, qRev, alcance]);

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-kicker">PRODUCCIÓN ACADÉMICA Y ENSAYOS PROPIOS</div>
          <h1 className="hero-title">📚 Biblioteca, Notas y Revistas</h1>
          <p className="hero-subtitle">
            Ensayos interactivos propios, revistas arbitradas en gestión pública, radar OpenAlex y
            memorias de congresos.
          </p>
        </div>
      </section>

      <div className="grid-4" style={{ marginBottom: "1rem" }}>
        <button type="button" className="kpi-card card-accent-blue" onClick={() => updateTab("notas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{notas.length}</div>
          <div className="kpi-label">📝 Notas y Ensayos</div>
          <div className="kpi-sub">Con maquetas interactivas</div>
        </button>
        <button type="button" className="kpi-card card-accent-green" onClick={() => updateTab("revistas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{revistas.length}</div>
          <div className="kpi-label">📰 Revistas</div>
          <div className="kpi-sub">Perú y Latinoamérica</div>
        </button>
        <button type="button" className="kpi-card card-accent-gold" onClick={() => updateTab("revistas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{papers.length + academico.length}</div>
          <div className="kpi-label">📄 Papers</div>
          <div className="kpi-sub">Curados y OpenAlex</div>
        </button>
        <button type="button" className="kpi-card card-accent-pink" onClick={() => updateTab("congresos")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{memorias.length + eventos.length}</div>
          <div className="kpi-label">🏛️ Congresos</div>
          <div className="kpi-sub">Actas y convocatorias</div>
        </button>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "revistas" ? "active" : ""}`}
          onClick={() => updateTab("revistas")}
        >
          📰 Revistas y Papers ({revistas.length + papers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "notas" ? "active" : ""}`}
          onClick={() => updateTab("notas")}
        >
          📝 Notas y Ensayos ({notas.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "congresos" ? "active" : ""}`}
          onClick={() => updateTab("congresos")}
        >
          🏛️ Congresos y Memorias ({memorias.length + eventos.length})
        </button>
      </div>

      {tab === "revistas" && (
        <>
          {academico.length > 0 && (
            <section style={{ marginBottom: "1.4rem" }}>
              <h3 style={{ color: "var(--text-title)" }}>🔬 Radar Académico Reciente (OpenAlex)</h3>
              <div className="grid-cards">
                {academico.slice(0, 6).map((a) => (
                  <article key={a.id} className="apoc-card card-accent-blue">
                    <div>
                      <div className="card-meta-row">
                        <span className="badge badge-blue">OPENALEX</span>
                        <span className="badge">{a.fecha_iso || ""}</span>
                      </div>
                      <div className="card-inst" style={{ marginTop: "0.35rem" }}>
                        {a.fuente || a.autores || "Publicación"}
                      </div>
                      <h4 className="card-title">{a.titulo}</h4>
                    </div>
                    <div className="card-actions">
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                        Leer paper <ExternalLink size={13} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <h3 style={{ color: "var(--text-title)" }}>
            📰 Revistas de Gestión y Política Pública ({filteredRevistas.length})
          </h3>
          <div className="filters-panel">
            <div className="filter-controls-row">
              <input
                type="text"
                className="input-field"
                value={qRev}
                onChange={(e) => setQRev(e.target.value)}
                placeholder="🔎 Buscar revista o país (Saber Servir, CLAD, CIDE, PUCP...)"
              />
              <select
                className="select-field"
                value={alcance}
                onChange={(e) => setAlcance(e.target.value as "Todos" | "Perú" | "LatAm")}
              >
                <option value="Todos">Todos los alcances</option>
                <option value="Perú">Solo Perú</option>
                <option value="LatAm">Latinoamérica / Internacional</option>
              </select>
            </div>
          </div>

          <div className="grid-cards" style={{ marginBottom: "1.5rem" }}>
            {filteredRevistas.map((r) => (
              <article key={r.id} className="apoc-card card-accent-green">
                <div>
                  <div className="card-meta-row">
                    <span className="badge">{r.tipo}</span>
                    <span className="badge badge-green">{r.frecuencia}</span>
                  </div>
                  <div className="card-inst" style={{ marginTop: "0.4rem" }}>
                    {r.institucion} • {r.pais_alcance}
                  </div>
                  <h4 className="card-title">{r.titulo}</h4>
                  <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                    {r.descripcion}
                  </p>
                </div>
                <div className="card-actions">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Ir a la revista <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <h3 style={{ color: "var(--text-title)" }}>
            📄 Papers y Ensayos Destacados ({papers.length})
          </h3>
          <div className="grid-cards">
            {papers.map((p) => (
              <article key={p.id} className="apoc-card card-accent-gold">
                <div>
                  <div className="card-meta-row">
                    <span className="badge">{p.tipo}</span>
                    <span className="badge badge-blue">{p.ambito}</span>
                  </div>
                  <div className="card-inst" style={{ marginTop: "0.4rem" }}>
                    {p.revista} ({p.anio})
                  </div>
                  <h4 className="card-title">{p.titulo}</h4>
                  <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                    {p.resumen}
                  </p>
                </div>
                <div className="card-actions">
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Leer artículo <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {tab === "notas" && (
        <div className="grid-2">
          {notas.map((nota) => (
            <article key={nota.id} className="apoc-card card-accent-pink">
              <div>
                <div className="card-meta-row">
                  <span className="badge badge-pink">{nota.tipo}</span>
                  <span className="badge">{nota.fecha}</span>
                </div>
                {nota.imagen ? (
                  <img
                    src={
                      /^https?:\/\//i.test(nota.imagen.trim())
                        ? nota.imagen.trim()
                        : `/${nota.imagen.replace(/^\/+/, "")}`
                    }
                    alt={nota.titulo}
                    className="preview-img"
                    style={{ margin: "0.65rem 0", maxHeight: "240px", objectFit: "cover" }}
                  />
                ) : nota.id === "gobernanza_rubik" ? (
                  <RubikKeneHeader />
                ) : null}
                <h3 className="card-title">{nota.titulo}</h3>
                <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                  {nota.resumen}…
                </p>
              </div>
              <div className="card-actions">
                <Link to={`/nota/${nota.id}`} className="btn-primary">
                  {nota.tipo === "PRESENTACIÓN INTERACTIVA"
                    ? "📖 Leer ensayo y abrir presentación interactiva →"
                    : "📖 Leer ensayo y abrir maqueta interactiva →"}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "congresos" && (
        <div className="grid-2">
          <div>
            <h3 style={{ color: "var(--text-title)" }}>🏛️ Memorias de Congresos ({memorias.length})</h3>
            {memorias.map((m) => (
              <article key={m.id} className="apoc-card card-accent-blue" style={{ marginBottom: "0.75rem" }}>
                <div className="card-meta-row">
                  <span className="badge">{m.tipo}</span>
                  <span className="badge badge-gold">{m.alcance}</span>
                </div>
                <div className="card-inst">{m.institucion}</div>
                <h4 className="card-title">{m.titulo}</h4>
                <p className="card-desc">{m.descripcion}</p>
                <div className="card-actions">
                  <a href={m.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Consultar memorias <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div>
            <h3 style={{ color: "var(--text-title)" }}>
              📅 Congresos y Convocatorias ({eventos.length + alertas.length})
            </h3>
            {eventos.map((ev) => (
              <article key={ev.id} className="apoc-card card-accent-green" style={{ marginBottom: "0.75rem" }}>
                <div className="card-meta-row">
                  <span className="badge badge-green">{ev.tipo}</span>
                  <span className="badge">{ev.fecha_limite}</span>
                </div>
                <h4 className="card-title">{ev.titulo}</h4>
                <p className="card-desc">{ev.descripcion}</p>
                <div className="card-actions">
                  <a href={ev.enlace} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Ver convocatoria <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
