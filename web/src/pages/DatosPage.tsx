import React, { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, FileText } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";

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
  const selectedBloques = (searchParams.get("bloques") || "").split("|").filter(Boolean);
  const selectedEvalTipos = (searchParams.get("etipos") || "").split("|").filter(Boolean);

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
        const blob = normalizeText(`${f.nombre} ${f.institucion} ${f.descripcion_corta} ${f.bloque}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [fuentes, selectedBloques, q]);

  const evalTypes = useMemo(() => {
    return Array.from(new Set(evaluaciones.map((e) => e.tipo_evaluacion || "").filter(Boolean)));
  }, [evaluaciones]);

  const filteredEvals = useMemo(() => {
    const qNorm = normalizeText(q);
    return evaluaciones.filter((ev) => {
      if (selectedEvalTipos.length > 0 && !selectedEvalTipos.includes(ev.tipo_evaluacion || "")) {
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
      <section className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-kicker">EVIDENCIA EMPÍRICA Y SINAPLAN</div>
          <h1 className="hero-title">🏛️ Políticas y Datos Abiertos</h1>
          <p className="hero-subtitle">
            Microdatos con ficha técnica y guía de acceso con capturas, Políticas Nacionales (CEPLAN),
            evaluaciones públicas y vigilancia institucional.
          </p>
        </div>
      </section>

      <div className="grid-4" style={{ marginBottom: "1rem" }}>
        <button type="button" className="kpi-card card-accent-blue" onClick={() => updateParam("tab", "datos")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{fuentes.length}</div>
          <div className="kpi-label">🗄️ Fuentes Maestras</div>
          <div className="kpi-sub">Microdatos, control y think tanks</div>
        </button>
        <button type="button" className="kpi-card card-accent-green" onClick={() => updateParam("tab", "ceplan")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">51 / 38</div>
          <div className="kpi-label">📋 Políticas CEPLAN</div>
          <div className="kpi-sub">Aprobadas y en proceso</div>
        </button>
        <button type="button" className="kpi-card card-accent-gold" onClick={() => updateParam("tab", "ceplan")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{evaluaciones.length}</div>
          <div className="kpi-label">📊 Evaluaciones</div>
          <div className="kpi-sub">Programas sociales y PpR</div>
        </button>
        <button type="button" className="kpi-card card-accent-pink" onClick={() => updateParam("tab", "alertas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{alertas.length + informes.length}</div>
          <div className="kpi-label">📢 Alertas e Informes</div>
          <div className="kpi-sub">Coyuntura y control</div>
        </button>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "datos" ? "active" : ""}`}
          onClick={() => updateParam("tab", "datos")}
        >
          📊 Datos y Microdatos ({fuentes.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "ceplan" ? "active" : ""}`}
          onClick={() => updateParam("tab", "ceplan")}
        >
          📋 CEPLAN y Evaluaciones ({evaluaciones.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "alertas" ? "active" : ""}`}
          onClick={() => updateParam("tab", "alertas")}
        >
          📢 Alertas e Informes ({alertas.length + informes.length})
        </button>
      </div>

      {tab === "datos" && (
        <>
          <div className="filters-panel">
            <div className="filter-controls-row">
              <input
                type="text"
                className="input-field"
                value={q}
                onChange={(e) => updateParam("q", e.target.value)}
                placeholder="🔎 Buscar fuente o institución (ENAHO, ESCALE, MEF, BCRP, CEPAL...)"
              />
              {(q || selectedBloques.length > 0) && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSearchParams({ tab: "datos" }, { replace: true })}
                >
                  Limpiar filtros ✕
                </button>
              )}
            </div>
            <div className="filter-chips-row">
              <strong style={{ fontSize: "0.78rem", marginRight: "0.3rem" }}>
                Categorías (multiselección):
              </strong>
              {BLOQUES.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`filter-chip ${selectedBloques.includes(b) ? "selected" : ""}`}
                  onClick={() => toggleMulti("bloques", selectedBloques, b)}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <p style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
            Mostrando <strong>{filteredFuentes.length}</strong> de <strong>{fuentes.length}</strong> fuentes verificadas.
          </p>

          <div className="grid-cards">
            {filteredFuentes.map((f) => {
              const ficha = resolveFichaForItem(fichas, f.ficha_id || f.id, f.url);
              return (
                <article key={f.id} className="apoc-card">
                  <div>
                    <div className="card-meta-row">
                      <span className="badge">{f.tipo.toUpperCase()}</span>
                      <span className="badge badge-green">✓ AUDITADA</span>
                    </div>
                    <div className="card-inst" style={{ marginTop: "0.45rem" }}>
                      {f.institucion} · {f.bloque}
                    </div>
                    <h4 className="card-title" style={{ marginTop: "0.2rem" }}>
                      {f.nombre}
                    </h4>
                    <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                      {f.descripcion_corta}
                    </p>
                  </div>
                  <div className="card-actions">
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                    >
                      Ir a fuente <ExternalLink size={13} />
                    </a>
                    {ficha && (
                      <Link
                        to={`/ficha/${ficha.id}${backQuery ? `?from=${encodeURIComponent(backQuery)}` : ""}`}
                        className="btn-secondary"
                      >
                        <FileText size={13} /> Ficha técnica →
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {tab === "ceplan" && (
        <>
          <section className="apoc-card card-accent-green" style={{ marginBottom: "1.2rem" }}>
            <div className="grid-2" style={{ alignItems: "center" }}>
              <div>
                <img
                  src="/assets/ceplan_previews/bd_politicas_nacionales.png"
                  alt="Vista previa Base de Datos Políticas Nacionales CEPLAN"
                  className="preview-img"
                />
              </div>
              <div>
                <div className="card-meta-row">
                  <span className="badge badge-green">BASE DE DATOS OFICIAL</span>
                  <span className="badge">SINAPLAN · CEPLAN</span>
                </div>
                <h3 className="card-title" style={{ marginTop: "0.5rem", fontSize: "1.2rem" }}>
                  Políticas Nacionales de los Sectores (CEPLAN)
                </h3>
                <p className="card-desc" style={{ marginTop: "0.4rem" }}>
                  Registro maestro oficial del Sistema Nacional de Planeamiento Estratégico con{" "}
                  <strong>51 Políticas Nacionales aprobadas</strong> y <strong>38 en proceso</strong> de
                  actualización o formulación.
                </p>
                <div className="card-actions" style={{ marginTop: "0.85rem" }}>
                  <a
                    href="https://www.gob.pe/institucion/ceplan/informes-publicaciones/7665898-base-de-datos-politicas-nacionales-de-los-sectores"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    Publicación CEPLAN <ExternalLink size={14} />
                  </a>
                  <a
                    href="https://cdn.www.gob.pe/uploads/document/file/9351001/7665898-base-de-datos-politicas-nacionales-de-los-sectores-al-15-10-2026.xlsx?v=1792092865"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    Descargar Excel ↗
                  </a>
                </div>
              </div>
            </div>
          </section>

          <div className="filters-panel">
            <div className="filter-controls-row">
              <input
                type="text"
                className="input-field"
                value={q}
                onChange={(e) => updateParam("q", e.target.value)}
                placeholder="🔎 Buscar evaluación (Juntos, Pensión 65, Cuna Más, Beca 18, PpR...)"
              />
            </div>
            <div className="filter-chips-row">
              <strong style={{ fontSize: "0.78rem", marginRight: "0.3rem" }}>Tipo (multiselección):</strong>
              {evalTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`filter-chip ${selectedEvalTipos.includes(t) ? "selected" : ""}`}
                  onClick={() => toggleMulti("etipos", selectedEvalTipos, t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-cards">
            {filteredEvals.map((ev) => (
              <article key={ev.id} className="apoc-card card-accent-gold">
                <div>
                  <div className="card-meta-row">
                    <span className="badge">
                      {ev.nivel_prioridad === "programa_social" ? "PROGRAMA SOCIAL" : "POLÍTICA PÚBLICA"}
                    </span>
                    <span className="badge badge-gold">
                      {ev.tipo_evaluacion} {ev.anio ? `• ${ev.anio}` : ""}
                    </span>
                  </div>
                  <div className="card-inst" style={{ marginTop: "0.45rem" }}>
                    {ev.programa_o_ambito}
                  </div>
                  <h4 className="card-title" style={{ marginTop: "0.2rem" }}>
                    {ev.titulo}
                  </h4>
                  <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                    {ev.hallazgo_clave}
                  </p>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                    🏛️ {ev.entidad_evaluadora}
                  </div>
                </div>
                {ev.url && (
                  <div className="card-actions">
                    <a href={ev.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Ver evaluación <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      {tab === "alertas" && (
        <div className="grid-2">
          <div>
            <h3 style={{ color: "var(--text-title)" }}>📢 Alertas Institucionales ({alertas.length})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {alertas.slice(0, 20).map((a) => (
                <article key={a.id} className="apoc-card">
                  <div className="card-meta-row">
                    <span className="badge">{a.fuente || "ALERTA"}</span>
                    <span className="badge badge-blue">{a.fecha_iso || ""}</span>
                  </div>
                  <h4 className="card-title">{a.titulo}</h4>
                  <div className="card-actions">
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Abrir fuente <ExternalLink size={13} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{ color: "var(--text-title)" }}>📑 Informes Sectoriales ({informes.length})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {informes.map((inf) => (
                <article key={inf.id} className="apoc-card card-accent-pink">
                  <div className="card-inst">{inf.institucion}</div>
                  <h4 className="card-title">{inf.nombre}</h4>
                  <p className="card-desc">{inf.descripcion_corta}</p>
                  <div className="card-actions">
                    <a href={inf.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Consultar informe <ExternalLink size={13} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
