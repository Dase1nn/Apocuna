import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LayoutGrid,
  List,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { ApocunaBundle, NormaOficial } from "../types/apocuna";
import { loadAllNormasArchive } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";
import { formatEntityName, formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";
import { NormasCountdown } from "../components/NormasCountdown";

interface Props {
  bundle: ApocunaBundle;
}

const PAGE_SIZE = 25;

const AXIS_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "polity", label: "Polity (Estado)" },
  { key: "policy", label: "Policy (Política pública)" },
  { key: "mixto", label: "Mixto" },
  { key: "otro", label: "Otro" },
];

function normalizeEjeKey(eje?: string): string {
  const norm = (eje || "").trim().toLowerCase();
  if (norm === "polity" || norm === "policy" || norm === "mixto" || norm === "otro") {
    return norm;
  }
  return "otro";
}

function getEjeMeta(eje?: string): { label: string; badgeClass: string; accentClass: string } {
  const key = normalizeEjeKey(eje);
  if (key === "policy") {
    return { label: "Policy", badgeClass: "badge-green", accentClass: "accent-green" };
  }
  if (key === "polity") {
    return { label: "Polity", badgeClass: "badge-blue", accentClass: "accent-blue" };
  }
  if (key === "mixto") {
    return { label: "Mixto", badgeClass: "badge-gold", accentClass: "accent-gold" };
  }
  return { label: "Otro", badgeClass: "badge-neutral", accentClass: "accent-pink" };
}

function getEditorialStatus(estado?: string): { label: string; badgeClass: string } {
  const norm = (estado || "").trim().toLowerCase();
  if (norm === "revisado por persona" || norm === "revisado") {
    return { label: "Revisado", badgeClass: "badge-green" };
  }
  if (norm === "borrador ia") {
    return { label: "Borrador IA", badgeClass: "badge-gold" };
  }
  return { label: "Radar sin IA", badgeClass: "badge-blue" };
}

function extractPipelineAlert(
  estadoPipeline?: Record<string, unknown>
): { estado: string; ultimoIntento?: string; detalle?: string } | null {
  if (!estadoPipeline || typeof estadoPipeline !== "object") return null;
  const fuentes = estadoPipeline.fuentes as Record<string, unknown> | undefined;
  const diario =
    (fuentes && typeof fuentes === "object"
      ? (fuentes.normas_diario as Record<string, unknown> | undefined)
      : undefined) ||
    (estadoPipeline.normas_diario as Record<string, unknown> | undefined);

  if (!diario || typeof diario !== "object") return null;
  const rawEstado = typeof diario.ultimo_estado === "string" ? diario.ultimo_estado.trim() : "";
  const lower = rawEstado.toLowerCase();
  if (!lower || lower === "ok" || lower === "activo" || lower === "listo" || lower === "success") {
    return null;
  }
  const ultimoIntento =
    typeof diario.ultimo_intento === "string" ? diario.ultimo_intento.trim() : undefined;
  const detalle =
    typeof diario.mensaje === "string"
      ? diario.mensaje.trim()
      : typeof diario.error === "string"
      ? diario.error.trim()
      : undefined;
  return { estado: rawEstado, ultimoIntento, detalle };
}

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
  const selectedPolitica = searchParams.get("politica") || "";
  const selectedSubtema = searchParams.get("subtema") || "";
  const includeLowPriority = searchParams.get("baja") !== "0";

  const selectedAxes = useMemo(
    () => rawAxes.split(",").filter(Boolean),
    [rawAxes]
  );

  const liveOficiales = bundle.live_feeds?.normas_oficiales || [];
  const [oficiales, setOficiales] = useState<NormaOficial[]>(liveOficiales);
  const prensa = bundle.live_feeds?.normas_prensa || [];

  useEffect(() => {
    let active = true;
    setOficiales((prev) => (prev.length > liveOficiales.length ? prev : liveOficiales));
    void loadAllNormasArchive(liveOficiales).then((merged) => {
      if (active && merged.length >= liveOficiales.length) {
        setOficiales(merged);
      }
    });
    return () => {
      active = false;
    };
  }, [liveOficiales]);
  const pipelineAlert = useMemo(
    () => extractPipelineAlert(bundle.meta?.estado_pipeline),
    [bundle.meta?.estado_pipeline]
  );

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

  const subtemas = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of oficiales) {
      const sub = (n.subtema || "").trim();
      if (sub) counts[sub] = (counts[sub] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => a[0].localeCompare(b[0], "es"))
      .map(([name, count]) => ({ name, count }));
  }, [oficiales]);

  const presentPoliticas = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of oficiales) {
      const seen = new Set<string>();
      for (const p of n.politica_nacional || []) {
        if (p.id && p.id !== "ninguna" && !seen.has(p.id)) {
          seen.add(p.id);
          counts[p.id] = (counts[p.id] || 0) + 1;
        }
      }
    }
    return Object.entries(counts)
      .sort((a, b) => (politicasMap[a[0]] || a[0]).localeCompare(politicasMap[b[0]] || b[0], "es"))
      .map(([id, count]) => ({ id, label: politicasMap[id] || id, count }));
  }, [oficiales, politicasMap]);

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

  const hasFilters = Boolean(
    q ||
      selectedAxes.length > 0 ||
      selectedMonth ||
      selectedEntity ||
      selectedPolitica ||
      selectedSubtema ||
      !includeLowPriority
  );

  const filteredOficiales = useMemo(() => {
    const qNorm = normalizeText(q);
    return oficiales.filter((n) => {
      if (!includeLowPriority && n.prioridad === "baja prioridad") {
        return false;
      }
      if (selectedAxes.length > 0 && !selectedAxes.includes(normalizeEjeKey(n.eje))) {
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
      if (selectedSubtema && (n.subtema || "").trim() !== selectedSubtema) {
        return false;
      }
      if (selectedPolitica) {
        const pids = (n.politica_nacional || [])
          .map((p) => p.id)
          .filter((id): id is string => Boolean(id && id !== "ninguna"));
        if (selectedPolitica === "__CON_ALINEACION__") {
          if (pids.length === 0) return false;
        } else if (!pids.includes(selectedPolitica)) {
          return false;
        }
      }
      if (qNorm) {
        const blob = normalizeText(
          `${n.numero_raw || ""} ${n.tipo || ""} ${n.entidad || ""} ${n.sumilla || ""} ${n.que_dispone || ""} ${n.subtema || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [
    oficiales,
    includeLowPriority,
    selectedAxes,
    selectedMonth,
    selectedEntity,
    selectedSubtema,
    selectedPolitica,
    q,
  ]);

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
              Normas diarias de <strong>El Peruano</strong> y monitoreo en prensa legal.
            </p>
            <div style={{ marginTop: "0.45rem" }}>
              <NormasCountdown lastSync={bundle.meta?.last_sync} />
            </div>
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

      {pipelineAlert && (
        <div
          className="panel panel-body accent-gold"
          role="status"
          aria-live="polite"
          style={{ marginBottom: "1rem", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "0.15rem" }} aria-hidden="true" />
          <p className="card-desc" style={{ margin: 0 }}>
            <strong>
              Incidencia en el último ciclo del radar diario ({pipelineAlert.estado}
              {pipelineAlert.ultimoIntento ? ` · ${pipelineAlert.ultimoIntento}` : ""}).
            </strong>{" "}
            No se publicaron fichas fallidas; se muestran los registros validados previos.
            {pipelineAlert.detalle ? ` Detalle: ${pipelineAlert.detalle}` : ""}
          </p>
        </div>
      )}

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

              <div className="field-group">
                <label htmlFor="normas-subtema-select" className="field-label">
                  Subtema
                </label>
                <select
                  id="normas-subtema-select"
                  className="select-field"
                  value={selectedSubtema}
                  onChange={(e) => updateParam("subtema", e.target.value)}
                >
                  <option value="">Todos los subtemas ({subtemas.length})</option>
                  {subtemas.map((sub) => (
                    <option key={sub.name} value={sub.name}>
                      {sub.name} ({sub.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="normas-politica-select" className="field-label">
                  Política Nacional CEPLAN
                </label>
                <select
                  id="normas-politica-select"
                  className="select-field"
                  value={selectedPolitica}
                  onChange={(e) => updateParam("politica", e.target.value)}
                >
                  <option value="">Todas las políticas</option>
                  <option value="__CON_ALINEACION__">Solo con alineación detectada</option>
                  {presentPoliticas.map((pol) => (
                    <option key={pol.id} value={pol.id}>
                      {pol.label} ({pol.count})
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
            {AXIS_OPTIONS.map((axis) => {
              const selected = selectedAxes.includes(axis.key);
              return (
                <button
                  key={axis.key}
                  type="button"
                  className={`filter-chip ${selected ? "selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => toggleAxis(axis.key)}
                >
                  {axis.label}
                </button>
              );
            })}

            <label
              htmlFor="normas-low-priority-toggle"
              className="filter-chips-label"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                cursor: "pointer",
                marginLeft: "0.35rem",
              }}
            >
              <input
                id="normas-low-priority-toggle"
                type="checkbox"
                checked={includeLowPriority}
                onChange={(e) => updateParam("baja", e.target.checked ? "" : "0")}
              />
              <span>Incluir transferencias de baja prioridad</span>
            </label>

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
                      const ejeMeta = getEjeMeta(n.eje);
                      const statusMeta = getEditorialStatus(n.estado);
                      const isLowPriority = n.prioridad === "baja prioridad";
                      const detailHref = `/norma/${n.id}${
                        backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                      }`;
                      return (
                        <tr key={n.id}>
                          <td className="norma-table-date" data-label="Fecha">
                            {formatHumanDate(n.fecha_publicacion || n.fecha)}
                          </td>
                          <td data-label="Eje">
                            <div className="badge-group">
                              <span className={`badge ${ejeMeta.badgeClass}`}>
                                {ejeMeta.label}
                              </span>
                              <span className={`badge ${statusMeta.badgeClass}`}>
                                {statusMeta.label}
                              </span>
                            </div>
                          </td>
                          <td data-label="Norma">
                            <div className="norma-table-entity">
                              {formatEntityName(n.entidad)}
                            </div>
                            <Link to={detailHref} className="norma-table-title">
                              {n.tipo} {n.numero_raw || n.numero}
                            </Link>
                            {n.sumilla && <p className="norma-table-sumilla">{n.sumilla}</p>}
                            {(pns.length > 0 || isLowPriority) && (
                              <div className="badge-group" style={{ marginTop: "0.45rem" }}>
                                {pns.length > 0 && (
                                  <span className="badge badge-gold">
                                    CEPLAN: {politicasMap[pns[0].id] || pns[0].id}
                                  </span>
                                )}
                                {isLowPriority && (
                                  <span className="badge badge-neutral">Baja prioridad</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td data-label="Acciones">
                            <div className="norma-table-actions">
                              <Link to={detailHref} className="btn-secondary">
                                Analizar ficha
                              </Link>
                              <BookmarkButton
                                compact
                                item={{
                                  itemId: n.id,
                                  itemType: "norma",
                                  title: `${n.tipo} ${n.numero_raw || n.numero}`.trim(),
                                  url: `/norma/${n.id}`,
                                }}
                              />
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
                  const ejeMeta = getEjeMeta(n.eje);
                  const statusMeta = getEditorialStatus(n.estado);
                  const isLowPriority = n.prioridad === "baja prioridad";
                  const detailHref = `/norma/${n.id}${
                    backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""
                  }`;
                  return (
                    <article
                      key={n.id}
                      className={`apoc-card apoc-card--interactive ${ejeMeta.accentClass}`}
                    >
                      <div className="card-meta-row">
                        <div className="badge-group">
                          <span className={`badge ${ejeMeta.badgeClass}`}>
                            {ejeMeta.label}
                          </span>
                          <span className={`badge ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                        </div>
                        <span className="badge badge-mono">
                          {formatHumanDate(n.fecha_publicacion || n.fecha)}
                        </span>
                      </div>
                      <div className="card-inst">{formatEntityName(n.entidad)}</div>
                      <h2 className="card-title">
                        {n.tipo} {n.numero_raw || n.numero}
                      </h2>
                      <p className="card-desc">{n.sumilla}</p>
                      {(pns.length > 0 || isLowPriority) && (
                        <div className="badge-group">
                          {pns.length > 0 && (
                            <span className="badge badge-gold">
                              CEPLAN: {politicasMap[pns[0].id] || pns[0].id}
                            </span>
                          )}
                          {isLowPriority && (
                            <span className="badge badge-neutral">Baja prioridad</span>
                          )}
                        </div>
                      )}
                      <div className="card-actions">
                        <Link to={detailHref} className="btn-secondary">
                          Analizar ficha
                        </Link>
                        <BookmarkButton
                          compact
                          item={{
                            itemId: n.id,
                            itemType: "norma",
                            title: `${n.tipo} ${n.numero_raw || n.numero}`.trim(),
                            url: `/norma/${n.id}`,
                          }}
                        />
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
