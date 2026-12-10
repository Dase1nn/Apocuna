import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LayoutGrid,
  List,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";
import { formatEntityName, formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";

interface Props {
  bundle: ApocunaBundle;
}

const PAGE_SIZE = 25;

export const NormasPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFlow, setShowFlow] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const tab = searchParams.get("tab") === "prensa" ? "prensa" : "oficial";
  const q = searchParams.get("q") || "";
  const rawAxes = searchParams.get("ejes") || "";
  const selectedMonth = searchParams.get("mes") || searchParams.get("meses") || "";
  const selectedEntity = searchParams.get("entidad") || searchParams.get("entidades") || "";

  const selectedAxes = useMemo(
    () => rawAxes.split(",").filter(Boolean),
    [rawAxes]
  );

  const oficiales = bundle.live_feeds?.normas_oficiales || [];
  const prensa = bundle.live_feeds?.normas_prensa || [];

  const politicasMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of bundle.catalog?.politicas_nacionales || []) {
      map[p.id] = p.nombre;
    }
    return map;
  }, [bundle.catalog]);

  const months = useMemo(() => {
    const set = new Set<string>();
    for (const n of oficiales) {
      const f = (n.fecha_publicacion || n.fecha || "").slice(0, 7);
      if (f) set.add(f);
    }
    return Array.from(set).sort().reverse();
  }, [oficiales]);

  const entities = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of oficiales) {
      if (n.entidad) counts[n.entidad] = (counts[n.entidad] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, label: formatEntityName(name), count }));
  }, [oficiales]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (key === "mes") next.delete("meses");
    if (key === "entidad") next.delete("entidades");
    if (val) next.set(key, val);
    else next.delete(key);
    setVisibleCount(PAGE_SIZE);
    setSearchParams(next, { replace: true });
  };

  const toggleAxis = (axis: string) => {
    const updated = selectedAxes.includes(axis)
      ? selectedAxes.filter((x) => x !== axis)
      : [...selectedAxes, axis];
    updateParam("ejes", updated.join(","));
  };

  const clearAllFilters = () => {
    setVisibleCount(PAGE_SIZE);
    setSearchParams(tab === "prensa" ? { tab: "prensa" } : {}, { replace: true });
  };

  const hasFilters = Boolean(q || selectedAxes.length > 0 || selectedMonth || selectedEntity);

  const filteredOficiales = useMemo(() => {
    const qNorm = normalizeText(q);
    return oficiales.filter((n) => {
      if (selectedAxes.length > 0 && !selectedAxes.includes((n.eje || "").toLowerCase())) {
        return false;
      }
      if (selectedMonth) {
        const ym = (n.fecha_publicacion || n.fecha || "").slice(0, 7);
        if (!selectedMonth.split(",").includes(ym)) return false;
      }
      if (selectedEntity) {
        const entList = selectedEntity.split("|");
        if (!entList.includes(n.entidad || "")) return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${n.numero_raw || ""} ${n.tipo || ""} ${n.entidad || ""} ${n.sumilla || ""} ${n.que_dispone || ""} ${n.subtema || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [oficiales, selectedAxes, selectedMonth, selectedEntity, q]);

  const filteredPrensa = useMemo(() => {
    const qNorm = normalizeText(q);
    if (!qNorm) return prensa;
    return prensa.filter((n) =>
      normalizeText(`${n.titulo} ${n.entidad || ""} ${n.tipo_norma || ""}`).includes(qNorm)
    );
  }, [prensa, q]);

  const visibleOficiales = filteredOficiales.slice(0, visibleCount);
  const visiblePrensa = filteredPrensa.slice(0, visibleCount);
  const backQuery = searchParams.toString();

  return (
    <div>
      <header className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Rastrea la Norma</h1>
            <p className="page-lead">
              Seguimiento diario de <strong>El Peruano</strong> clasificado en{" "}
              <strong>Polity</strong> (organización del Estado) y <strong>Policy</strong>{" "}
              (políticas sectoriales y programas públicos).
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            aria-expanded={showFlow}
            aria-controls="normas-methodology-panel"
            onClick={() => setShowFlow((v) => !v)}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>¿Cómo verificamos cada norma?</span>
            {showFlow ? (
              <ChevronUp size={15} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} aria-hidden="true" />
            )}
          </button>
        </div>

        {showFlow && (
          <div
            id="normas-methodology-panel"
            className="grid-2"
            style={{ marginTop: "1rem" }}
          >
            <div className="panel panel-body">
              <span className="badge badge-blue badge-mono">Paso 1</span>
              <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
                Recolección diaria oficial
              </h2>
              <p className="card-desc" style={{ marginTop: "0.25rem" }}>
                Consulta automatizada en el cuadernillo de Normas Legales de El Peruano en dos
                cortes diarios (mañana y noche).
              </p>
            </div>
            <div className="panel panel-body">
              <span className="badge badge-green badge-mono">Paso 2</span>
              <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
                Clasificación Polity / Policy y CEPLAN
              </h2>
              <p className="card-desc" style={{ marginTop: "0.25rem" }}>
                Asigna eje institucional o sectorial y vincula la norma con las Políticas Nacionales
                del SINAPLAN.
              </p>
            </div>
            <div className="panel panel-body">
              <span className="badge badge-gold badge-mono">Paso 3</span>
              <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
                Huella verificable SHA-256
              </h2>
              <p className="card-desc" style={{ marginTop: "0.25rem" }}>
                Registra firma criptográfica del texto oficial extraído para auditar cualquier
                síntesis analítica.
              </p>
            </div>
            <div className="panel panel-body">
              <span className="badge badge-pink badge-mono">Pasos 4–5</span>
              <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
                Síntesis asistida y control de citas
              </h2>
              <p className="card-desc" style={{ marginTop: "0.25rem" }}>
                Resume qué dispone la norma y sus repercusiones contrastando cada cita contra el
                texto publicado.
              </p>
            </div>
          </div>
        )}
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Fuentes del radar normativo">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "oficial"}
            className={`tab-btn ${tab === "oficial" ? "active" : ""}`}
            onClick={() => updateParam("tab", "oficial")}
          >
            <span>Normas de El Peruano</span>
            <span className="tab-count">{filteredOficiales.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "prensa"}
            className={`tab-btn ${tab === "prensa" ? "active" : ""}`}
            onClick={() => updateParam("tab", "prensa")}
          >
            <span>Monitoreo en Prensa</span>
            <span className="tab-count">{filteredPrensa.length}</span>
          </button>
        </div>

        {tab === "oficial" && (
          <div className="view-switcher" role="group" aria-label="Formato de visualización">
            <button
              type="button"
              className={`view-switch-btn ${viewMode === "table" ? "active" : ""}`}
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
            >
              <List size={15} aria-hidden="true" />
              <span>Tabla</span>
            </button>
            <button
              type="button"
              className={`view-switch-btn ${viewMode === "cards" ? "active" : ""}`}
              aria-pressed={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
            >
              <LayoutGrid size={15} aria-hidden="true" />
              <span>Tarjetas</span>
            </button>
          </div>
        )}
      </div>

      <section className="filters-panel" aria-label="Filtros de normas">
        <div className="filter-controls-row">
          <div className="field-group">
            <label htmlFor="normas-search-input" className="field-label">
              Buscar en esta lista
            </label>
            <input
              id="normas-search-input"
              type="search"
              className="input-field"
              value={q}
              onChange={(e) => updateParam("q", e.target.value)}
              placeholder="Número, entidad, tema o disposición…"
            />
          </div>

          {tab === "oficial" && (
            <>
              <div className="field-group">
                <label htmlFor="normas-month-select" className="field-label">
                  Periodo (mes)
                </label>
                <select
                  id="normas-month-select"
                  className="select-field"
                  value={selectedMonth}
                  onChange={(e) => updateParam("mes", e.target.value)}
                >
                  <option value="">Todos los meses</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {formatHumanDate(m)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="normas-entity-select" className="field-label">
                  Entidad emisora
                </label>
                <select
                  id="normas-entity-select"
                  className="select-field"
                  value={selectedEntity}
                  onChange={(e) => updateParam("entidad", e.target.value)}
                >
                  <option value="">Todas las entidades ({entities.length})</option>
                  {entities.map((ent) => (
                    <option key={ent.name} value={ent.name}>
                      {ent.label} ({ent.count})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {tab === "oficial" && (
          <div className="filter-chips-row">
            <span className="filter-chips-label">Eje temático:</span>
            <button
              type="button"
              className={`filter-chip ${selectedAxes.includes("polity") ? "selected" : ""}`}
              aria-pressed={selectedAxes.includes("polity")}
              onClick={() => toggleAxis("polity")}
            >
              Polity (Estado)
            </button>
            <button
              type="button"
              className={`filter-chip ${selectedAxes.includes("policy") ? "selected" : ""}`}
              aria-pressed={selectedAxes.includes("policy")}
              onClick={() => toggleAxis("policy")}
            >
              Policy (Política pública)
            </button>

            {hasFilters && (
              <button
                type="button"
                className="btn-quiet"
                onClick={clearAllFilters}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Limpiar filtros
              </button>
            )}
          </div>
        )}

        {tab === "prensa" && hasFilters && (
          <div>
            <button type="button" className="btn-quiet" onClick={clearAllFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              Limpiar búsqueda
            </button>
          </div>
        )}
      </section>

      {tab === "oficial" ? (
        filteredOficiales.length === 0 ? (
          <EmptyFilterState
            title="Ninguna norma coincide con estos filtros"
            description="Prueba retirar el filtro de entidad, cambiar el periodo o limpiar el texto de búsqueda."
            onReset={clearAllFilters}
          />
        ) : (
          <>
            <div className="results-summary-bar">
              <span>
                Mostrando <strong>{visibleOficiales.length}</strong> de{" "}
                <strong>{filteredOficiales.length}</strong> normas oficiales
              </span>
            </div>

            {viewMode === "table" ? (
              <div className="data-table-wrap">
                <table className="data-table normas-table">
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col">Eje</th>
                      <th scope="col">Entidad, norma y sumilla</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOficiales.map((n) => {
                      const pns = (n.politica_nacional || []).filter(
                        (p) => p.id && p.id !== "ninguna"
                      );
                      const isPolicy = (n.eje || "").toLowerCase() === "policy";
                      const detailHref = `/norma/${n.id}${
                        backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                      }`;
                      return (
                        <tr key={n.id}>
                          <td className="norma-table-date" data-label="Fecha">
                            {formatHumanDate(n.fecha_publicacion || n.fecha)}
                          </td>
                          <td data-label="Eje">
                            <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                              {isPolicy ? "Policy" : "Polity"}
                            </span>
                          </td>
                          <td data-label="Norma">
                            <div className="norma-table-entity">
                              {formatEntityName(n.entidad)}
                            </div>
                            <Link to={detailHref} className="norma-table-title">
                              {n.tipo} {n.numero_raw || n.numero}
                            </Link>
                            {n.sumilla && <p className="norma-table-sumilla">{n.sumilla}</p>}
                            {pns.length > 0 && (
                              <div style={{ marginTop: "0.45rem" }}>
                                <span className="badge badge-gold">
                                  CEPLAN: {politicasMap[pns[0].id] || pns[0].id}
                                </span>
                              </div>
                            )}
                          </td>
                          <td data-label="Acciones">
                            <div className="norma-table-actions">
                              <Link to={detailHref} className="btn-secondary">
                                Analizar ficha
                              </Link>
                              {n.url_oficial && (
                                <a
                                  href={n.url_oficial}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-quiet"
                                  aria-label={`Abrir ${n.tipo} ${n.numero_raw || n.numero} en El Peruano`}
                                >
                                  El Peruano
                                  <ExternalLink size={13} aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid-cards">
                {visibleOficiales.map((n) => {
                  const pns = (n.politica_nacional || []).filter(
                    (p) => p.id && p.id !== "ninguna"
                  );
                  const isPolicy = (n.eje || "").toLowerCase() === "policy";
                  const detailHref = `/norma/${n.id}${
                    backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                  }`;
                  return (
                    <article
                      key={n.id}
                      className={`apoc-card apoc-card--interactive ${
                        isPolicy ? "accent-green" : "accent-blue"
                      }`}
                    >
                      <div className="card-meta-row">
                        <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                          {isPolicy ? "Policy" : "Polity"}
                        </span>
                        <span className="badge badge-mono">
                          {formatHumanDate(n.fecha_publicacion || n.fecha)}
                        </span>
                      </div>
                      <div className="card-inst">{formatEntityName(n.entidad)}</div>
                      <h2 className="card-title">
                        {n.tipo} {n.numero_raw || n.numero}
                      </h2>
                      <p className="card-desc">{n.sumilla}</p>
                      {pns.length > 0 && (
                        <span className="badge badge-gold">
                          CEPLAN: {politicasMap[pns[0].id] || pns[0].id}
                        </span>
                      )}
                      <div className="card-actions">
                        <Link to={detailHref} className="btn-secondary">
                          Analizar ficha
                        </Link>
                        {n.url_oficial && (
                          <a
                            href={n.url_oficial}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-quiet"
                          >
                            El Peruano
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {filteredOficiales.length > visibleCount && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                >
                  Mostrar {Math.min(PAGE_SIZE, filteredOficiales.length - visibleCount)} normas más
                  ({filteredOficiales.length - visibleCount} restantes)
                </button>
              </div>
            )}
          </>
        )
      ) : filteredPrensa.length === 0 ? (
        <EmptyFilterState
          title="Sin notas de prensa para esa búsqueda"
          onReset={clearAllFilters}
        />
      ) : (
        <>
          <div className="grid-cards">
            {visiblePrensa.map((n) => (
              <article key={n.id} className="apoc-card apoc-card--interactive">
                <div className="card-meta-row">
                  <span className="badge">{n.tipo_norma || "Prensa"}</span>
                  {n.fecha_iso && (
                    <span className="badge badge-mono">{formatHumanDate(n.fecha_iso)}</span>
                  )}
                </div>
                <div className="card-inst">{formatEntityName(n.entidad) || "Sector público"}</div>
                <h2 className="card-title">{n.titulo}</h2>
                <div className="card-actions">
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-quiet"
                  >
                    Leer fuente
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {filteredPrensa.length > visibleCount && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Mostrar más notas ({filteredPrensa.length - visibleCount} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
