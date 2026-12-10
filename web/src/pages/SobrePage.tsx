import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BookMarked,
  Compass,
  ExternalLink,
  FileText,
  Home,
  Landmark,
  Mail,
  Phone,
  Scale,
  Target,
  Users,
  Waves,
} from "lucide-react";

type SobreTab = "identidad" | "manual" | "leyenda";

interface ApaReference {
  author: string;
  title: string;
  details: string;
}

interface LegendChip {
  label: string;
  className: string;
}

interface LegendRow {
  chips: LegendChip[];
  description: React.ReactNode;
}

interface LegendFamily {
  id: string;
  accent: "accent-blue" | "accent-green" | "accent-gold" | "accent-pink";
  badge: string;
  badgeClass: string;
  title: string;
  rows: LegendRow[];
}

const REFERENCIAS_APA: ApaReference[] = [
  {
    author: "Barrientos del Monte, F. (2019).",
    title: "El oficio de politólogo (El rol del politólogo en la sociedad)",
    details: ". Conferencia.",
  },
  {
    author: "Cieza de León, P. (2005).",
    title: "Crónica del Perú: El señorío de los Incas",
    details: " (F. Cantù, Ed.). Biblioteca Ayacucho. (Obra original publicada en 1553).",
  },
  {
    author: "Espinoza Soriano, W. (1997).",
    title: "Los Incas: Economía, sociedad y Estado en la era del Tahuantinsuyo",
    details: " (3.ª ed.). Amaru Editores.",
  },
  {
    author: "Guamán Poma de Ayala, F. (1980).",
    title: "El primer nueva corónica y buen gobierno",
    details:
      " (J. V. Murra y R. Adorno, Eds.). Siglo XXI Editores. (Obra original escrita ca. 1615).",
  },
  {
    author: "Murra, J. V. (1975).",
    title: "Formaciones económicas y políticas del mundo andino",
    details: ". Instituto de Estudios Peruanos (IEP).",
  },
  {
    author: "Pease, F. (1991).",
    title: "Los últimos incas del Cuzco",
    details: ". Alianza Editorial.",
  },
  {
    author: "Rostworowski, M. (1999).",
    title: "Historia del Tahuantinsuyo",
    details: " (2.ª ed.). Instituto de Estudios Peruanos (IEP).",
  },
];

const FAMILIAS_LEYENDA: LegendFamily[] = [
  {
    id: "naturaleza",
    accent: "accent-blue",
    badge: "Cabecera · Naturaleza del recurso",
    badgeClass: "badge badge-blue",
    title: "Tipo y Naturaleza del Recurso",
    rows: [
      {
        chips: [
          { label: "Portal", className: "badge" },
          { label: "Repositorio", className: "badge" },
        ],
        description:
          "Plataforma institucional oficial o archivo documental y bibliográfico en línea.",
      },
      {
        chips: [
          { label: "Microdatos / Serie", className: "badge" },
          { label: "API", className: "badge badge-mono" },
        ],
        description:
          "Bases de datos descargables (ENAHO, ENDES, ESCALE, CEPALSTAT) o interfaz programática.",
      },
      {
        chips: [
          { label: "Norma legal", className: "badge" },
          { label: "Sistema adm.", className: "badge" },
        ],
        description: (
          <>
            Dispositivo oficial de <em>El Peruano</em> o síntesis normativa de los 11 sistemas
            administrativos del Estado (LOPE).
          </>
        ),
      },
      {
        chips: [
          { label: "MOOC / Autoguiado", className: "badge" },
          { label: "Beca", className: "badge" },
        ],
        description:
          "Modalidad de programa formativo abierto o portal oficial de becas y movilidad académica.",
      },
      {
        chips: [
          { label: "Revista", className: "badge" },
          { label: "Congreso", className: "badge" },
          { label: "Memoria congreso", className: "badge" },
        ],
        description:
          "Publicación científica arbitrada, encuentro académico o actas y documentos de trabajo.",
      },
      {
        chips: [
          { label: "Programa social", className: "badge" },
          { label: "Política pública", className: "badge" },
        ],
        description:
          "Evaluación priorizada de intervención social (Juntos, Pensión 65, Cuna Más) o política sectorial y PpR.",
      },
      {
        chips: [
          { label: "Base de datos", className: "badge" },
          { label: "Paper 2026", className: "badge" },
        ],
        description:
          "Registro maestro CEPLAN/SINAPLAN o artículo reciente indexado en gestión y política pública.",
      },
    ],
  },
  {
    id: "frecuencia",
    accent: "accent-green",
    badge: "Cabecera · Cadencia y acceso",
    badgeClass: "badge badge-green",
    title: "Frecuencia de Actualización y Condición",
    rows: [
      {
        chips: [
          { label: "Tiempo real", className: "badge badge-green" },
          { label: "Diaria", className: "badge badge-green" },
        ],
        description:
          "Monitoreo satelital continuo o publicación oficial con actualización diaria.",
      },
      {
        chips: [
          { label: "Semanal", className: "badge badge-blue" },
          { label: "Mensual", className: "badge badge-blue" },
        ],
        description:
          "Reportes epidemiológicos o de coyuntura semanales y boletines o series de frecuencia mensual.",
      },
      {
        chips: [
          { label: "Anual", className: "badge badge-gold" },
          { label: "Permanente", className: "badge badge-neutral" },
        ],
        description:
          "Censos o eventos anuales/bienales y archivos o guías metodológicas de referencia estable.",
      },
      {
        chips: [
          { label: "Gratuito", className: "badge badge-green" },
          { label: "Gratuito (cert. opcional)", className: "badge badge-green" },
        ],
        description:
          "Acceso abierto sin costo; algunos MOOC cobran únicamente por emitir certificado.",
      },
      {
        chips: [
          { label: "Recepción continua", className: "badge badge-green" },
          { label: "Plazo / Consultar", className: "badge badge-gold" },
        ],
        description:
          "Estado de postulación de revistas científicas, convocatorias de congresos o condición sujeta a verificación.",
      },
    ],
  },
  {
    id: "ejes",
    accent: "accent-gold",
    badge: "Señal temática · Normas y FEN",
    badgeClass: "badge badge-gold",
    title: "Ejes Analíticos y Dominios Técnicos",
    rows: [
      {
        chips: [{ label: "Polity", className: "badge badge-blue" }],
        description:
          "Normas sobre arquitectura del Estado, sistemas administrativos, competencias y reforma institucional.",
      },
      {
        chips: [{ label: "Policy", className: "badge badge-green" }],
        description:
          "Normas sobre políticas públicas sectoriales (salud, educación, ambiente, economía, transferencias).",
      },
      {
        chips: [{ label: "Mixto", className: "badge badge-pink" }],
        description:
          "Dispositivos que articulan cambios institucionales y decisiones regulatorias sectoriales.",
      },
      {
        chips: [{ label: "Oceanográfico / Hídrico", className: "badge badge-blue" }],
        description:
          "Plataformas del mar peruano, ENSO, cuencas hidrográficas y reservorios (ENFEN, NOAA, ANA, SUNASS).",
      },
      {
        chips: [
          { label: "Geoespacial", className: "badge badge-green" },
          { label: "Presupuestal", className: "badge badge-gold" },
          { label: "Meteorológico", className: "badge badge-pink" },
        ],
        description:
          "Dominios técnicos del FEN: cartografía de riesgo (SIGRID), gasto (MEF PP 0068) y clima (SENAMHI).",
      },
      {
        chips: [
          { label: "Impacto · Año", className: "badge badge-blue" },
          { label: "Seguimiento · Año", className: "badge badge-green" },
          { label: "EDEP · Año", className: "badge badge-gold" },
          { label: "Implementación · Año", className: "badge badge-pink" },
        ],
        description:
          "Tipo y año de evaluación pública: impacto causal, seguimiento SINAPLAN, diseño presupuestal (EDEP) o implementación.",
      },
      {
        chips: [
          { label: "Inversión pública", className: "badge" },
          { label: "Servicio civil", className: "badge" },
          { label: "Capacidad estatal", className: "badge" },
        ],
        description:
          "Ámbito temático de papers, notas analíticas y ensayos en gestión, administración y política pública.",
      },
    ],
  },
  {
    id: "editorial",
    accent: "accent-pink",
    badge: "Trazabilidad, búsqueda y acciones",
    badgeClass: "badge badge-pink",
    title: "Estado Editorial, Auditoría y Fichas Técnicas",
    rows: [
      {
        chips: [{ label: "Revisado", className: "badge badge-green" }],
        description:
          "Ficha normativa curada o reemplazada manualmente en el repositorio editorial del observatorio.",
      },
      {
        chips: [{ label: "Borrador IA", className: "badge badge-gold" }],
        description:
          "Síntesis automática por IA con citas validadas contra el texto oficial (requiere verificación humana).",
      },
      {
        chips: [{ label: "Radar sin IA", className: "badge badge-blue" }],
        description: (
          <>
            Norma indexada en modo determinístico mediante reglas y huella criptográfica{" "}
            <code>SHA-256</code>.
          </>
        ),
      },
      {
        chips: [{ label: "Auditada / Verificado", className: "badge badge-green" }],
        description:
          "Enlace oficial comprobado mediante verificación automatizada de disponibilidad HTTP.",
      },
      {
        chips: [{ label: "Por verificar", className: "badge badge-neutral" }],
        description:
          "Metadato externo, vigencia o estado de convocatoria pendiente de confirmación manual.",
      },
      {
        chips: [{ label: "Asociado", className: "badge badge-gold" }],
        description:
          "Resultado semántico del buscador global que relaciona siglas, problemas públicos o conceptos afines.",
      },
      {
        chips: [
          { label: "Ficha técnica", className: "badge badge-blue" },
          { label: "Portal oficial", className: "badge" },
        ],
        description: (
          <>
            Acciones al pie de cada tarjeta: apertura interna de la documentación metodológica (
            <code>/ficha/:id</code>) o enlace directo al recurso oficial en pestaña nueva.
          </>
        ),
      },
    ],
  },
];

export const SobrePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: SobreTab =
    rawTab === "manual" || rawTab === "leyenda" ? rawTab : "identidad";

  const setTab = (next: SobreTab) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Sobre Apocuna Hub</h1>
        <p className="page-lead">
          Propósito institucional, sustento histórico y politológico, manual operativo de módulos y
          sistema editorial <strong>Apocunoso v3</strong>.
        </p>
      </header>

      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label="Secciones institucionales">
          <button
            type="button"
            role="tab"
            id="tab-sobre-identidad"
            aria-controls="panel-sobre-identidad"
            aria-selected={tab === "identidad"}
            className={`tab-btn ${tab === "identidad" ? "active" : ""}`}
            onClick={() => setTab("identidad")}
          >
            Identidad y Propósito
          </button>
          <button
            type="button"
            role="tab"
            id="tab-sobre-manual"
            aria-controls="panel-sobre-manual"
            aria-selected={tab === "manual"}
            className={`tab-btn ${tab === "manual" ? "active" : ""}`}
            onClick={() => setTab("manual")}
          >
            Manual del Sitio
          </button>
          <button
            type="button"
            role="tab"
            id="tab-sobre-leyenda"
            aria-controls="panel-sobre-leyenda"
            aria-selected={tab === "leyenda"}
            className={`tab-btn ${tab === "leyenda" ? "active" : ""}`}
            onClick={() => setTab("leyenda")}
          >
            Leyenda de Etiquetas
          </button>
        </div>
      </div>

      {tab === "identidad" && (
        <div
          id="panel-sobre-identidad"
          role="tabpanel"
          aria-labelledby="tab-sobre-identidad"
          className="sobre-stack"
        >
          <section className="panel panel-body accent-blue">
            <div className="sobre-card-head">
              <span className="badge badge-blue">Ciencia política y gestión pública en el Perú</span>
            </div>
            <h2 className="section-heading" style={{ marginTop: 0 }}>
              ¿Por qué nace Apocuna Hub?
            </h2>
            <div className="sobre-prose">
              <p>
                <strong>Apocuna</strong> surge como una iniciativa orientada a consolidar un espacio
                de información, análisis y recursos para el estudio y la práctica de la ciencia
                política y la gestión pública en el Perú. Nuestro propósito es facilitar el acceso a
                evidencia empírica, seguimiento normativo diario, herramientas metodológicas y
                espacios de debate para la comunidad politológica, académica y ciudadana.
              </p>
            </div>
          </section>

          <div className="grid-2">
            <section className="panel panel-body accent-blue">
              <div className="sobre-card-head">
                <span className="badge badge-blue">
                  <Target size={13} aria-hidden="true" />
                  Misión
                </span>
                <span className="badge badge-neutral">Propósito operativo</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Democratizar evidencia verificable
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Democratizar el acceso a datos públicos auditados, trazabilidad normativa diaria y
                  herramientas de análisis politológico en el Perú, transformando información
                  estatal dispersa en evidencia verificable para fortalecer la investigación
                  aplicada y la toma de decisiones públicas.
                </p>
              </div>
            </section>

            <section className="panel panel-body accent-green">
              <div className="sobre-card-head">
                <span className="badge badge-green">
                  <Compass size={13} aria-hidden="true" />
                  Visión
                </span>
                <span className="badge badge-neutral">Horizonte institucional</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Observatorio de referencia andina
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Consolidarse como el observatorio digital de referencia en ciencia política,
                  gestión pública y políticas basadas en evidencia en el Perú y la región andina,
                  articulando rigor metodológico, transparencia institucional y participación
                  académica y ciudadana.
                </p>
              </div>
            </section>
          </div>

          <div className="grid-2">
            <article className="panel panel-body accent-blue">
              <div className="sobre-card-head">
                <span className="badge badge-blue">Historia institucional · Tahuantinsuyo</span>
              </div>
              <h2 className="card-title card-title-editorial">¿Qué eran los Apocuna?</h2>
              <div className="sobre-prose" style={{ marginTop: "0.55rem" }}>
                <p>
                  En la organización política del Tahuantinsuyo, los <strong>Apocuna</strong>{" "}
                  (plural de <em>Apu</em>, «grandes señores» o «autoridades principales») integraban
                  el Consejo Imperial encargado de asesorar al Sapa Inca y administrar los cuatro{" "}
                  <em>suyus</em> del territorio (Rostworowski, 1999).
                </p>
                <p>
                  Su labor consistía en articular el gobierno central con las realidades locales,
                  supervisar la ejecución de obras públicas y tomar decisiones basadas en los
                  registros estadísticos que los <em>quipucamayoc</em> recolectaban en cada región
                  (Espinoza Soriano, 1997; Murra, 1975). Inspirado en esta institución de alta
                  dirección territorial, <strong>APOCUNA</strong> busca traducir los datos públicos
                  y la producción normativa del Perú contemporáneo en evidencia accesible para el
                  análisis y la gestión pública.
                </p>
              </div>
            </article>

            <article className="panel panel-body accent-green">
              <div className="sobre-card-head">
                <span className="badge badge-green">Marco analítico · Polity, Politics &amp; Policy</span>
              </div>
              <h2 className="card-title card-title-editorial">
                ¿Cuál es el oficio del politólogo y el análisis político?
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.55rem" }}>
                <p>
                  La ciencia política contemporánea nos exige comprender la política desde sus
                  múltiples dimensiones. Siguiendo la distinción clásica, el análisis debe abordar
                  la <strong>polity</strong> (las estructuras e instituciones del Estado), la{" "}
                  <strong>politics</strong> (la dinámica del poder, los actores y las elecciones) y
                  las <strong>policies</strong> (las políticas públicas y las decisiones
                  gubernamentales).
                </p>
                <p>
                  En este contexto, el rol de quienes analizan lo público adquiere una doble
                  dimensión: académica y profesional.{" "}
                  <em>
                    «Como científico, el politólogo debe saber identificar problemas, como
                    profesional, debe coadyuvar a resolverlos»
                  </em>{" "}
                  (Barrientos, 2019, p. 12). Apocuna busca ser un puente entre estas esferas,
                  proporcionando insumos tanto para la investigación rigurosamente fundada como para
                  la toma de decisiones informada.
                </p>
              </div>
            </article>

            <article className="panel panel-body accent-gold">
              <div className="sobre-card-head">
                <span className="badge badge-gold">Arquitectura de datos · Ecosistema público</span>
              </div>
              <h2 className="card-title card-title-editorial">
                ¿Cómo mapeamos las organizaciones y recursos?
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.55rem" }}>
                <p>
                  Para cumplir su objetivo, la plataforma integra un mapeo sistemático y auditado de
                  actores y fuentes clave en tres niveles complementarios:
                </p>
                <ul className="read-list">
                  <li>
                    <strong>Instituciones Estatales:</strong> Repositorios de datos abiertos,
                    seguimiento diario de normatividad en <em>El Peruano</em>, sistemas
                    administrativos y estadísticas oficiales.
                  </li>
                  <li>
                    <strong>Centros de Investigación y Think Tanks:</strong> Espacios de producción
                    de conocimiento empírico, evaluación de políticas y documentos de balance.
                  </li>
                  <li>
                    <strong>Redes Académicas y Estudiantiles:</strong> Congresos, revistas
                    arbitradas, becas y asociaciones que fomentan la deliberación y la
                    profesionalización de la disciplina.
                  </li>
                </ul>
              </div>
            </article>

            <article className="panel panel-body accent-pink">
              <div className="sobre-card-head">
                <span className="badge badge-pink">Proyección científica · Apocunoso v3</span>
              </div>
              <h2 className="card-title card-title-editorial">
                ¿Hacia dónde va nuestra discusión científica e identidad?
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.55rem" }}>
                <p>
                  <strong>Apocuna</strong> no es solo un repositorio estático, sino un proyecto vivo
                  que aspira a fomentar una discusión científica permanente. Buscamos expandir el
                  alcance de nuestros indicadores, automatizar la trazabilidad normativa con
                  verificación estricta y propiciar el intercambio de ideas metodológicas y teóricas
                  que contribuyan al fortalecimiento institucional y democrático.
                </p>
                <p>
                  Visualmente, la plataforma adopta el sistema <strong>Apocunoso v3</strong>: una
                  síntesis entre la arquitectura de marcos geométricos, la cartografía amazónica
                  peruana <strong>Kené</strong> del pueblo Shipibo-Konibo (Patrimonio Cultural de la
                  Nación) y la precisión editorial de inspiración suiza con legibilidad verificada
                  WCAG 2.1 AA.
                </p>
              </div>
            </article>
          </div>

          <section className="panel panel-body accent-blue">
            <div className="sobre-card-head">
              <span className="badge badge-blue">
                <BookMarked size={13} aria-hidden="true" />
                Referencias bibliográficas (APA 7.ª edición)
              </span>
              <span className="badge badge-neutral">7 fuentes académicas</span>
            </div>
            <h2 className="card-title card-title-editorial">
              Sustento Histórico y Politológico
            </h2>
            <div className="sobre-refs-grid">
              {REFERENCIAS_APA.map((ref) => (
                <div key={ref.author} className="sobre-ref-item">
                  <span className="sobre-ref-author">{ref.author}</span> <em>{ref.title}</em>
                  {ref.details}
                </div>
              ))}
            </div>
          </section>

          <div className="grid-2">
            <section className="panel panel-body accent-gold">
              <div className="sobre-card-head">
                <span className="badge badge-gold">
                  <Users size={13} aria-hidden="true" />
                  Integración de Apocuna Hub
                </span>
              </div>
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
              <div className="sobre-card-head">
                <span className="badge badge-blue">Canales directos de coordinación</span>
              </div>
              <h2 className="card-title card-title-editorial">Contacto Oficial</h2>
              <p className="card-desc" style={{ marginTop: "0.4rem" }}>
                <strong>José Gastón Silva Ipanaque</strong>
              </p>
              <ul className="sobre-contact-list">
                <li>
                  <Phone size={15} className="sobre-contact-icon" aria-hidden="true" />
                  <a href="tel:+51922739533">+51 922 739 533</a>
                </li>
                <li>
                  <Mail size={15} className="sobre-contact-icon" aria-hidden="true" />
                  <a href="mailto:gsilva7516@gmail.com">gsilva7516@gmail.com</a>
                </li>
                <li>
                  <ExternalLink size={15} className="sobre-contact-icon" aria-hidden="true" />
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
        <div
          id="panel-sobre-manual"
          role="tabpanel"
          aria-labelledby="tab-sobre-manual"
          className="sobre-stack"
        >
          <section className="panel panel-body accent-blue">
            <div className="sobre-card-head">
              <span className="badge badge-blue">Manual operativo · Apocunoso v3</span>
            </div>
            <h2 className="section-heading" style={{ marginTop: 0 }}>
              ¿Cómo utilizar Apocuna Hub paso a paso?
            </h2>
            <div className="sobre-prose">
              <p>
                La barra lateral izquierda agrupa las <strong>7 secciones</strong> del observatorio
                con <strong>subgrupos desplegables</strong> para saltar directamente a cada pestaña
                o bloque, e incluye el selector de apariencia (<strong>Auto</strong>,{" "}
                <strong>Oscuro</strong> y <strong>Claro</strong>) con contraste verificado.
              </p>
              <p>
                Todas las fichas normativas (<code>/norma/:id</code>), fichas técnicas de fuentes (
                <code>/ficha/:id</code>) y notas o ensayos interactivos (<code>/nota/:id</code>)
                cuentan con <strong>enlaces permanentes compartibles (permalinks)</strong> y
                conservación automática de filtros por URL (<code>?tab=...&amp;q=...</code>) para
                regresar sin perder contexto.
              </p>
              <p>
                En la barra superior dispones del <strong>buscador global asociativo</strong>{" "}
                (reconoce siglas, plurales y relaciones temáticas) junto al{" "}
                <strong>Diccionario modal buscable de Siglas</strong> (<code>CEPLAN</code>,{" "}
                <code>LOPE</code>, <code>SIAF</code>, <code>PP 0068</code>, <code>ENAHO</code>).
              </p>
            </div>

            <div className="sobre-kbd-strip" aria-label="Atajos de teclado del buscador global">
              <span className="sobre-kbd-item">
                <kbd className="sobre-kbd">Ctrl K</kbd> o <kbd className="sobre-kbd">/</kbd> Enfocar
                buscador
              </span>
              <span className="sobre-kbd-item">
                <kbd className="sobre-kbd">↑</kbd> <kbd className="sobre-kbd">↓</kbd> Recorrer
                resultados
              </span>
              <span className="sobre-kbd-item">
                <kbd className="sobre-kbd">Enter</kbd> Abrir selección
              </span>
              <span className="sobre-kbd-item">
                <kbd className="sobre-kbd">Esc</kbd> Cerrar resultados o modal
              </span>
            </div>
          </section>

          <div className="grid-2">
            <article className="panel panel-body accent-blue">
              <div className="sobre-card-head">
                <span className="badge badge-blue">
                  <Home size={13} aria-hidden="true" />
                  Portada y coyuntura
                </span>
                <span className="badge badge-mono">/</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Inicio y Briefing Diario
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Concentra el pulso diario de la plataforma en tres bloques diseñados para lectura
                  rápida:
                </p>
                <ul className="read-list">
                  <li>
                    <strong>Briefing Diario y Edición de El Peruano:</strong> Síntesis de las
                    normas legales más recientes, métricas activas de cobertura y acceso directo al
                    índice completo.
                  </li>
                  <li>
                    <strong>Acceso por tarea:</strong> Rutas directas según lo que necesitas hacer
                    (rastrear normas, descargar microdatos, monitorear El Niño o consultar ensayos y
                    sistemas LOPE).
                  </li>
                  <li>
                    <strong>Radar de Noticias temático:</strong> Monitoreo clasificado en{" "}
                    <em>Gestión Pública</em>, <em>Políticas Públicas</em> y{" "}
                    <em>Política y Gobernabilidad</em> con apertura directa en pestaña nueva.
                  </li>
                </ul>
              </div>
              <div className="sobre-module-foot">
                <Link to="/" className="btn-quiet">
                  Ir a Inicio <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>

            <article className="panel panel-body accent-green">
              <div className="sobre-card-head">
                <span className="badge badge-green">
                  <Scale size={13} aria-hidden="true" />
                  Vigilancia regulatoria · El Peruano
                </span>
                <span className="badge badge-mono">/normas</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Rastrea la Norma (Trazabilidad y Verificación)
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Sigue el ciclo completo de las normas legales publicadas en el diario oficial y su
                  contraste en prensa:
                </p>
                <ul className="read-list">
                  <li>
                    <strong>Vista tabla densa paginada y vista tarjetas:</strong> Alterna entre
                    índice tabular de alta densidad y tarjetas analíticas, además de la pestaña de{" "}
                    <em>Monitoreo en Prensa</em>.
                  </li>
                  <li>
                    <strong>Flujo verificable en 5 pasos y huella <code>SHA-256</code>:</strong>{" "}
                    Documenta la recolección diaria, filtros determinísticos, firma{" "}
                    <code>SHA-256</code> y validación de citas contra el texto oficial.
                  </li>
                  <li>
                    <strong>Filtros combinados y fichas analíticas (<code>/norma/:id</code>):</strong>{" "}
                    Filtra por eje <strong>Polity/Policy</strong>, mes y entidad emisora conservando
                    los parámetros en la URL; cada ficha incluye qué dispone, repercusiones y botón
                    para copiar identificador o hash.
                  </li>
                </ul>
              </div>
              <div className="sobre-module-foot">
                <Link to="/normas" className="btn-quiet">
                  Ir a Rastrea la Norma <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>

            <article className="panel panel-body accent-gold">
              <div className="sobre-card-head">
                <span className="badge badge-gold">
                  <Landmark size={13} aria-hidden="true" />
                  Bases de datos y metodología
                </span>
                <span className="badge badge-mono">/datos · /ficha/:id</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Políticas y Datos y Fichas Técnicas
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Integra <strong>37 fuentes auditadas</strong> del Estado y centros de
                  investigación, Políticas Nacionales CEPLAN/SINAPLAN, evaluaciones públicas y
                  alertas:
                </p>
                <ul className="read-list">
                  <li>
                    <strong>Doble acción en tarjetas:</strong> Abre el <em>Portal oficial</em> en
                    pestaña nueva o ingresa a su <em>Ficha técnica</em> metodológica dentro de
                    Apocuna (<code>/ficha/:id</code>).
                  </li>
                  <li>
                    <strong>Lectura editorial (<code>68ch</code>) con capturas reales:</strong> Guía
                    paso a paso de descarga, variables, formatos (<code>.dta</code>,{" "}
                    <code>.sav</code>, <code>.csv</code>), llaves de cruce copiables (
                    <code>UBIGEO</code>, <code>CUI</code>, <code>COD_MOD</code>), precauciones
                    estadísticas y estudios de referencia.
                  </li>
                </ul>
              </div>
              <div className="sobre-module-foot">
                <Link to="/datos" className="btn-quiet">
                  Ir a Políticas y Datos <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>

            <article className="panel panel-body accent-pink">
              <div className="sobre-card-head">
                <span className="badge badge-pink">
                  <Waves size={13} aria-hidden="true" />
                  Clima, biblioteca y formación
                </span>
                <span className="badge badge-mono">/fen · /biblioteca · /escuela</span>
              </div>
              <h2 className="card-title card-title-editorial">
                Monitoreo El Niño, Biblioteca y Escuela y Becas
              </h2>
              <div className="sobre-prose" style={{ marginTop: "0.5rem" }}>
                <p>
                  Tres módulos especializados para vigilancia climática, producción analítica y
                  formación profesional:
                </p>
                <ul className="read-list">
                  <li>
                    <strong>Monitoreo El Niño (<code>/fen</code>):</strong> Visores satelitales y
                    oceanográficos en vivo, radar legal y de prensa de emergencias, seguimiento
                    presupuestal <code>PP 0068 PREVAED</code> y catálogo técnico con fichas.
                  </li>
                  <li>
                    <strong>Biblioteca y Ensayos (<code>/biblioteca</code> y <code>/nota/:id</code>):</strong>{" "}
                    Notas y ensayos interactivos propios primero (<em>Caja Negra</em>,{" "}
                    <em>Traducción de Problemas Públicos</em>,{" "}
                    <em>Gobernanza y Cubo de Rubik 3D</em>), 12 revistas arbitradas de Perú y
                    Latinoamérica, papers recientes y memorias de congresos.
                  </li>
                  <li>
                    <strong>Escuela y Becas (<code>/escuela</code>):</strong> Cursos abiertos y
                    guías metodológicas (MIT, ENAP, CEPAL, BID), los{" "}
                    <strong>11 Sistemas Administrativos (LOPE)</strong>, becas y colegio
                    profesional.
                  </li>
                </ul>
              </div>
              <div className="sobre-module-foot">
                <Link to="/fen" className="btn-quiet">
                  Monitoreo El Niño <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/biblioteca" className="btn-quiet">
                  Biblioteca <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/escuela" className="btn-quiet">
                  Escuela y Becas <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      )}

      {tab === "leyenda" && (
        <div
          id="panel-sobre-leyenda"
          role="tabpanel"
          aria-labelledby="tab-sobre-leyenda"
          className="sobre-stack"
        >
          <section className="panel panel-body accent-blue">
            <div className="sobre-card-head">
              <span className="badge badge-blue">
                <FileText size={13} aria-hidden="true" />
                Sistema unificado de 4 familias · Apocunoso v3
              </span>
            </div>
            <h2 className="section-heading" style={{ marginTop: 0 }}>
              ¿Cómo leer las etiquetas de cualquier tarjeta?
            </h2>
            <div className="sobre-prose">
              <p>
                Cada tarjeta de Apocuna Hub sigue una anatomía espacial fija: en la{" "}
                <strong>cabecera</strong> indica <em>qué tipo de recurso es</em> junto a su{" "}
                <em>frecuencia de actualización o condición</em>; debajo identifica la{" "}
                <strong>institución productora</strong> y el <strong>eje analítico o dominio</strong>
                ; y al pie reúne las acciones de <strong>Ficha técnica</strong> interna y{" "}
                <strong>Portal oficial</strong> en pestaña nueva.
              </p>
            </div>
          </section>

          <div className="grid-2">
            {FAMILIAS_LEYENDA.map((fam) => (
              <article key={fam.id} className={`panel panel-body ${fam.accent}`}>
                <div className="sobre-card-head">
                  <span className={fam.badgeClass}>{fam.badge}</span>
                </div>
                <h2 className="card-title card-title-editorial">{fam.title}</h2>
                <div className="sobre-legend-list">
                  {fam.rows.map((row, idx) => (
                    <div key={`${fam.id}-${idx}`} className="sobre-legend-row">
                      <div className="sobre-legend-chips">
                        {row.chips.map((chip) => (
                          <span key={chip.label} className={chip.className}>
                            {chip.label}
                          </span>
                        ))}
                      </div>
                      <div className="sobre-legend-desc">{row.description}</div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
