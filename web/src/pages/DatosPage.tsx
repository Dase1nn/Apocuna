import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Database, Download, ExternalLink, FileText, RotateCcw } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";
import { formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";

interface Props {
  bundle: ApocunaBundle;
}

const BLOQUES = [
  "Datos abiertos y microdatos",
  "Control gubernamental y conflictividad social",
  "Think tanks y repositorios",
  "Organismos multilaterales",
];

const CKAN_PORTAL_IDS = ["f_001", "f_043", "f_003", "f_004"] as const;
const ALERTAS_PAGE_SIZE = 20;

type EvalScope = "all" | "programa_social" | "politica_general";

export const DatosPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [visibleAlertas, setVisibleAlertas] = useState(ALERTAS_PAGE_SIZE);

  const tab = (searchParams.get("tab") as "datos" | "ceplan" | "alertas") || "datos";
  const q = searchParams.get("q") || "";
  const rawBloques = searchParams.get("bloques") || "";
  const rawEvalTipos = searchParams.get("etipos") || "";
  const rawScope = searchParams.get("ambito") || "all";
  const evalScope: EvalScope =
    rawScope === "programa_social" || rawScope === "politica_general" ? rawScope : "all";

  const selectedBloques = useMemo(
    () => rawBloques.split("|").filter(Boolean),
    [rawBloques]
  );
  const selectedEvalTipos = useMemo(
    () => rawEvalTipos.split("|").filter(Boolean),
    [rawEvalTipos]
  );

  const fuentes = bundle.catalog?.fuentes || [];
  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const evaluaciones = bundle.catalog?.evaluaciones || [];
  const alertas = bundle.live_feeds?.polity_alertas || [];
  const informes = bundle.catalog?.informes_sectoriales || [];

  const ckanPortals = useMemo(() => {
    const byId = new Map(fuentes.map((f) => [f.id, f]));
    return CKAN_PORTAL_IDS.map((id) => byId.get(id)).filter(
      (item): item is NonNullable<typeof item> => Boolean(item)
    );
  }, [fuentes]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const toggleMulti = (key: string, current: string[], item: string) => {
    const updated = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    updateParam(key, updated.join("|"));
  };

  const filteredFuentes = useMemo(() => {
    const qNorm = normalizeText(q);
    return fuentes.filter((f) => {
      if (
        selectedBloques.length > 0 &&
        !selectedBloques.some((b) => b.toLowerCase() === (f.bloque || "").toLowerCase())
      ) {
        return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${f.nombre} ${f.institucion} ${f.descripcion_corta} ${f.bloque}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [fuentes, selectedBloques, q]);

  const evalTypes = useMemo(() => {
    return Array.from(
      new Set(evaluaciones.map((e) => e.tipo_evaluacion || "").filter(Boolean))
    );
  }, [evaluaciones]);

  const filteredEvals = useMemo(() => {
    const qNorm = normalizeText(q);
    return evaluaciones.filter((ev) => {
      if (evalScope === "programa_social" && ev.nivel_prioridad !== "programa_social") {
        return false;
      }
      if (evalScope === "politica_general" && ev.nivel_prioridad !== "politica_general") {
        return false;
      }
      if (
        selectedEvalTipos.length > 0 &&
        !selectedEvalTipos.includes(ev.tipo_evaluacion || "")
      ) {
        return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${ev.titulo} ${ev.programa_o_ambito || ""} ${ev.politica_publica || ""} ${ev.hallazgo_clave || ""} ${ev.entidad_evaluadora || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [evaluaciones, evalScope, selectedEvalTipos, q]);

  const socialEvals = useMemo(
    () => filteredEvals.filter((ev) => ev.nivel_prioridad === "programa_social"),
    [filteredEvals]
  );
  const generalEvals = useMemo(
    () => filteredEvals.filter((ev) => ev.nivel_prioridad !== "programa_social"),
    [filteredEvals]
  );

  const backQuery = searchParams.toString();

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Políticas y Datos</h1>
        <p className="page-lead">
          Microdatos verificados con ficha técnica ({fuentes.length}) y políticas nacionales
          CEPLAN.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones de Políticas y Datos">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "datos"}
            className={`tab-btn ${tab === "datos" ? "active" : ""}`}
            onClick={() => updateParam("tab", "datos")}
          >
            <span>Datos y Microdatos</span>
            <span className="tab-count">{fuentes.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "ceplan"}
            className={`tab-btn ${tab === "ceplan" ? "active" : ""}`}
            onClick={() => updateParam("tab", "ceplan")}
          >
            <span>CEPLAN y Evaluaciones</span>
            <span className="tab-count">{evaluaciones.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "alertas"}
            className={`tab-btn ${tab === "alertas" ? "active" : ""}`}
            onClick={() => updateParam("tab", "alertas")}
          >
            <span>Alertas e Informes</span>
            <span className="tab-count">{alertas.length + informes.length}</span>
          </button>
        </div>
      </div>

      {tab === "datos" && (
        <>
          <section className="filters-panel" aria-label="Filtros de fuentes de datos">
            <div className="filter-controls-row">
              <div className="field-group">
                <label htmlFor="datos-search-input" className="field-label">
                  Buscar fuente o institución
                </label>
                <input
                  id="datos-search-input"
                  type="search"
                  className="input-field"
                  value={q}
                  onChange={(e) => updateParam("q", e.target.value)}
                  placeholder="ENAHO, ESCALE, MEF, BCRP, CEPAL…"
                />
              </div>
              {(q || selectedBloques.length > 0) && (
                <div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSearchParams({ tab: "datos" }, { replace: true })}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>

            <div className="filter-chips-row">
              <span className="filter-chips-label">Categorías:</span>
              {BLOQUES.map((b) => {
                const selected = selectedBloques.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    className={`filter-chip ${selected ? "selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => toggleMulti("bloques", selectedBloques, b)}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="results-summary-bar">
            <span>
              Mostrando <strong>{filteredFuentes.length}</strong> de{" "}
              <strong>{fuentes.length}</strong> fuentes con enlaces comprobados
            </span>
          </div>

          {filteredFuentes.length === 0 ? (
            <EmptyFilterState
              title="Ninguna fuente coincide con estos criterios"
              description="Prueba quitar una categoría o limpiar el buscador local para ver las fuentes disponibles."
              onReset={() => setSearchParams({ tab: "datos" }, { replace: true })}
            />
          ) : (
            <div className="grid-cards">
              {filteredFuentes.map((f) => {
                const ficha = resolveFichaForItem(fichas, f.ficha_id || f.id, f.url);
                return (
                  <article key={f.id} className="apoc-card apoc-card--interactive">
                    <div className="card-meta-row">
                      <span className="badge">{f.tipo}</span>
                      <span className="card-footnote">{f.bloque}</span>
                    </div>
                    <div className="card-inst">{f.institucion}</div>
                    <h2 className="card-title">{f.nombre}</h2>
                    <p className="card-desc">{f.descripcion_corta}</p>
                    <div className="card-actions">
                      {ficha && (
                        <Link
                          to={`/ficha/${ficha.id}${
                            backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                          }`}
                          className="btn-secondary"
                        >
                          <FileText size={14} aria-hidden="true" />
                          Ficha técnica
                        </Link>
                      )}
                      <a
                        href={f.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        Portal oficial
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <BookmarkButton
                        compact
                        item={{
                          itemId: ficha ? ficha.id : f.id,
                          itemType: ficha ? "ficha_tecnica" : "fuente",
                          title: f.nombre,
                          url: ficha ? `/ficha/${ficha.id}` : f.url,
                        }}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {ckanPortals.length > 0 && (
            <section
              className="panel panel-framed accent-blue"
              style={{ marginTop: "1.75rem" }}
              aria-labelledby="ckan-portals-heading"
            >
              <div className="panel-body">
                <div className="badge-group" style={{ marginBottom: "0.5rem" }}>
                  <span className="badge badge-blue">CKAN · Datos Abiertos</span>
                  <span className="badge">4 portales nacionales</span>
                </div>
                <h2 id="ckan-portals-heading" className="section-heading" style={{ marginTop: 0 }}>
                  Portales Nacionales de Datos Abiertos (PNDA, MEF, MINSA REUNIS y CDC)
                </h2>
                <p className="section-sub" style={{ marginBottom: "1rem" }}>
                  Acceso directo a los catálogos abiertos oficiales de mayor uso en investigación y
                  seguimiento presupuestal y sanitario.
                </p>

                <div className="grid-2">
                  {ckanPortals.map((portal) => {
                    const ficha = resolveFichaForItem(
                      fichas,
                      portal.ficha_id || portal.id,
                      portal.url
                    );
                    return (
                      <article key={portal.id} className="apoc-card apoc-card--interactive">
                        <div className="card-meta-row">
                          <span className="badge badge-blue">
                            <Database size={12} aria-hidden="true" />
                            Portal oficial
                          </span>
                          <span className="badge badge-green">Permanente</span>
                        </div>
                        <div className="card-inst">{portal.institucion}</div>
                        <h3 className="card-title">{portal.nombre}</h3>
                        <p className="card-desc">{portal.descripcion_corta}</p>
                        <div className="card-actions">
                          {ficha && (
                            <Link
                              to={`/ficha/${ficha.id}${
                                backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                              }`}
                              className="btn-secondary"
                            >
                              <FileText size={14} aria-hidden="true" />
                              Ficha técnica
                            </Link>
                          )}
                          <a
                            href={portal.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-quiet"
                          >
                            Abrir portal
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                          <BookmarkButton
                            compact
                            item={{
                              itemId: ficha ? ficha.id : portal.id,
                              itemType: ficha ? "ficha_tecnica" : "fuente",
                              title: portal.nombre,
                              url: ficha ? `/ficha/${ficha.id}` : portal.url,
                            }}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {tab === "ceplan" && (
        <>
          <section className="panel panel-framed accent-green" style={{ marginBottom: "1.5rem" }}>
            <div className="panel-body grid-2" style={{ alignItems: "center" }}>
              <div className="preview-frame">
                <img
                  src="/assets/ceplan_previews/bd_politicas_nacionales_480.webp"
                  srcSet="/assets/ceplan_previews/bd_politicas_nacionales_480.webp 480w, /assets/ceplan_previews/bd_politicas_nacionales_960.webp 960w"
                  sizes="(max-width: 640px) 92vw, 540px"
                  alt="Vista previa de la Base de Datos de Políticas Nacionales CEPLAN"
                  width={960}
                  height={523}
                  decoding="async"
                  loading="lazy"
                  className="preview-img"
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <div className="badge-group">
                  <span className="badge badge-green">SINAPLAN · CEPLAN</span>
                  <span className="badge">Registro oficial</span>
                </div>
                <h2 className="card-title card-title-editorial">
                  Políticas Nacionales de los Sectores (CEPLAN)
                </h2>
                <p className="card-desc">
                  Base oficial consolidada por CEPLAN con las Políticas Nacionales aprobadas y en
                  formulación o actualización, junto con su seguimiento en el SINAPLAN.
                </p>
                <div className="action-row">
                  <a
                    href="https://www.gob.pe/institucion/ceplan/informes-publicaciones/7665898-base-de-datos-politicas-nacionales-de-los-sectores"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    Publicación CEPLAN
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <a
                    href="https://cdn.www.gob.pe/uploads/document/file/9351001/7665898-base-de-datos-politicas-nacionales-de-los-sectores-al-15-10-2026.xlsx?v=1792092865"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <Download size={14} aria-hidden="true" />
                    Descargar Excel
                  </a>
                  <BookmarkButton
                    compact
                    item={{
                      itemId: "ceplan_bd_politicas_nacionales",
                      itemType: "politica_nacional",
                      title: "Base de Datos de Políticas Nacionales de los Sectores (CEPLAN)",
                      url: "https://www.gob.pe/institucion/ceplan/informes-publicaciones/7665898-base-de-datos-politicas-nacionales-de-los-sectores",
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="filters-panel" aria-label="Filtros de evaluaciones públicas">
            <div className="filter-controls-row">
              <div className="field-group">
                <label htmlFor="evals-search-input" className="field-label">
                  Buscar evaluación o programa
                </label>
                <input
                  id="evals-search-input"
                  type="search"
                  className="input-field"
                  value={q}
                  onChange={(e) => updateParam("q", e.target.value)}
                  placeholder="Juntos, Pensión 65, Cuna Más, Beca 18, MEF, MIDIS…"
                />
              </div>
              <div className="field-group">
                <label htmlFor="evals-scope-select" className="field-label">
                  Ámbito / prioridad
                </label>
                <select
                  id="evals-scope-select"
                  className="select-field"
                  value={evalScope}
                  onChange={(e) =>
                    updateParam("ambito", e.target.value === "all" ? "" : e.target.value)
                  }
                >
                  <option value="all">Todos (Sociales primero)</option>
                  <option value="programa_social">Solo Programas Sociales</option>
                  <option value="politica_general">Solo Generales y PpR</option>
                </select>
              </div>
              {(q || selectedEvalTipos.length > 0 || evalScope !== "all") && (
                <div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSearchParams({ tab: "ceplan" }, { replace: true })}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>

            <div className="filter-chips-row">
              <span className="filter-chips-label">Tipo de evaluación:</span>
              {evalTypes.map((t) => {
                const selected = selectedEvalTipos.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    className={`filter-chip ${selected ? "selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => toggleMulti("etipos", selectedEvalTipos, t)}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </section>

          {filteredEvals.length === 0 ? (
            <EmptyFilterState
              title="No hay evaluaciones con esos criterios"
              onReset={() => setSearchParams({ tab: "ceplan" }, { replace: true })}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {socialEvals.length > 0 && (
                <section aria-labelledby="evals-sociales-heading">
                  <div className="section-head-bar" style={{ marginBottom: "0.75rem" }}>
                    <h2 id="evals-sociales-heading" className="section-heading">
                      Programas Sociales y Política Vinculada ({socialEvals.length})
                    </h2>
                  </div>
                  <div className="grid-cards">
                    {socialEvals.map((ev) => (
                      <article key={ev.id} className="apoc-card apoc-card--interactive accent-gold">
                        <div className="card-meta-row">
                          <span className="badge badge-blue">Programa social</span>
                          <span className="badge badge-gold">
                            {ev.tipo_evaluacion}
                            {ev.anio ? ` · ${ev.anio}` : ""}
                          </span>
                        </div>
                        <div className="card-inst">{ev.programa_o_ambito}</div>
                        <h3 className="card-title">{ev.titulo}</h3>
                        {ev.politica_publica && (
                          <div className="card-footnote" style={{ fontWeight: 500 }}>
                            Política vinculada: {ev.politica_publica}
                          </div>
                        )}
                        <p className="card-desc">{ev.hallazgo_clave}</p>
                        <div className="card-footnote">{ev.entidad_evaluadora}</div>
                        {ev.url && (
                          <div className="card-actions">
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-quiet"
                            >
                              Ver evaluación
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                            <BookmarkButton
                              compact
                              item={{
                                itemId: ev.id,
                                itemType: "evaluacion",
                                title: ev.titulo,
                                url: ev.url,
                              }}
                            />
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {generalEvals.length > 0 && (
                <section aria-labelledby="evals-generales-heading">
                  <div className="section-head-bar" style={{ marginBottom: "0.75rem" }}>
                    <h2 id="evals-generales-heading" className="section-heading">
                      Evaluaciones Generales, SINAPLAN y PpR ({generalEvals.length})
                    </h2>
                  </div>
                  <div className="grid-cards">
                    {generalEvals.map((ev) => (
                      <article key={ev.id} className="apoc-card apoc-card--interactive accent-green">
                        <div className="card-meta-row">
                          <span className="badge badge-green">Política pública</span>
                          <span className="badge badge-gold">
                            {ev.tipo_evaluacion}
                            {ev.anio ? ` · ${ev.anio}` : ""}
                          </span>
                        </div>
                        <div className="card-inst">{ev.programa_o_ambito}</div>
                        <h3 className="card-title">{ev.titulo}</h3>
                        {ev.politica_publica && (
                          <div className="card-footnote" style={{ fontWeight: 500 }}>
                            Política vinculada: {ev.politica_publica}
                          </div>
                        )}
                        <p className="card-desc">{ev.hallazgo_clave}</p>
                        <div className="card-footnote">{ev.entidad_evaluadora}</div>
                        {ev.url && (
                          <div className="card-actions">
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-quiet"
                            >
                              Ver evaluación
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                            <BookmarkButton
                              compact
                              item={{
                                itemId: ev.id,
                                itemType: "evaluacion",
                                title: ev.titulo,
                                url: ev.url,
                              }}
                            />
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {tab === "alertas" && (
        <div className="grid-2">
          <section>
            <h2 className="section-heading">Alertas Institucionales ({alertas.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              {alertas.slice(0, visibleAlertas).map((a) => (
                <article key={a.id} className="apoc-card apoc-card--interactive">
                  <div className="card-meta-row">
                    <span className="badge">{a.fuente || "Alerta"}</span>
                    {a.fecha_iso && (
                      <span className="badge badge-mono">{formatHumanDate(a.fecha_iso)}</span>
                    )}
                  </div>
                  <h3 className="card-title">{a.titulo}</h3>
                  <div className="card-actions">
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Abrir fuente
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
            {alertas.length > visibleAlertas && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVisibleAlertas((prev) => prev + ALERTAS_PAGE_SIZE)}
                >
                  Mostrar más alertas ({alertas.length - visibleAlertas} restantes)
                </button>
              </div>
            )}
          </section>

          <section>
            <h2 className="section-heading">Informes Sectoriales ({informes.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              {informes.map((inf) => (
                <article key={inf.id} className="apoc-card apoc-card--interactive accent-pink">
                  <div className="card-inst">{inf.institucion}</div>
                  <h3 className="card-title">{inf.nombre}</h3>
                  <p className="card-desc">{inf.descripcion_corta}</p>
                  <div className="card-actions">
                    <a
                      href={inf.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet"
                    >
                      Consultar informe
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
