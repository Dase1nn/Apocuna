import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";

interface Props {
  bundle: ApocunaBundle;
}

export const EscuelaPage: React.FC<Props> = ({ bundle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [modalidad, setModalidad] = useState("Todas");
  const [costo, setCosto] = useState("Todos");

  // Por requerimiento del usuario: Cursos y Metodología abre primero por defecto
  const tab = (searchParams.get("tab") as "cursos" | "sistemas" | "becas") || "cursos";

  const subsecciones = bundle.catalog?.estudiantes || [];
  const subMap = useMemo(() => {
    const m: Record<string, (typeof subsecciones)[number]> = {};
    for (const s of subsecciones) m[s.id] = s;
    return m;
  }, [subsecciones]);

  const sistemas = subMap["est_sub_5"]?.apuntes || [];
  const tools = subMap["est_sub_2"]?.tarjetas || [];
  const gremio = subMap["est_sub_4"]?.tarjetas || [];
  const cursos = bundle.catalog?.cursos || [];
  const becas = bundle.catalog?.becas || [];

  const updateTab = (t: string) => setSearchParams({ tab: t }, { replace: true });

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
        const blob = normalizeText(`${c.nombre} ${c.proveedor} ${c.tema || ""}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [cursos, modalidad, costo, q]);

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-kicker">FORMACIÓN PÚBLICA, LOPE Y METODOLOGÍA</div>
          <h1 className="hero-title">🎓 Escuela Pública y Becas</h1>
          <p className="hero-subtitle">
            Catálogo de cursos abiertos (MIT OCW, ENAP-SERVIR, BID, CEPAL), guías metodológicas,
            11 Sistemas Administrativos del Estado (LOPE) y becas.
          </p>
        </div>
      </section>

      <div className="grid-4" style={{ marginBottom: "1rem" }}>
        <button type="button" className="kpi-card card-accent-blue" onClick={() => updateTab("cursos")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{cursos.length}</div>
          <div className="kpi-label">🎓 Cursos Abiertos</div>
          <div className="kpi-sub">MIT, ENAP, BID, CEPAL</div>
        </button>
        <button type="button" className="kpi-card card-accent-green" onClick={() => updateTab("sistemas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{sistemas.length}</div>
          <div className="kpi-label">🏛️ Sistemas LOPE</div>
          <div className="kpi-sub">Ley N° 29158</div>
        </button>
        <button type="button" className="kpi-card card-accent-gold" onClick={() => updateTab("cursos")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{tools.length}</div>
          <div className="kpi-label">🛠️ Guías Técnicas</div>
          <div className="kpi-sub">R, Python y evaluación</div>
        </button>
        <button type="button" className="kpi-card card-accent-pink" onClick={() => updateTab("becas")} style={{ textAlign: "left", cursor: "pointer" }}>
          <div className="kpi-val">{becas.length}</div>
          <div className="kpi-label">🏆 Becas y Gremio</div>
          <div className="kpi-sub">PRONABEC, SENAJU y CPOL</div>
        </button>
      </div>

      {/* Orden priorizado: Cursos primero, luego Sistemas del Estado */}
      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "cursos" ? "active" : ""}`}
          onClick={() => updateTab("cursos")}
        >
          🎓 Cursos y Metodología ({cursos.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "sistemas" ? "active" : ""}`}
          onClick={() => updateTab("sistemas")}
        >
          🏛️ Sistemas del Estado ({sistemas.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "becas" ? "active" : ""}`}
          onClick={() => updateTab("becas")}
        >
          🏆 Becas y Colegio ({becas.length})
        </button>
      </div>

      {tab === "cursos" && (
        <>
          <div className="filters-panel">
            <div className="filter-controls-row">
              <input
                type="text"
                className="input-field"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="🔎 Buscar curso o institución (MIT, SERVIR, CEPAL, R, Python...)"
              />
              <select
                className="select-field"
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value)}
              >
                {modalidades.map((m) => (
                  <option key={m} value={m}>
                    Modalidad: {m}
                  </option>
                ))}
              </select>
              <select
                className="select-field"
                value={costo}
                onChange={(e) => setCosto(e.target.value)}
              >
                {costos.map((c) => (
                  <option key={c} value={c}>
                    Costo: {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-cards" style={{ marginBottom: "1.4rem" }}>
            {filteredCursos.map((c) => (
              <article key={c.id} className="apoc-card card-accent-blue">
                <div>
                  <div className="card-meta-row">
                    <span className="badge">{c.modalidad}</span>
                    <span className="badge badge-green">{c.costo}</span>
                  </div>
                  <div className="card-inst" style={{ marginTop: "0.4rem" }}>
                    {c.proveedor} • {c.idioma}
                  </div>
                  <h4 className="card-title">{c.nombre}</h4>
                  {c.tema && (
                    <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                      {c.tema}
                    </p>
                  )}
                </div>
                <div className="card-actions">
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Ir al curso <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {tools.length > 0 && (
            <>
              <h3 style={{ color: "var(--text-title)" }}>🛠️ Caja de Herramientas Metodológicas</h3>
              <div className="grid-3">
                {tools.map((t) => (
                  <article key={t.id} className="apoc-card card-accent-gold">
                    <div>
                      <div className="card-inst">{t.fuente || "Guía"}</div>
                      <h4 className="card-title">{t.titulo}</h4>
                      <p className="card-desc">{t.descripcion}</p>
                    </div>
                    {t.url && (
                      <div className="card-actions">
                        <a href={t.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                          Abrir guía <ExternalLink size={13} />
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === "sistemas" && (
        <>
          <h3 style={{ color: "var(--text-title)" }}>
            🏛️ 11 Sistemas Administrativos del Estado (LOPE — Ley N° 29158)
          </h3>
          <div className="grid-cards">
            {sistemas.map((sis) => (
              <article key={sis.id} className="apoc-card card-accent-green">
                <div>
                  <div className="card-meta-row">
                    <span className="badge badge-green">SISTEMA LOPE</span>
                    {sis.curso && <span className="badge">{sis.curso}</span>}
                  </div>
                  <h4 className="card-title" style={{ marginTop: "0.45rem" }}>
                    {sis.sistema || sis.titulo}
                  </h4>
                  <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                    {sis.resumen}
                  </p>
                  {sis.normativa && (
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>
                      ⚖️ <strong>Normativa rectora:</strong> {sis.normativa}
                    </div>
                  )}
                </div>
                {sis.url && (
                  <div className="card-actions">
                    <a href={sis.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Normativa / Curso <ExternalLink size={13} />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      {tab === "becas" && (
        <div className="grid-2">
          <div>
            <h3 style={{ color: "var(--text-title)" }}>🏆 Portales de Becas y Movilidad</h3>
            {becas.map((b) => (
              <article key={b.id} className="apoc-card card-accent-pink" style={{ marginBottom: "0.75rem" }}>
                <div className="card-inst">{b.institucion}</div>
                <h4 className="card-title">{b.nombre}</h4>
                <div className="card-actions">
                  <a href={b.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Ir al portal <ExternalLink size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div>
            <h3 style={{ color: "var(--text-title)" }}>🤝 Colegiatura y Representación Profesional</h3>
            {gremio.map((g) => (
              <article key={g.id} className="apoc-card card-accent-blue" style={{ marginBottom: "0.75rem" }}>
                <div className="card-inst">{g.institucion || g.fuente}</div>
                <h4 className="card-title">{g.titulo || g.nombre}</h4>
                <p className="card-desc">{g.descripcion || g.descripcion_corta}</p>
                {g.url && (
                  <div className="card-actions">
                    <a href={g.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                      Consultar portal <ExternalLink size={13} />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
