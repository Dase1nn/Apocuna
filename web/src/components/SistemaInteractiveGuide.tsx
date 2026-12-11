import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Cpu,
  GitBranch,
  Landmark,
  Layers,
  Lightbulb,
  Network,
  Wrench,
} from "lucide-react";
import type {
  SistemaConexionDireccion,
  SistemaFicha,
} from "../types/sistema";

interface Props {
  sistema: SistemaFicha;
}

type GuideTab = "ciclo" | "mapa" | "trabas";

function renderDireccionMeta(dir: SistemaConexionDireccion) {
  switch (dir) {
    case "entrada":
      return {
        label: "Entrada al sistema",
        short: "Entrada",
        badgeClass: "badge-blue",
        icon: <ArrowDownLeft size={14} aria-hidden="true" />,
      };
    case "salida":
      return {
        label: "Salida hacia otro sistema",
        short: "Salida",
        badgeClass: "badge-green",
        icon: <ArrowUpRight size={14} aria-hidden="true" />,
      };
    case "bidireccional":
    default:
      return {
        label: "Articulación bidireccional",
        short: "Bidireccional",
        badgeClass: "badge-gold",
        icon: <ArrowLeftRight size={14} aria-hidden="true" />,
      };
  }
}

export const SistemaInteractiveGuide: React.FC<Props> = ({ sistema }) => {
  const { guia_interactiva: guia } = sistema;
  const fases = guia?.fases || [];
  const conexiones = guia?.conexiones_intersistemicas || [];
  const vinculosCP = guia?.vinculos_ciencia_politica || [];
  const cuellos = guia?.cuellos_botella || [];

  const [activeTab, setActiveTab] = useState<GuideTab>("ciclo");
  const [faseIdx, setFaseIdx] = useState<number>(0);
  const [connIdx, setConnIdx] = useState<number>(0);
  const [cpIdx, setCpIdx] = useState<number>(0);
  const [cuelloIdx, setCuelloIdx] = useState<number>(0);

  // Reset interactive selections when switching between LOPE systems
  useEffect(() => {
    setActiveTab("ciclo");
    setFaseIdx(0);
    setConnIdx(0);
    setCpIdx(0);
    setCuelloIdx(0);
  }, [sistema.id]);

  const currentFase = fases[faseIdx] || fases[0];
  const currentConn = conexiones[connIdx] || conexiones[0];
  const currentCP = vinculosCP[cpIdx] || vinculosCP[0];
  const currentCuello = cuellos[cuelloIdx] || cuellos[0];

  return (
    <section
      id="guia-interactiva"
      className="sis-guide-shell panel panel-framed"
      aria-labelledby="sis-guide-heading"
    >
      <div className="kene-strip" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="sis-guide-header">
        <div>
          <h2 id="sis-guide-heading" className="sis-guide-title">
            Guía interactiva del sistema
          </h2>
          {guia?.subtitulo && (
            <p className="sis-guide-sub">{guia.subtitulo}</p>
          )}
        </div>
      </div>

      <div className="sis-guide-tabs-wrap">
        <div
          className="tabs-bar sis-guide-tabs"
          role="tablist"
          aria-label="Dimensiones interactivas del sistema administrativo"
        >
          <button
            type="button"
            role="tab"
            id="tab-sis-ciclo"
            aria-selected={activeTab === "ciclo"}
            aria-controls="panel-sis-ciclo"
            className={`tab-btn ${activeTab === "ciclo" ? "active" : ""}`}
            onClick={() => setActiveTab("ciclo")}
          >
            <Layers size={15} aria-hidden="true" />
            <span>Ciclo y Subsistemas</span>
            <span className="tab-count">{fases.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-sis-mapa"
            aria-selected={activeTab === "mapa"}
            aria-controls="panel-sis-mapa"
            className={`tab-btn ${activeTab === "mapa" ? "active" : ""}`}
            onClick={() => setActiveTab("mapa")}
          >
            <Network size={15} aria-hidden="true" />
            <span>Mapa Intersistémico y Ciencia Política</span>
            <span className="tab-count">{conexiones.length + vinculosCP.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-sis-trabas"
            aria-selected={activeTab === "trabas"}
            aria-controls="panel-sis-trabas"
            className={`tab-btn ${activeTab === "trabas" ? "active" : ""}`}
            onClick={() => setActiveTab("trabas")}
          >
            <AlertTriangle size={15} aria-hidden="true" />
            <span>Dónde se traba en la realidad</span>
            <span className="tab-count">{cuellos.length}</span>
          </button>
        </div>
      </div>

      <div className="sis-guide-body">
        {/* PESTAÑA 1: CICLO Y SUBSISTEMAS */}
        {activeTab === "ciclo" && (
          <div
            id="panel-sis-ciclo"
            role="tabpanel"
            aria-labelledby="tab-sis-ciclo"
            className="sis-tab-panel"
          >
            {fases.length > 0 && currentFase ? (
              <>
                <div
                  className="sis-stepper"
                  role="group"
                  aria-label="Fases o subsistemas"
                >
                  {fases.map((fase, idx) => {
                    const isActive = idx === faseIdx;
                    const stepNum = String(fase.orden ?? idx + 1).padStart(2, "0");
                    return (
                      <button
                        key={`${fase.orden}-${fase.nombre}`}
                        type="button"
                        className={`sis-step-btn ${isActive ? "active" : ""}`}
                        aria-pressed={isActive}
                        onClick={() => setFaseIdx(idx)}
                      >
                        <span className="sis-step-num">{stepNum}</span>
                        <span className="sis-step-name">{fase.nombre}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="sis-detail-card accent-blue">
                  <div className="sis-detail-top">
                    <div>
                      <div className="sis-detail-kicker">
                        Fase {String(currentFase.orden ?? faseIdx + 1).padStart(2, "0")} de{" "}
                        {String(fases.length).padStart(2, "0")}
                      </div>
                      <h3 className="sis-detail-title">{currentFase.nombre}</h3>
                    </div>

                    <div className="sis-step-nav">
                      <button
                        type="button"
                        className="btn-secondary sis-step-arrow"
                        disabled={faseIdx === 0}
                        onClick={() => setFaseIdx((i) => Math.max(0, i - 1))}
                        aria-label="Fase anterior"
                      >
                        <ArrowLeft size={14} aria-hidden="true" />
                        <span>Anterior</span>
                      </button>
                      <button
                        type="button"
                        className="btn-secondary sis-step-arrow"
                        disabled={faseIdx >= fases.length - 1}
                        onClick={() => setFaseIdx((i) => Math.min(fases.length - 1, i + 1))}
                        aria-label="Fase siguiente"
                      >
                        <span>Siguiente</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="sis-meta-grid">
                    <div className="sis-meta-cell">
                      <span className="sis-meta-label">
                        <Calendar size={13} aria-hidden="true" />
                        Periodo / Ventana
                      </span>
                      <span className="sis-meta-val">{currentFase.periodo}</span>
                    </div>
                    <div className="sis-meta-cell">
                      <span className="sis-meta-label">
                        <Building2 size={13} aria-hidden="true" />
                        Actor responsable
                      </span>
                      <span className="sis-meta-val">{currentFase.actor_responsable}</span>
                    </div>
                    <div className="sis-meta-cell">
                      <span className="sis-meta-label">
                        <Cpu size={13} aria-hidden="true" />
                        Soporte informático
                      </span>
                      <span className="sis-meta-val sis-meta-mono">
                        {currentFase.soporte_ti}
                      </span>
                    </div>
                  </div>

                  <p className="sis-detail-prose">{currentFase.explicacion}</p>

                  <div className="sis-io-grid">
                    <div className="sis-io-box">
                      <h4 className="sis-io-heading">Insumos requeridos</h4>
                      <ul className="sis-io-list">
                        {(currentFase.insumos || []).map((ins, i) => (
                          <li key={i}>{ins}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="sis-io-box sis-io-box--out">
                      <h4 className="sis-io-heading">Productos / Salidas</h4>
                      <ul className="sis-io-list">
                        {(currentFase.productos || []).map((prod, i) => (
                          <li key={i}>{prod}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="card-desc">No hay fases registradas para este sistema.</p>
            )}
          </div>
        )}

        {/* PESTAÑA 2: MAPA INTERSISTÉMICO Y CIENCIA POLÍTICA */}
        {activeTab === "mapa" && (
          <div
            id="panel-sis-mapa"
            role="tabpanel"
            aria-labelledby="tab-sis-mapa"
            className="sis-tab-panel sis-mapa-stack"
          >
            {/* Sub-bloque A: Conexiones con otros sistemas LOPE */}
            <div className="sis-subblock">
              <div className="sis-subblock-head">
                <h3 className="sis-subblock-title">
                  <GitBranch size={16} aria-hidden="true" />
                  <span>Articulación con otros Sistemas Administrativos (LOPE)</span>
                </h3>
                <p className="sis-subblock-hint">
                  Selecciona una conexión para ver el mecanismo operativo y saltar a la ficha del
                  sistema vinculado.
                </p>
              </div>

              {conexiones.length > 0 && currentConn && (
                <div className="sis-split-interactive">
                  <div className="sis-selector-col" role="group" aria-label="Conexiones LOPE">
                    {conexiones.map((conn, idx) => {
                      const isActive = idx === connIdx;
                      const meta = renderDireccionMeta(conn.direccion);
                      return (
                        <button
                          key={`${conn.sistema_id}-${idx}`}
                          type="button"
                          className={`sis-choice-card ${isActive ? "active" : ""}`}
                          aria-pressed={isActive}
                          onClick={() => setConnIdx(idx)}
                        >
                          <div className="sis-choice-top">
                            <span className={`badge ${meta.badgeClass}`}>
                              {meta.icon}
                              <span>{meta.short}</span>
                            </span>
                          </div>
                          <span className="sis-choice-title">{conn.sistema_nombre}</span>
                          <span className="sis-choice-sub">{conn.mecanismo}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="sis-detail-card accent-green">
                    {(() => {
                      const meta = renderDireccionMeta(currentConn.direccion);
                      return (
                        <>
                          <div className="badge-group">
                            <span className={`badge ${meta.badgeClass}`}>
                              {meta.icon}
                              <span>{meta.label}</span>
                            </span>
                            <span className="badge badge-mono">{currentConn.sistema_id}</span>
                          </div>
                          <h4 className="sis-detail-title" style={{ marginTop: "0.4rem" }}>
                            {currentConn.sistema_nombre}
                          </h4>
                          <div className="sis-mechanism-box">
                            <span className="sis-meta-label">Mecanismo de articulación</span>
                            <span className="sis-meta-val">{currentConn.mecanismo}</span>
                          </div>
                          <p className="sis-detail-prose">{currentConn.explicacion}</p>
                          <div className="action-row" style={{ marginTop: "0.35rem" }}>
                            <Link
                              to={`/sistema/${currentConn.sistema_id}`}
                              className="btn-primary"
                            >
                              <span>Ir a {currentConn.sistema_nombre}</span>
                              <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* Sub-bloque B: Vínculos con Ciencia Política y Sectores del Estado */}
            <div className="sis-subblock">
              <div className="sis-subblock-head">
                <h3 className="sis-subblock-title">
                  <Landmark size={16} aria-hidden="true" />
                  <span>Vínculo con la Ciencia Política y Sectores del Estado</span>
                </h3>
                <p className="sis-subblock-hint">
                  Explora los marcos conceptuales politológicos y los sectores estatales donde
                  impacta este sistema.
                </p>
              </div>

              {vinculosCP.length > 0 && currentCP && (
                <div className="sis-split-interactive">
                  <div
                    className="sis-selector-col"
                    role="group"
                    aria-label="Áreas de Ciencia Política"
                  >
                    {vinculosCP.map((v, idx) => {
                      const isActive = idx === cpIdx;
                      return (
                        <button
                          key={`${v.area_cp}-${idx}`}
                          type="button"
                          className={`sis-choice-card ${isActive ? "active" : ""}`}
                          aria-pressed={isActive}
                          onClick={() => setCpIdx(idx)}
                        >
                          <span className="sis-choice-title">{v.area_cp}</span>
                          <span className="sis-choice-sub">
                            {(v.sectores_estado || []).slice(0, 2).join(" · ")}
                            {(v.sectores_estado || []).length > 2
                              ? ` +${v.sectores_estado.length - 2}`
                              : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="sis-detail-card accent-pink">
                    <h4 className="sis-detail-title">{currentCP.area_cp}</h4>
                    <p className="sis-detail-prose">{currentCP.explicacion}</p>

                    {(currentCP.sectores_estado || []).length > 0 && (
                      <div className="sis-chip-block">
                        <span className="sis-meta-label">Sectores del Estado involucrados</span>
                        <div className="badge-group">
                          {currentCP.sectores_estado.map((sec, i) => (
                            <span key={i} className="badge badge-blue">
                              {sec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(currentCP.conceptos || []).length > 0 && (
                      <div className="sis-chip-block">
                        <span className="sis-meta-label">Conceptos clave de Ciencia Política</span>
                        <div className="badge-group">
                          {currentCP.conceptos.map((con, i) => (
                            <span key={i} className="badge">
                              {con}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PESTAÑA 3: DÓNDE SE TRABA EN LA REALIDAD */}
        {activeTab === "trabas" && (
          <div
            id="panel-sis-trabas"
            role="tabpanel"
            aria-labelledby="tab-sis-trabas"
            className="sis-tab-panel"
          >
            {cuellos.length > 0 && currentCuello ? (
              <div className="sis-split-interactive">
                <div
                  className="sis-selector-col"
                  role="group"
                  aria-label="Cuellos de botella operativos"
                >
                  {cuellos.map((c, idx) => {
                    const isActive = idx === cuelloIdx;
                    return (
                      <button
                        key={`${c.escenario}-${idx}`}
                        type="button"
                        className={`sis-choice-card ${isActive ? "active" : ""}`}
                        aria-pressed={isActive}
                        onClick={() => setCuelloIdx(idx)}
                      >
                        <div className="sis-choice-top">
                          <span className="badge badge-gold">Traba 0{idx + 1}</span>
                        </div>
                        <span className="sis-choice-title">{c.escenario}</span>
                        <span className="sis-choice-sub">Fase: {c.fase_afectada}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="sis-detail-card accent-gold">
                  <div className="badge-group">
                    <span className="badge badge-gold">Cuello de botella 0{cuelloIdx + 1}</span>
                    <span className="badge">Fase afectada: {currentCuello.fase_afectada}</span>
                  </div>
                  <h3 className="sis-detail-title" style={{ marginTop: "0.35rem" }}>
                    {currentCuello.escenario}
                  </h3>

                  <div className="sis-traba-grid">
                    <div className="sis-traba-box">
                      <span className="sis-meta-label">Síntoma en la práctica</span>
                      <p className="sis-detail-prose">{currentCuello.sintoma}</p>
                    </div>
                    <div className="sis-traba-box">
                      <span className="sis-meta-label">Causa institucional</span>
                      <p className="sis-detail-prose">{currentCuello.causa_institucional}</p>
                    </div>
                  </div>

                  <div className="sis-evidence-callout">
                    <div className="sis-callout-head">
                      <Lightbulb size={15} aria-hidden="true" />
                      <span>Evidencia empírica (2023–2026)</span>
                    </div>
                    <p className="sis-detail-prose">{currentCuello.evidencia_dato}</p>
                  </div>

                  <div className="sis-lever-callout">
                    <div className="sis-callout-head">
                      <Wrench size={15} aria-hidden="true" />
                      <span>Palanca de mejora institucional</span>
                    </div>
                    <p className="sis-detail-prose">{currentCuello.palanca_mejora}</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="card-desc">
                No hay cuellos de botella registrados para este sistema.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
