import React, { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowRight, ExternalLink, RotateCcw } from "lucide-react";
import type { ApocunaBundle, CursoItem } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";
import { formatHumanDate, isUnverifiedStatus } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";

type CursoExtended = CursoItem & {
  descripcion_corta?: string;
  verificado_en?: string;
};

interface Props {
  bundle: ApocunaBundle;
}

export const EscuelaPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Cursos y Metodología abre primero por defecto
  const tab = (searchParams.get("tab") as "cursos" | "sistemas" | "becas") || "cursos";
  const q = searchParams.get("q") || "";
  const modalidad = searchParams.get("modalidad") || "Todas";
  const costo = searchParams.get("costo") || "Todos";

  const subsecciones = bundle.catalog?.estudiantes || [];
  const subMap = useMemo(() => {
    const m: Record<string, (typeof subsecciones)[number]> = {};
    for (const s of subsecciones) m[s.id] = s;
    return m;
  }, [subsecciones]);

  const sistemas = subMap["est_sub_5"]?.apuntes || [];
  const tools = subMap["est_sub_2"]?.tarjetas || [];
  const gremio = subMap["est_sub_4"]?.tarjetas || [];
  const cursos = (bundle.catalog?.cursos || []) as CursoExtended[];
  const becas = bundle.catalog?.becas || [];

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val && val !== "Todas" && val !== "Todos") next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const modalidades = useMemo(
    () => ["Todas", ...Array.from(new Set(cursos.map((c) => c.modalidad).filter(Boolean)))],
    [cursos]
  );
  const costos = useMemo(
    () => ["Todos", ...Array.from(new Set(cursos.map((c) => c.costo).filter(Boolean)))],
    [cursos]
  );

  const filteredCursos = useMemo(() => {
    const qNorm = normalizeText(q);
    return cursos.filter((c) => {
      if (modalidad !== "Todas" && c.modalidad !== modalidad) return false;
      if (costo !== "Todos" && c.costo !== costo) return false;
      if (qNorm) {
        const blob = normalizeText(
          `${c.nombre} ${c.proveedor} ${c.tema || ""} ${c.descripcion_corta || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [cursos, modalidad, costo, q]);

  const hasFilters = Boolean(q || modalidad !== "Todas" || costo !== "Todos");

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Escuela y Becas</h1>
        <p className="page-lead">
          Cursos abiertos de gestión pública y guías de los 11 sistemas LOPE.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones de Escuela y Becas">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "cursos"}
            className={`tab-btn ${tab === "cursos" ? "active" : ""}`}
            onClick={() => updateParam("tab", "cursos")}
          >
            <span>Cursos y Metodología</span>
            <span className="tab-count">{cursos.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "sistemas"}
            className={`tab-btn ${tab === "sistemas" ? "active" : ""}`}
            onClick={() => updateParam("tab", "sistemas")}
          >
            <span>Sistemas del Estado (LOPE)</span>
            <span className="tab-count">{sistemas.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "becas"}
            className={`tab-btn ${tab === "becas" ? "active" : ""}`}
            onClick={() => updateParam("tab", "becas")}
          >
            <span>Becas y Colegio</span>
            <span className="tab-count">{becas.length + gremio.length}</span>
          </button>
        </div>
      </div>

      {tab === "cursos" && (
        <>
          <section className="filters-panel" aria-label="Filtros de cursos">
            <div className="filter-controls-row">
              <div className="field-group">
                <label htmlFor="cursos-search-input" className="field-label">
                  Buscar curso o institución
                </label>
                <input
                  id="cursos-search-input"
                  type="search"
                  className="input-field"
                  value={q}
                  onChange={(e) => updateParam("q", e.target.value)}
                  placeholder="MIT, SERVIR, CEPAL, R, Python…"
                />
              </div>

              <div className="field-group">
                <label htmlFor="cursos-modalidad-select" className="field-label">
                  Modalidad
                </label>
                <select
                  id="cursos-modalidad-select"
                  className="select-field"
                  value={modalidad}
                  onChange={(e) => updateParam("modalidad", e.target.value)}
                >
                  {modalidades.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="cursos-costo-select" className="field-label">
                  Costo
                </label>
                <select
                  id="cursos-costo-select"
                  className="select-field"
                  value={costo}
                  onChange={(e) => updateParam("costo", e.target.value)}
                >
                  {costos.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {hasFilters && (
                <div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSearchParams({ tab: "cursos" }, { replace: true })}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>
          </section>

          {filteredCursos.length === 0 ? (
            <EmptyFilterState
              title="No encontramos cursos con esa combinación"
              onReset={() => setSearchParams({ tab: "cursos" }, { replace: true })}
            />
          ) : (
            <div className="grid-cards" style={{ marginBottom: "2rem" }}>
              {filteredCursos.map((c) => {
                const unverified = isUnverifiedStatus(c.costo);
                return (
                  <article key={c.id} className="apoc-card apoc-card--interactive accent-blue">
                    <div className="card-meta-row">
                      <span className="badge">{c.modalidad}</span>
                      <span className={`badge ${unverified ? "badge-neutral" : "badge-green"}`}>
                        {c.costo}
                      </span>
                    </div>
                    <div className="card-inst">
                      {c.proveedor}
                      {c.idioma ? ` · ${c.idioma}` : ""}
                    </div>
                    <h2 className="card-title">{c.nombre}</h2>
                    {(c.descripcion_corta || c.tema) && (
                      <p className="card-desc">{c.descripcion_corta || c.tema}</p>
                    )}
                    {(c.certificacion || c.verificado_en) && (
                      <div className="card-footnote">
                        {c.certificacion && (
                          <span>
                            <strong>Certificación:</strong> {c.certificacion}
                          </span>
                        )}
                        {c.certificacion && c.verificado_en && " · "}
                        {c.verificado_en && (
                          <span>Verificado: {formatHumanDate(c.verificado_en)}</span>
                        )}
                      </div>
                    )}
                    <div className="card-actions">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Ir al curso
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <BookmarkButton
                        compact
                        item={{
                          itemId: c.id,
                          itemType: "curso",
                          title: c.nombre,
                          url: c.url,
                        }}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {tools.length > 0 && (
            <section aria-labelledby="tools-heading">
              <h2 id="tools-heading" className="section-heading">
                Caja de Herramientas Metodológicas
              </h2>
              <p className="section-sub">
                Guías técnicas para análisis cuantitativo, econometría y evaluación de políticas.
              </p>
              <div className="grid-3">
                {tools.map((t) => (
                  <article key={t.id} className="apoc-card apoc-card--interactive accent-gold">
                    <div className="card-inst">{t.fuente || "Guía"}</div>
                    <h3 className="card-title">{t.titulo}</h3>
                    <p className="card-desc">{t.descripcion}</p>
                    {t.url && (
                      <div className="card-actions">
                        <a
                          href={t.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Abrir guía
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {tab === "sistemas" && (
        <section aria-labelledby="lope-heading">
          <h2 id="lope-heading" className="section-heading">
            11 Sistemas Administrativos del Estado (LOPE — Ley N.° 29158)
          </h2>
          <p className="section-sub">
            Referencia rápida de entes rectores, marco legal y formación especializada por sistema.
          </p>
          <div className="grid-cards">
            {sistemas.map((sis) => {
              const displayTitle = sis.titulo || sis.sistema || "Sistema Administrativo";
              const showSistemaLabel = Boolean(sis.sistema && sis.sistema !== displayTitle);
              return (
                <article key={sis.id} className="apoc-card apoc-card--interactive accent-green">
                  <div className="card-meta-row">
                    <span className="badge badge-green">Sistema LOPE</span>
                    {sis.curso && <span className="badge">{sis.curso}</span>}
                  </div>
                  {showSistemaLabel && <div className="card-inst">{sis.sistema}</div>}
                  <h3 className="card-title">{displayTitle}</h3>
                  <p className="card-desc">{sis.resumen}</p>
                  {sis.normativa && (
                    <div className="card-footnote">
                      <strong>Normativa rectora:</strong> {sis.normativa}
                    </div>
                  )}
                  <div className="card-actions">
                    <Link to={`/sistema/${sis.id}`} className="btn-primary">
                      <span>Ficha técnica y guía interactiva</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <BookmarkButton
                      compact
                      item={{
                        itemId: sis.id,
                        itemType: "sistema",
                        title: displayTitle,
                        url: `/sistema/${sis.id}`,
                      }}
                    />
                    {sis.url && (
                      <a
                        href={sis.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Portal oficial
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === "becas" && (
        <div className="grid-2">
          <section>
            <h2 className="section-heading">Portales de Becas y Movilidad</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              {becas.map((b) => (
                <article key={b.id} className="apoc-card apoc-card--interactive accent-pink">
                  <div className="card-meta-row">
                    {b.tipo && <span className="badge badge-pink">{b.tipo}</span>}
                    {b.verificado_en && (
                      <span className="badge badge-mono">
                        Verificado: {formatHumanDate(b.verificado_en)}
                      </span>
                    )}
                  </div>
                  <div className="card-inst">{b.institucion}</div>
                  <h3 className="card-title">{b.nombre}</h3>
                  <div
                    className="card-footnote"
                    style={{ display: "flex", alignItems: "flex-start", gap: "0.45rem" }}
                  >
                    <AlertTriangle
                      size={14}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: "0.15rem" }}
                    />
                    <span>Confirma plazos, bases y requisitos vigentes en el portal oficial.</span>
                  </div>
                  <div className="card-actions">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Ir al portal
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    <BookmarkButton
                      compact
                      item={{
                        itemId: b.id,
                        itemType: "beca",
                        title: b.nombre,
                        url: b.url,
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2 className="section-heading">Colegiatura y Representación Profesional</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              {gremio.map((g) => (
                <article key={g.id} className="apoc-card apoc-card--interactive accent-blue">
                  <div className="card-inst">{g.institucion || g.fuente}</div>
                  <h3 className="card-title">{g.titulo || g.nombre}</h3>
                  <p className="card-desc">{g.descripcion || g.descripcion_corta}</p>
                  {g.url && (
                    <div className="card-actions">
                      <a
                        href={g.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Consultar portal
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
