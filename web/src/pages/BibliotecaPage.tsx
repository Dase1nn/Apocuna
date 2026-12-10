import React, { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ExternalLink, RotateCcw } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";
import {
  formatHumanDate,
  isImplausibleFutureDate,
  stripMarkdown,
  truncateWords,
} from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";

interface Props {
  bundle: ApocunaBundle;
}

const RUBIK_KENE_TILES: Array<{ tone: string; label: string }> = [
  { tone: "blue", label: "N" },
  { tone: "gold", label: "R" },
  { tone: "pink", label: "L" },
  { tone: "green", label: "A" },
  { tone: "center", label: "3×3" },
  { tone: "blue", label: "E" },
  { tone: "pink", label: "S" },
  { tone: "green", label: "I" },
  { tone: "gold", label: "T" },
];

const RubikKeneVisual: React.FC = () => (
  <div
    className="rubik-visual"
    role="img"
    aria-label="Diagrama visual Cubo de Rubik y Gobernanza Territorial multinivel"
  >
    <div className="rubik-grid" aria-hidden="true">
      {RUBIK_KENE_TILES.map((tile, idx) => (
        <div key={idx} className={`rubik-tile rubik-tile--${tile.tone}`}>
          {tile.label}
        </div>
      ))}
    </div>
    <div className="rubik-meta">
      <div className="rubik-meta-head">Modelo 3×3×3 · Simulación interactiva</div>
      <div>
        <strong>Niveles:</strong> Nacional, Regional y Local
      </div>
      <div>
        <strong>Ejes:</strong> Institucional, Económico, Ambiental y Espacial
      </div>
      <div>
        <strong>Enfoque:</strong> SINAPLAN, LOPE y descentralización
      </div>
    </div>
  </div>
);

export const BibliotecaPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Notas y Ensayos propios lideran por defecto
  const tab = (searchParams.get("tab") as "notas" | "revistas" | "congresos") || "notas";
  const qRev = searchParams.get("q") || "";
  const alcance = (searchParams.get("alcance") as "Todos" | "Perú" | "LatAm") || "Todos";

  const revistas = bundle.catalog?.revistas_gestion?.revistas || [];
  const papers = bundle.catalog?.revistas_gestion?.papers_ensayos || [];
  const memorias = bundle.catalog?.revistas_gestion?.memorias_congresos || [];
  const rawAcademico = bundle.live_feeds?.academico || [];
  const eventos = bundle.catalog?.eventos || [];
  const notas = bundle.notas || [];

  const academico = useMemo(
    () => rawAcademico.filter((a) => !isImplausibleFutureDate(a.fecha_iso)),
    [rawAcademico]
  );

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const filteredRevistas = useMemo(() => {
    const qNorm = normalizeText(qRev);
    return revistas.filter((r) => {
      if (alcance === "Perú" && !normalizeText(r.pais_alcance).includes("peru")) return false;
      if (alcance === "LatAm" && normalizeText(r.pais_alcance) === "peru") return false;
      if (qNorm) {
        const blob = normalizeText(
          `${r.titulo} ${r.institucion} ${r.pais_alcance} ${r.descripcion}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [revistas, qRev, alcance]);

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Biblioteca, Notas y Revistas</h1>
        <p className="page-lead">
          Ensayos propios con maquetas interactivas de Apocuna, revistas arbitradas en ciencia
          política y gestión pública de Perú y Latinoamérica, y actas de congresos.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones de Biblioteca">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "notas"}
            className={`tab-btn ${tab === "notas" ? "active" : ""}`}
            onClick={() => updateParam("tab", "notas")}
          >
            <span>Notas y Ensayos</span>
            <span className="tab-count">{notas.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "revistas"}
            className={`tab-btn ${tab === "revistas" ? "active" : ""}`}
            onClick={() => updateParam("tab", "revistas")}
          >
            <span>Revistas y Papers</span>
            <span className="tab-count">{revistas.length + papers.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "congresos"}
            className={`tab-btn ${tab === "congresos" ? "active" : ""}`}
            onClick={() => updateParam("tab", "congresos")}
          >
            <span>Congresos y Memorias</span>
            <span className="tab-count">{memorias.length + eventos.length}</span>
          </button>
        </div>
      </div>

      {tab === "notas" && (
        <div className="grid-2">
          {notas.map((nota) => {
            const cleanExcerpt = truncateWords(stripMarkdown(nota.resumen), 210);
            return (
              <article key={nota.id} className="apoc-card apoc-card--interactive accent-pink">
                <div className="card-meta-row">
                  <span className="badge badge-pink">{nota.tipo}</span>
                  <span className="badge badge-mono">{formatHumanDate(nota.fecha)}</span>
                </div>

                {nota.imagen ? (
                  <div className="preview-frame">
                    {(() => {
                      const trimmed = nota.imagen.trim();
                      const isExt = /^https?:\/\//i.test(trimmed);
                      const clean = isExt ? trimmed : `/${trimmed.replace(/^\/+/, "")}`;
                      const webpMatch = !isExt && clean.match(/^(.*)\.(gif|png|jpe?g)$/i);
                      if (webpMatch) {
                        const base = webpMatch[1];
                        return (
                          <img
                            src={`${base}_480.webp`}
                            srcSet={`${base}_480.webp 480w, ${base}_960.webp 960w`}
                            sizes="(max-width: 640px) 92vw, 540px"
                            alt={nota.titulo}
                            width={640}
                            height={360}
                            decoding="async"
                            loading="lazy"
                            className="preview-img"
                          />
                        );
                      }
                      return (
                        <img
                          src={clean}
                          alt={nota.titulo}
                          width={640}
                          height={360}
                          decoding="async"
                          loading="lazy"
                          className="preview-img"
                        />
                      );
                    })()}
                  </div>
                ) : nota.id === "gobernanza_rubik" ? (
                  <RubikKeneVisual />
                ) : null}

                <h2 className="card-title card-title-editorial">{nota.titulo}</h2>
                <p className="card-desc">{cleanExcerpt}</p>

                <div className="card-actions">
                  <Link to={`/nota/${nota.id}`} className="btn-primary">
                    {nota.tipo === "PRESENTACIÓN INTERACTIVA"
                      ? "Abrir ensayo y presentación"
                      : "Leer ensayo y maqueta"}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "revistas" && (
        <>
          <section aria-labelledby="revistas-heading">
            <h2 id="revistas-heading" className="section-heading">
              Revistas de Gestión y Política Pública ({filteredRevistas.length})
            </h2>
            <p className="section-sub">
              Publicaciones arbitradas de referencia en Perú, América Latina e Iberoamérica.
            </p>

            <div className="filters-panel">
              <div className="filter-controls-row">
                <div className="field-group">
                  <label htmlFor="revistas-search-input" className="field-label">
                    Buscar revista o institución
                  </label>
                  <input
                    id="revistas-search-input"
                    type="search"
                    className="input-field"
                    value={qRev}
                    onChange={(e) => updateParam("q", e.target.value)}
                    placeholder="Saber Servir, CLAD, CIDE, PUCP…"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="revistas-alcance-select" className="field-label">
                    Alcance geográfico
                  </label>
                  <select
                    id="revistas-alcance-select"
                    className="select-field"
                    value={alcance}
                    onChange={(e) =>
                      updateParam("alcance", e.target.value === "Todos" ? "" : e.target.value)
                    }
                  >
                    <option value="Todos">Todos los alcances</option>
                    <option value="Perú">Solo Perú</option>
                    <option value="LatAm">Latinoamérica e Internacional</option>
                  </select>
                </div>
                {(qRev || alcance !== "Todos") && (
                  <div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSearchParams({ tab: "revistas" }, { replace: true })}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Limpiar filtros
                    </button>
                  </div>
                )}
              </div>
            </div>

            {filteredRevistas.length === 0 ? (
              <EmptyFilterState
                title="No encontramos revistas con ese filtro"
                onReset={() => setSearchParams({ tab: "revistas" }, { replace: true })}
              />
            ) : (
              <div className="grid-cards">
                {filteredRevistas.map((r) => (
                  <article key={r.id} className="apoc-card apoc-card--interactive accent-green">
                    <div className="card-meta-row">
                      <span className="badge">{r.tipo}</span>
                      <span className="badge badge-green">{r.frecuencia}</span>
                    </div>
                    <div className="card-inst">
                      {r.institucion} · {r.pais_alcance}
                    </div>
                    <h3 className="card-title">{r.titulo}</h3>
                    <p className="card-desc">{r.descripcion}</p>
                    <div className="card-actions">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Ir a la revista
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="papers-heading" style={{ marginTop: "2.25rem" }}>
            <h2 id="papers-heading" className="section-heading">
              Papers y Ensayos Destacados ({papers.length})
            </h2>
            <div className="grid-cards">
              {papers.map((p) => (
                <article key={p.id} className="apoc-card apoc-card--interactive accent-gold">
                  <div className="card-meta-row">
                    <span className="badge">{p.tipo}</span>
                    <span className="badge badge-blue">{p.ambito}</span>
                  </div>
                  <div className="card-inst">
                    {p.revista} ({p.anio})
                  </div>
                  <h3 className="card-title">{p.titulo}</h3>
                  <p className="card-desc">{p.resumen}</p>
                  <div className="card-actions">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Leer artículo
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {academico.length > 0 && (
            <section aria-labelledby="openalex-heading" style={{ marginTop: "2.25rem" }}>
              <h2 id="openalex-heading" className="section-heading">
                Radar Académico Automatizado (OpenAlex)
              </h2>
              <p className="section-sub">
                Indexación reciente de artículos abiertos vinculados a gestión y políticas en el
                Perú.
              </p>
              <div className="grid-cards">
                {academico.slice(0, 6).map((a) => {
                  const sourceLabel =
                    a.autores ||
                    (a.fuente && a.fuente.toLowerCase() !== "openalex" ? a.fuente : "");
                  return (
                    <article key={a.id} className="apoc-card apoc-card--interactive">
                      <div className="card-meta-row">
                        <span className="badge badge-blue">OpenAlex</span>
                        {a.fecha_iso && (
                          <span className="badge badge-mono">{formatHumanDate(a.fecha_iso)}</span>
                        )}
                      </div>
                      {sourceLabel && <div className="card-inst">{sourceLabel}</div>}
                      <h3 className="card-title">{a.titulo}</h3>
                      <div className="card-actions">
                        <a
                          href={a.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Leer paper
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {tab === "congresos" && (
        <div className="grid-2">
          <section>
            <h2 className="section-heading">Memorias de Congresos ({memorias.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {memorias.map((m) => (
                <article key={m.id} className="apoc-card apoc-card--interactive accent-blue">
                  <div className="card-meta-row">
                    <span className="badge">{m.tipo}</span>
                    <span className="badge badge-gold">{m.alcance}</span>
                  </div>
                  <div className="card-inst">{m.institucion}</div>
                  <h3 className="card-title">{m.titulo}</h3>
                  <p className="card-desc">{m.descripcion}</p>
                  <div className="card-actions">
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Consultar memorias
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2 className="section-heading">Congresos y Convocatorias ({eventos.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {eventos.map((ev) => (
                <article key={ev.id} className="apoc-card apoc-card--interactive accent-green">
                  <div className="card-meta-row">
                    <span className="badge badge-green">{ev.tipo}</span>
                    {ev.fecha_limite && (
                      <span className="badge badge-mono">{ev.fecha_limite}</span>
                    )}
                  </div>
                  <h3 className="card-title">{ev.titulo}</h3>
                  <p className="card-desc">{ev.descripcion}</p>
                  <div className="card-actions">
                    <a
                      href={ev.enlace}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Ver convocatoria
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
