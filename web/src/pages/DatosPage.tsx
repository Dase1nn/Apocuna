import React, { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, ExternalLink, FileText, RotateCcw } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";
import { formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";

interface Props {
  bundle: ApocunaBundle;
}

const BLOQUES = [
  "Datos abiertos y microdatos",
  "Control gubernamental y conflictividad social",
  "Think tanks y repositorios",
  "Organismos multilaterales",
];

export const DatosPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = (searchParams.get("tab") as "datos" | "ceplan" | "alertas") || "datos";
  const q = searchParams.get("q") || "";
  const rawBloques = searchParams.get("bloques") || "";
  const rawEvalTipos = searchParams.get("etipos") || "";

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
      if (
        selectedEvalTipos.length > 0 &&
        !selectedEvalTipos.includes(ev.tipo_evaluacion || "")
      ) {
        return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${ev.titulo} ${ev.programa_o_ambito || ""} ${ev.politica_publica || ""} ${ev.hallazgo_clave || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [evaluaciones, selectedEvalTipos, q]);

  const backQuery = searchParams.toString();

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Políticas y Datos Abiertos</h1>
        <p className="page-lead">
          {fuentes.length} fuentes verificadas con auditoría semanal de enlaces y ficha
          metodológica, catálogo CEPLAN del SINAPLAN, evaluaciones de impacto y alertas de control.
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
                    </div>
                  </article>
                );
              })}
            </div>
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
                  placeholder="Juntos, Pensión 65, Cuna Más, Beca 18, PpR…"
                />
              </div>
              {(q || selectedEvalTipos.length > 0) && (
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
            <div className="grid-cards">
              {filteredEvals.map((ev) => (
                <article key={ev.id} className="apoc-card apoc-card--interactive accent-gold">
                  <div className="card-meta-row">
                    <span className="badge">
                      {ev.nivel_prioridad === "programa_social"
                        ? "Programa social"
                        : "Política pública"}
                    </span>
                    <span className="badge badge-gold">
                      {ev.tipo_evaluacion}
                      {ev.anio ? ` · ${ev.anio}` : ""}
                    </span>
                  </div>
                  <div className="card-inst">{ev.programa_o_ambito}</div>
                  <h3 className="card-title">{ev.titulo}</h3>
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
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "alertas" && (
        <div className="grid-2">
          <section>
            <h2 className="section-heading">Alertas Institucionales ({alertas.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              {alertas.slice(0, 20).map((a) => (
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
