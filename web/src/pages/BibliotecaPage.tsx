import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronDown, ChevronUp, Clock, ExternalLink, RotateCcw } from "lucide-react";
import type { ApocunaBundle, NotaEnsayo } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";
import {
  formatHumanDate,
  isImplausibleFutureDate,
  stripMarkdown,
  truncateWords,
} from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";

type NotaExtended = NotaEnsayo & {
  lectura_min?: number;
  palabras?: number;
};

function getNotaReadingStats(nota: NotaExtended): { lecturaMin: number; palabras: number } {
  const rawWords = stripMarkdown(nota.contenido_md || nota.resumen || "")
    .split(/\s+/)
    .filter(Boolean).length;
  const palabras = typeof nota.palabras === "number" && nota.palabras > 0 ? nota.palabras : rawWords;
  const lecturaMin =
    typeof nota.lectura_min === "number" && nota.lectura_min > 0
      ? nota.lectura_min
      : Math.max(1, Math.round(palabras / 220));
  return { lecturaMin, palabras };
}

function isContinuousDeadline(raw?: string): boolean {
  const s = (raw || "").toLowerCase();
  return s.includes("continua") || s.includes("permanente");
}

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
  const [showAllAcademico, setShowAllAcademico] = useState(false);

  // Notas y Ensayos propios lideran por defecto
  const tab = (searchParams.get("tab") as "notas" | "revistas" | "congresos") || "notas";
  const qRev = searchParams.get("q") || "";
  const alcance = (searchParams.get("alcance") as "Todos" | "Perú" | "LatAm") || "Todos";
  const qEv = searchParams.get("q_ev") || "";
  const tipoEv = searchParams.get("tipo_ev") || "Todos";

  const revistas = bundle.catalog?.revistas_gestion?.revistas || [];
  const papers = bundle.catalog?.revistas_gestion?.papers_ensayos || [];
  const memorias = bundle.catalog?.revistas_gestion?.memorias_congresos || [];
  const rawAcademico = bundle.live_feeds?.academico || [];
  const rawEventosAlertas = bundle.live_feeds?.eventos_alertas || [];
  const eventos = bundle.catalog?.eventos || [];
  const notas = (bundle.notas || []) as NotaExtended[];

  const academico = useMemo(
    () => rawAcademico.filter((a) => !isImplausibleFutureDate(a.fecha_iso)),
    [rawAcademico]
  );

  const eventosAlertas = useMemo(
    () => rawEventosAlertas.filter((a) => !isImplausibleFutureDate(a.fecha_iso)),
    [rawEventosAlertas]
  );

  const eventoTipos = useMemo(
    () => [
      "Todos",
      ...Array.from(new Set(["congreso", "revista", ...eventos.map((e) => e.tipo).filter(Boolean)])),
    ],
    [eventos]
  );

  const filteredEventos = useMemo(() => {
    const qNorm = normalizeText(qEv);
    return eventos.filter((ev) => {
      if (tipoEv !== "Todos" && normalizeText(ev.tipo) !== normalizeText(tipoEv)) return false;
      if (qNorm) {
        const blob = normalizeText(`${ev.titulo} ${ev.tematica} ${ev.descripcion} ${ev.tipo}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [eventos, qEv, tipoEv]);

  const visibleAcademico = showAllAcademico ? academico : academico.slice(0, 6);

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
        <h1 className="page-title">Biblioteca y Ensayos</h1>
        <p className="page-lead">
          Notas metodológicas propias y radar académico (OpenAlex y Crossref).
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
            const { lecturaMin, palabras } = getNotaReadingStats(nota);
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
                <div
                  className="card-footnote"
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.45rem" }}
                >
                  {nota.autor && <span>{nota.autor}</span>}
                  {nota.autor && <span aria-hidden="true">·</span>}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                    <Clock size={13} aria-hidden="true" />
                    {lecturaMin} min de lectura
                    {palabras > 0 ? ` (${palabras} palabras)` : ""}
                  </span>
                </div>

                <div className="card-actions">
                  <Link to={`/nota/${nota.id}`} className="btn-primary">
                    {nota.tipo === "PRESENTACIÓN INTERACTIVA"
                      ? "Abrir ensayo y presentación"
                      : "Leer ensayo y maqueta"}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <BookmarkButton
                    compact
                    item={{
                      itemId: nota.id,
                      itemType: "nota",
                      title: nota.titulo,
                      url: `/nota/${nota.id}`,
                    }}
                  />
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
                    {r.acceso && <div className="card-footnote">{r.acceso}</div>}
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
                      <BookmarkButton
                        compact
                        item={{
                          itemId: r.id,
                          itemType: "revista",
                          title: r.titulo,
                          url: r.url,
                        }}
                      />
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
              <div className="section-head-bar">
                <div>
                  <h2 id="openalex-heading" className="section-heading">
                    Radar Académico Automatizado (OpenAlex · {academico.length})
                  </h2>
                  <p className="section-sub">
                    Indexación reciente de artículos abiertos vinculados a gestión y políticas en el
                    Perú.
                  </p>
                </div>
                {academico.length > 6 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    aria-expanded={showAllAcademico}
                    onClick={() => setShowAllAcademico((prev) => !prev)}
                  >
                    {showAllAcademico ? (
                      <>
                        Mostrar menos
                        <ChevronUp size={15} aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        Ver todos ({academico.length})
                        <ChevronDown size={15} aria-hidden="true" />
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="grid-cards">
                {visibleAcademico.map((a) => {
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
        <>
          {eventosAlertas.length > 0 && (
            <section aria-labelledby="convocatorias-alertas-heading" style={{ marginBottom: "2rem" }}>
              <h2 id="convocatorias-alertas-heading" className="section-heading">
                Novedades y Convocatorias ({eventosAlertas.length})
              </h2>
              <p className="section-sub">
                Seguimiento automatizado de anuncios académicos, coloquios y llamados a ponencias.
              </p>
              <div className="grid-cards">
                {eventosAlertas.map((alerta) => (
                  <article key={alerta.id} className="apoc-card apoc-card--interactive accent-gold">
                    <div className="card-meta-row">
                      <span className="badge badge-gold">{alerta.fuente || "Convocatoria"}</span>
                      {alerta.fecha_iso && (
                        <span className="badge badge-mono">
                          {formatHumanDate(alerta.fecha_iso)}
                        </span>
                      )}
                    </div>
                    <h3 className="card-title">{alerta.titulo}</h3>
                    <div className="card-actions">
                      <a
                        href={alerta.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Ver novedad
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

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
              <h2 className="section-heading">
                Congresos y Convocatorias ({filteredEventos.length})
              </h2>

              <div className="filters-panel" style={{ marginBottom: "1rem" }}>
                <div className="filter-controls-row">
                  <div className="field-group">
                    <label htmlFor="eventos-search-input" className="field-label">
                      Buscar por temática o congreso
                    </label>
                    <input
                      id="eventos-search-input"
                      type="search"
                      className="input-field"
                      value={qEv}
                      onChange={(e) => updateParam("q_ev", e.target.value)}
                      placeholder="CLAD, ALACIP, SIEP, gobernanza…"
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="eventos-tipo-select" className="field-label">
                      Categoría
                    </label>
                    <select
                      id="eventos-tipo-select"
                      className="select-field"
                      value={tipoEv}
                      onChange={(e) =>
                        updateParam("tipo_ev", e.target.value === "Todos" ? "" : e.target.value)
                      }
                    >
                      {eventoTipos.map((t) => (
                        <option key={t} value={t}>
                          {t === "Todos"
                            ? "Todas las categorías"
                            : t.charAt(0).toUpperCase() + t.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(qEv || tipoEv !== "Todos") && (
                    <div>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setSearchParams({ tab: "congresos" }, { replace: true })}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        Limpiar filtros
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {filteredEventos.length === 0 ? (
                <EmptyFilterState
                  title="No hay congresos o convocatorias con ese filtro"
                  onReset={() => setSearchParams({ tab: "congresos" }, { replace: true })}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  {filteredEventos.map((ev) => {
                    const isContinua = isContinuousDeadline(ev.fecha_limite);
                    return (
                      <article key={ev.id} className="apoc-card apoc-card--interactive accent-green">
                        <div className="card-meta-row">
                          <span className="badge badge-blue">{ev.tipo}</span>
                          {ev.fecha_limite && (
                            <span
                              className={`badge ${
                                isContinua ? "badge-green" : "badge-gold badge-mono"
                              }`}
                            >
                              {ev.fecha_limite}
                            </span>
                          )}
                        </div>
                        {ev.tematica && <div className="card-inst">{ev.tematica}</div>}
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
                          <BookmarkButton
                            compact
                            item={{
                              itemId: ev.id,
                              itemType: "evento",
                              title: ev.titulo,
                              url: ev.enlace,
                            }}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};
