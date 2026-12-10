import React from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, Mail, Phone } from "lucide-react";

export const SobrePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: "identidad" | "manual" | "leyenda" =
    rawTab === "manual" || rawTab === "leyenda" ? rawTab : "identidad";

  const setTab = (next: "identidad" | "manual" | "leyenda") => {
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Sobre Apocuna Hub</h1>
        <p className="page-lead">
          Propósito institucional, equipo fundador, guía operativa de módulos y sistema editorial{" "}
          <strong>Apocunoso v3</strong>.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones institucionales">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "identidad"}
            className={`tab-btn ${tab === "identidad" ? "active" : ""}`}
            onClick={() => setTab("identidad")}
          >
            Identidad y Propósito
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            className={`tab-btn ${tab === "manual" ? "active" : ""}`}
            onClick={() => setTab("manual")}
          >
            Manual del Sitio
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "leyenda"}
            className={`tab-btn ${tab === "leyenda" ? "active" : ""}`}
            onClick={() => setTab("leyenda")}
          >
            Leyenda de Etiquetas
          </button>
        </div>
      </div>

      {tab === "identidad" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <section className="panel panel-body accent-blue">
            <h2 className="section-heading" style={{ marginTop: 0 }}>
              ¿Por qué nace Apocuna Hub?
            </h2>
            <p className="page-lead" style={{ color: "var(--text-body)" }}>
              <strong>Apocuna</strong> surge como una iniciativa orientada a consolidar un espacio
              abierto de información, análisis y recursos para el estudio y la práctica de la
              ciencia política y la gestión pública en el Perú, transformando datos públicos y
              producción normativa dispersa en evidencia accesible.
            </p>
          </section>

          <div className="grid-2">
            <section className="panel panel-body accent-blue">
              <span className="badge badge-blue">Misión</span>
              <h2 className="card-title card-title-editorial" style={{ marginTop: "0.6rem" }}>
                Democratizar evidencia verificable
              </h2>
              <p className="card-desc" style={{ marginTop: "0.45rem" }}>
                Democratizar el acceso a datos públicos auditados, trazabilidad normativa diaria y
                herramientas de análisis politológico en el Perú, transformando información estatal
                dispersa en evidencia verificable para fortalecer la investigación aplicada y la
                toma de decisiones públicas.
              </p>
            </section>

            <section className="panel panel-body accent-green">
              <span className="badge badge-green">Visión</span>
              <h2 className="card-title card-title-editorial" style={{ marginTop: "0.6rem" }}>
                Observatorio de referencia andina
              </h2>
              <p className="card-desc" style={{ marginTop: "0.45rem" }}>
                Consolidarse como el observatorio digital de referencia en ciencia política, gestión
                pública y políticas basadas en evidencia en el Perú y la región andina, articulando
                rigor metodológico, transparencia institucional y participación académica y
                ciudadana.
              </p>
            </section>
          </div>

          <div className="grid-2">
            <section className="panel panel-body">
              <span className="badge">Origen del nombre · Tahuantinsuyo</span>
              <h2 className="card-title" style={{ marginTop: "0.6rem" }}>
                ¿Qué eran los Apocuna?
              </h2>
              <p className="card-desc" style={{ marginTop: "0.4rem" }}>
                Integraban el Consejo Imperial encargado de asesorar al Sapa Inca y administrar los
                cuatro <em>suyus</em>, articulando el gobierno central con las realidades locales a
                partir de los registros de los <em>quipucamayoc</em> (Rostworowski, 1999; Espinoza
                Soriano, 1997; Murra, 1975).
              </p>
            </section>

            <section className="panel panel-body">
              <span className="badge badge-green">Polity, Politics &amp; Policy</span>
              <h2 className="card-title" style={{ marginTop: "0.6rem" }}>
                El oficio del politólogo
              </h2>
              <p className="card-desc" style={{ marginTop: "0.4rem" }}>
                «Como científico, el politólogo debe saber identificar problemas; como profesional,
                debe coadyuvar a resolverlos» (Barrientos, 2019, p. 12). Apocuna conecta
                instituciones, poder y políticas públicas.
              </p>
            </section>
          </div>

          <div className="grid-2">
            <section className="panel panel-body accent-gold">
              <h2 className="card-title card-title-editorial">Equipo de Apocuna</h2>
              <ul className="read-list">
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
            </section>

            <section className="panel panel-body accent-blue">
              <h2 className="card-title card-title-editorial">Contacto Oficial</h2>
              <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                <strong>José Gastón Silva Ipanaque</strong>
              </p>
              <ul className="read-list" style={{ listStyle: "none", paddingLeft: 0 }}>
                <li style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Phone size={15} aria-hidden="true" />
                  <a href="tel:+51922739533">+51 922 739 533</a>
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Mail size={15} aria-hidden="true" />
                  <a href="mailto:gsilva7516@gmail.com">gsilva7516@gmail.com</a>
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <ExternalLink size={15} aria-hidden="true" />
                  <a
                    href="https://www.linkedin.com/in/jsilv"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    linkedin.com/in/jsilv
                  </a>
                </li>
              </ul>
            </section>
          </div>
        </div>
      )}

      {tab === "manual" && (
        <div className="grid-2">
          <section className="panel panel-body accent-blue">
            <h2 className="card-title">Inicio y Briefing Diario</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              Resumen de las normas más recientes de El Peruano, accesos rápidos por tarea y radar
              temático de noticias con apertura directa en pestaña nueva.
            </p>
          </section>
          <section className="panel panel-body accent-green">
            <h2 className="card-title">Rastrea la Norma</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              Índice tabular filtrable por eje Polity/Policy, periodo mensual y entidad emisora que
              conserva los filtros activos al consultar cualquier ficha normativa.
            </p>
          </section>
          <section className="panel panel-body accent-gold">
            <h2 className="card-title">Políticas, Microdatos y Fichas Técnicas</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              Cada fuente oficial cuenta con ficha metodológica, guía paso a paso con capturas
              reales de acceso, variables y llaves de cruce copiables (<code>UBIGEO</code>,{" "}
              <code>CUI</code>, <code>COD_MOD</code>).
            </p>
          </section>
          <section className="panel panel-body accent-pink">
            <h2 className="card-title">FEN, Biblioteca y Escuela</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              Vigilancia climática y presupuesto PP 0068, ensayos propios con maquetas interactivas,
              revistas arbitradas de Perú y Latinoamérica, cursos abiertos y 11 sistemas LOPE.
            </p>
          </section>
        </div>
      )}

      {tab === "leyenda" && (
        <div className="grid-2">
          <section className="panel panel-body accent-blue">
            <div className="badge-group" style={{ marginBottom: "0.55rem" }}>
              <span className="badge badge-blue">Polity</span>
              <span className="badge badge-green">Policy</span>
            </div>
            <h2 className="card-title">Ejes de Clasificación Normativa</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              <strong>Polity:</strong> organización del Estado, sistemas administrativos y normas
              rectoras. <strong>Policy:</strong> programas sociales, políticas sectoriales e
              intervención pública.
            </p>
          </section>

          <section className="panel panel-body accent-gold">
            <div className="badge-group" style={{ marginBottom: "0.55rem" }}>
              <span className="badge badge-gold">Borrador IA</span>
              <span className="badge badge-neutral">Por verificar</span>
            </div>
            <h2 className="card-title">Trazabilidad y Estado de Verificación</h2>
            <p className="card-desc" style={{ marginTop: "0.35rem" }}>
              <strong>Borrador IA:</strong> síntesis automática contrastada contra el texto oficial
              con huella <code>SHA-256</code>. <strong>Por verificar:</strong> metadato externo
              pendiente de confirmación manual.
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
