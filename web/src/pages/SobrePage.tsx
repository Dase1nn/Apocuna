import React, { useState } from "react";

export const SobrePage: React.FC = () => {
  const [tab, setTab] = useState<"identidad" | "manual" | "leyenda">("identidad");

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-banner-inner">
          <div className="hero-kicker">IDENTIDAD, RIGOR METODOLÓGICO Y TRANSPARENCIA</div>
          <h1 className="hero-title">🏛️ Sobre Apocuna: Identidad, Manual y Leyenda</h1>
          <p className="hero-subtitle">
            Propósito institucional, equipo fundador, guía operativa de módulos y gramática visual{" "}
            <code>apocunoso-style</code>.
          </p>
        </div>
      </section>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === "identidad" ? "active" : ""}`}
          onClick={() => setTab("identidad")}
        >
          🏛️ Identidad y Propósito
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "manual" ? "active" : ""}`}
          onClick={() => setTab("manual")}
        >
          🧭 Manual Breve del Sitio
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "leyenda" ? "active" : ""}`}
          onClick={() => setTab("leyenda")}
        >
          🏷️ Leyenda de Etiquetas
        </button>
      </div>

      {tab === "identidad" && (
        <>
          <section className="apoc-card card-accent-blue" style={{ marginBottom: "1rem" }}>
            <span className="badge badge-blue">00 · PROPÓSITO GENERAL</span>
            <h2 className="card-title">¿Por qué nace Apocuna Hub?</h2>
            <p className="card-desc">
              <strong>Apocuna</strong> surge como una iniciativa orientada a consolidar un espacio de
              información, análisis y recursos para el estudio y la práctica de la ciencia política y la
              gestión pública en el Perú, transformando datos públicos y producción normativa dispersa en
              evidencia accesible.
            </p>
          </section>

          <div className="grid-2" style={{ marginBottom: "1rem" }}>
            <article className="apoc-card card-accent-blue">
              <span className="badge badge-blue">🎯 MISIÓN</span>
              <h3 className="card-title">Misión</h3>
              <p className="card-desc">
                Democratizar el acceso a datos públicos auditados, trazabilidad normativa diaria y
                herramientas de análisis politológico en el Perú, transformando información estatal
                dispersa en evidencia verificable para fortalecer la investigación aplicada y la toma de
                decisiones públicas.
              </p>
            </article>
            <article className="apoc-card card-accent-green">
              <span className="badge badge-green">🔭 VISIÓN</span>
              <h3 className="card-title">Visión</h3>
              <p className="card-desc">
                Consolidarse como el observatorio digital de referencia en ciencia política, gestión
                pública y políticas basadas en evidencia en el Perú y la región andina, articulando
                rigor metodológico, transparencia institucional y participación académica y ciudadana.
              </p>
            </article>
          </div>

          <div className="grid-2" style={{ marginBottom: "1rem" }}>
            <article className="apoc-card">
              <span className="badge">PASO 01 · TAHUANTINSUYO</span>
              <h3 className="card-title">¿Qué eran los Apocuna?</h3>
              <p className="card-desc">
                Integraban el Consejo Imperial encargado de asesorar al Sapa Inca y administrar los
                cuatro <em>suyus</em>, articulando el gobierno central con las realidades locales a
                partir de los registros de los <em>quipucamayoc</em> (Rostworowski, 1999; Espinoza
                Soriano, 1997; Murra, 1975).
              </p>
            </article>
            <article className="apoc-card">
              <span className="badge badge-green">PASO 02 · POLITY, POLITICS &amp; POLICY</span>
              <h3 className="card-title">El oficio del politólogo</h3>
              <p className="card-desc">
                «Como científico, el politólogo debe saber identificar problemas; como profesional, debe
                coadyuvar a resolverlos» (Barrientos, 2019, p. 12). Apocuna conecta instituciones, poder
                y políticas públicas.
              </p>
            </article>
          </div>

          <div className="grid-2">
            <article className="apoc-card card-accent-gold">
              <span className="badge badge-gold">06 · EQUIPO</span>
              <h3 className="card-title">Equipo de Apocuna</h3>
              <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
                <li>
                  <strong>José Gastón Silva Ipanaque</strong>
                </li>
                <li>
                  <strong>Gabriel Stefano Ancajima Raymundo</strong>
                </li>
                <li>
                  <strong>Mario Alfonso Lanao De La Torre</strong>
                </li>
              </ul>
            </article>

            <article className="apoc-card card-accent-blue">
              <span className="badge badge-blue">07 · CONTACTO</span>
              <h3 className="card-title">Contacto Oficial</h3>
              <p className="card-desc">
                <strong>José Gastón Silva Ipanaque</strong>
              </p>
              <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
                <li>
                  <strong>Teléfono:</strong> <a href="tel:+51922739533">+51 922 739 533</a>
                </li>
                <li>
                  <strong>Correo:</strong>{" "}
                  <a href="mailto:gsilva7516@gmail.com">gsilva7516@gmail.com</a>
                </li>
                <li>
                  <strong>LinkedIn:</strong>{" "}
                  <a href="https://www.linkedin.com/in/jsilv" target="_blank" rel="noopener noreferrer">
                    linkedin.com/in/jsilv ↗
                  </a>
                </li>
              </ul>
            </article>
          </div>
        </>
      )}

      {tab === "manual" && (
        <div className="grid-2">
          <article className="apoc-card card-accent-blue">
            <span className="badge badge-blue">MÓDULO 01</span>
            <h3 className="card-title">Inicio y Radar Automatizado</h3>
            <p className="card-desc">
              Acceso rápido a los 4 frentes clave, KPIs en vivo, boletín de El Peruano y carruseles
              temáticos con apertura directa en pestaña nueva.
            </p>
          </article>
          <article className="apoc-card card-accent-green">
            <span className="badge badge-green">MÓDULO 02</span>
            <h3 className="card-title">Rastrea la Norma (Multiselección)</h3>
            <p className="card-desc">
              Filtros combinables por eje Polity/Policy, mes y entidades que conservan tu búsqueda al
              regresar desde cualquier ficha analítica.
            </p>
          </article>
          <article className="apoc-card card-accent-gold">
            <span className="badge badge-gold">MÓDULO 03</span>
            <h3 className="card-title">Políticas, Microdatos y Fichas Técnicas</h3>
            <p className="card-desc">
              Cada base oficial incluye Ficha Técnica con guía paso a paso, capturas reales de acceso,
              variables y llaves de cruce (<code>UBIGEO</code>, <code>CUI</code>, <code>COD_MOD</code>).
            </p>
          </article>
          <article className="apoc-card card-accent-pink">
            <span className="badge badge-pink">MÓDULOS 04–06</span>
            <h3 className="card-title">FEN, Biblioteca y Escuela</h3>
            <p className="card-desc">
              Vigilancia climática y PP 0068, ensayos propios con maquetas interactivas, revistas
              latinoamericanas, cursos abiertos y 11 sistemas administrativos LOPE.
            </p>
          </article>
        </div>
      )}

      {tab === "leyenda" && (
        <div className="grid-2">
          <article className="apoc-card card-accent-blue">
            <span className="badge badge-blue">POLITY / POLICY</span>
            <h3 className="card-title">Ejes de Clasificación Normativa</h3>
            <p className="card-desc">
              <strong>POLITY:</strong> organización del Estado, sistemas administrativos y normas rectoras.{" "}
              <strong>POLICY:</strong> programas sociales, políticas sectoriales e intervención pública.
            </p>
          </article>
          <article className="apoc-card card-accent-green">
            <span className="badge badge-green">BORRADOR IA / AUDITADA</span>
            <h3 className="card-title">Trazabilidad y Verificación</h3>
            <p className="card-desc">
              <strong>✓ AUDITADA:</strong> URL comprobada. <strong>BORRADOR IA:</strong> síntesis
              automática validada contra el texto oficial con huella <code>SHA-256</code>.
            </p>
          </article>
        </div>
      )}
    </div>
  );
};
