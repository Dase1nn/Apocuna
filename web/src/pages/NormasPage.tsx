import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";

interface Props {
  bundle: ApocunaBundle;
}

export const NormasPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFlow, setShowFlow] = useState(false);

  const tab = searchParams.get("tab") === "prensa" ? "prensa" : "oficial";
  const q = searchParams.get("q") || "";
  const selectedAxes = (searchParams.get("ejes") || "").split(",").filter(Boolean);
  const selectedMonths = (searchParams.get("meses") || "").split(",").filter(Boolean);
  const selectedEntities = (searchParams.get("entidades") || "").split("|").filter(Boolean);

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
      .slice(0, 12)
      .map(([name]) => name);
  }, [oficiales]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const toggleMulti = (key: string, current: string[], item: string, sep = ",") => {
    const exists = current.includes(item);
    const updated = exists ? current.filter((x) => x !== item) : [...current, item];
    updateParam(key, updated.join(sep));
  };

  const filteredOficiales = useMemo(() => {
    const qNorm = normalizeText(q);
    return oficiales.filter((n) => {
      if (selectedAxes.length > 0 && !selectedAxes.includes((n.eje || "").toLowerCase())) {
        return false;
      }
      if (selectedMonths.length > 0) {
        const ym = (n.fecha_publicacion || n.fecha || "").slice(0, 7);
        if (!selectedMonths.includes(ym)) return false;
      }
      if (selectedEntities.length > 0 && !selectedEntities.includes(n.entidad || "")) {
        return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${n.numero_raw || ""} ${n.tipo || ""} ${n.entidad || ""} ${n.sumilla || ""} ${n.que_dispone || ""} ${n.subtema || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [oficiales, selectedAxes, selectedMonths, selectedEntities, q]);

  const filteredPrensa = useMemo(() => {
    const qNorm = normalizeText(q);
    if (!qNorm) return prensa;
    return prensa.filter((n) =>
      normalizeText(`${n.titulo} ${n.entidad || ""} ${n.tipo_norma || ""}`).includes(qNorm)
    );
  }, [prensa, q]);

  const backQuery = searchParams.toString();

  return (
    <div>
      <div className="hero-banner">
        <div className="hero-banner-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <div className="hero-kicker">RADAR REGULATORIO DIARIO • EL PERUANO</div>
            <h1 className="hero-title">🔍 Rastrea la Norma</h1>
            <p className="hero-subtitle">
              Seguimiento diario de normas legales clasificadas por ejes <strong>Polity &amp; Policy</strong> con
              filtros multiselección por periodo, eje y entidad.
            </p>
          </div>
          <span className="badge badge-green">● RADAR ACTIVO ({oficiales.length} FICHAS)</span>
        </div>
      </div>

      <div style={{ marginBottom: "0.9rem" }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowFlow((v) => !v)}
        >
          ⚙️ ¿Cómo seguimos la norma? (5 pasos de verificación)
          {showFlow ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        {showFlow && (
          <div className="grid-4" style={{ marginTop: "0.75rem" }}>
            <div className="apoc-card card-accent-blue">
              <span className="badge badge-blue">PASO 01</span>
              <h4 className="card-title">Recolección oficial</h4>
              <p className="card-desc">Consulta respetuosa en El Peruano (2 pasadas diarias: 11:15 y 23:15 UTC).</p>
            </div>
            <div className="apoc-card card-accent-green">
              <span className="badge badge-green">PASO 02</span>
              <h4 className="card-title">Filtro Polity / Policy</h4>
              <p className="card-desc">Excluye trámites individuales/viajes y asigna eje + Política Nacional CEPLAN.</p>
            </div>
            <div className="apoc-card card-accent-gold">
              <span className="badge badge-gold">PASO 03</span>
              <h4 className="card-title">Trazabilidad SHA-256</h4>
              <p className="card-desc">Extrae artículos clave y huella criptográfica verificable en memoria.</p>
            </div>
            <div className="apoc-card card-accent-pink">
              <span className="badge badge-pink">PASO 04–05</span>
              <h4 className="card-title">IA + Verificador estricto</h4>
              <p className="card-desc">Sintetiza qué dispone y repercusiones validando cada cita contra el texto oficial.</p>
            </div>
          </div>
        )}
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "oficial" ? "active" : ""}`}
          onClick={() => updateParam("tab", "oficial")}
        >
          🏛️ Normas de El Peruano ({filteredOficiales.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "prensa" ? "active" : ""}`}
          onClick={() => updateParam("tab", "prensa")}
        >
          📰 Monitoreo en Prensa ({filteredPrensa.length})
        </button>
      </div>

      <div className="filters-panel">
        <div className="filter-controls-row">
          <input
            type="text"
            className="input-field"
            value={q}
            onChange={(e) => updateParam("q", e.target.value)}
            placeholder="🔎 Filtrar por número, entidad, tema o disposición..."
          />
          {(q || selectedAxes.length > 0 || selectedMonths.length > 0 || selectedEntities.length > 0) && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSearchParams(tab === "prensa" ? { tab: "prensa" } : {}, { replace: true })}
            >
              Limpiar todos los filtros ✕
            </button>
          )}
        </div>

        {tab === "oficial" && (
          <>
            <div className="filter-chips-row">
              <strong style={{ fontSize: "0.78rem", marginRight: "0.3rem" }}>Eje (multiselección):</strong>
              {[
                { id: "polity", label: "🏛️ Polity (Estado)" },
                { id: "policy", label: "📊 Policy (Política Pública)" },
              ].map((ax) => (
                <button
                  key={ax.id}
                  type="button"
                  className={`filter-chip ${selectedAxes.includes(ax.id) ? "selected" : ""}`}
                  onClick={() => toggleMulti("ejes", selectedAxes, ax.id)}
                >
                  {ax.label}
                </button>
              ))}

              <strong style={{ fontSize: "0.78rem", marginLeft: "0.7rem", marginRight: "0.3rem" }}>
                Mes:
              </strong>
              {months.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`filter-chip ${selectedMonths.includes(m) ? "selected" : ""}`}
                  onClick={() => toggleMulti("meses", selectedMonths, m)}
                >
                  {m}
                </button>
              ))}
            </div>

            {entities.length > 0 && (
              <div className="filter-chips-row">
                <strong style={{ fontSize: "0.78rem", marginRight: "0.3rem" }}>Entidades frecuentes:</strong>
                {entities.map((ent) => (
                  <button
                    key={ent}
                    type="button"
                    className={`filter-chip ${selectedEntities.includes(ent) ? "selected" : ""}`}
                    onClick={() => toggleMulti("entidades", selectedEntities, ent, "|")}
                  >
                    {ent}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {tab === "oficial" ? (
        <div className="grid-cards">
          {filteredOficiales.map((n) => {
            const pns = (n.politica_nacional || []).filter((p) => p.id && p.id !== "ninguna");
            const isPolicy = (n.eje || "").toLowerCase() === "policy";
            return (
              <article
                key={n.id}
                className={`apoc-card ${isPolicy ? "card-accent-green" : "card-accent-blue"}`}
              >
                <div>
                  <div className="card-meta-row">
                    <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                      {(n.eje || "NORMA").toUpperCase()}
                    </span>
                    <span className="badge">{n.fecha_publicacion || ""}</span>
                  </div>
                  <div className="card-inst" style={{ marginTop: "0.45rem" }}>
                    {n.entidad}
                  </div>
                  <h4 className="card-title" style={{ marginTop: "0.2rem" }}>
                    {n.tipo} {n.numero_raw || n.numero}
                  </h4>
                  <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                    {n.sumilla}
                  </p>
                  {pns.length > 0 && (
                    <div style={{ marginTop: "0.45rem" }}>
                      <span className="badge badge-gold">
                        CEPLAN: {politicasMap[pns[0].id] || pns[0].id}
                      </span>
                    </div>
                  )}
                </div>
                <div className="card-actions">
                  <Link
                    to={`/norma/${n.id}${backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""}`}
                    className="btn-primary"
                  >
                    Analizar ficha →
                  </Link>
                  {n.url_oficial && (
                    <a
                      href={n.url_oficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      El Peruano <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid-cards">
          {filteredPrensa.map((n) => (
            <article key={n.id} className="apoc-card">
              <div>
                <div className="card-meta-row">
                  <span className="badge">{n.tipo_norma || "PRENSA"}</span>
                  <span className="badge badge-blue">{n.fecha_iso || ""}</span>
                </div>
                <div className="card-inst" style={{ marginTop: "0.45rem" }}>
                  {n.entidad || "Sector público"}
                </div>
                <h4 className="card-title" style={{ marginTop: "0.2rem" }}>
                  {n.titulo}
                </h4>
              </div>
              <div className="card-actions">
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Leer fuente <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
