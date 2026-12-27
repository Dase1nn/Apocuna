import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Flame,
  GraduationCap,
  HeartPulse,
  Landmark,
  Microscope,
  Radar,
  Scale,
  ShieldAlert,
  Sparkles,
  Sprout,
  Users,
  Vote,
  Waves,
  Wrench,
} from "lucide-react";
import type { ApocunaBundle, ObservatorioCatalogo } from "../types/apocuna";
import { resolveTopPapersBucket } from "../types/observatorio";
import { OBSERVATORIO_AXES, type ObservatorioAxisId } from "../types/user";
import { normalizeText } from "../lib/searchEngine";
import { formatHumanDate } from "../lib/formatters";

interface Props {
  bundle: ApocunaBundle;
}

type AxisFilter = "todos" | ObservatorioAxisId;

const FEN_KEYWORDS = [
  "nino",
  "enfen",
  "senamhi",
  "indeci",
  "lluv",
  "desastre",
  "emergenc",
  "cenepred",
  "ana ",
  "hidric",
  "prevaed",
  "anin",
  "riesgo",
];

function countRadarMatches(
  bundle: ApocunaBundle,
  entidades: string[] = [],
  keywords: string[] = []
): number {
  const entNorms = entidades.map(normalizeText).filter(Boolean);
  const kwNorms = keywords.map(normalizeText).filter(Boolean);
  if (entNorms.length === 0 && kwNorms.length === 0) return 0;

  const matches = (txt: string, ent?: string) => {
    const eNorm = normalizeText(ent || "");
    if (eNorm && entNorms.some((en) => eNorm.includes(en))) return true;
    const tNorm = normalizeText(txt);
    return kwNorms.some((kw) => tNorm.includes(kw));
  };

  let count = 0;
  for (const n of bundle.live_feeds?.normas_oficiales || []) {
    if (
      matches(
        `${n.sumilla || ""} ${n.subtema || ""} ${n.que_dispone || ""}`,
        n.entidad
      )
    ) {
      count += 1;
    }
  }
  const press = [
    ...(bundle.live_feeds?.noticias || []),
    ...(bundle.live_feeds?.normas_prensa || []),
    ...(bundle.live_feeds?.polity_alertas || []),
  ];
  for (const item of press) {
    if (matches(`${item.titulo} ${item.resumen || ""} ${item.fuente || ""}`, item.entidad)) {
      count += 1;
    }
  }
  return count;
}

interface HubCardDescriptor {
  slug: string;
  axis: ObservatorioAxisId;
  to: string;
  badge: string;
  accentClass: string;
  icon: React.ReactNode;
  nombre: string;
  subtitulo: string;
  enfoque: string;
  visoresCount: number;
  comunidadCount: number;
  herramientasCount: number;
  radarCount: number;
  papersCount: number;
  visoresTabUrl: string;
  herramientasTabUrl: string;
  radarTabUrl: string;
}

interface ObsDescriptorMeta {
  axis: ObservatorioAxisId;
  badge: string;
  accentClass: string;
  icon: React.ReactNode;
  nombre: string;
  subtitulo: string;
  enfoque: string;
}

const ORDERED_NON_FEN_SLUGS = [
  "seguridad",
  "salud",
  "conflictividad",
  "integridad",
  "infraestructura",
  "educacion",
  "capital_humano",
  "electoral",
  "democracia",
  "trabajo",
  "agro_alimentaria",
] as const;

const OBS_META_MAP: Record<string, ObsDescriptorMeta> = {
  seguridad: {
    axis: "estado",
    badge: "Seguridad · Orden Interno",
    accentClass: "accent-blue",
    icon: <ShieldAlert size={20} aria-hidden="true" />,
    nombre: "Observatorio de Seguridad Ciudadana y Criminalidad",
    subtitulo:
      "DATA-CRIM, SIDPOL, estadísticas penitenciarias INPE, proyectos ciudadanos y PP 0030.",
    enfoque:
      "Integra victimización, registros policiales y penitenciarios, observatorios regionales de crimen organizado e iniciativas abiertas de la comunidad peruana.",
  },
  salud: {
    axis: "sociedad",
    badge: "Salud Pública · Sanidad",
    accentClass: "accent-green",
    icon: <HeartPulse size={20} aria-hidden="true" />,
    nombre: "Observatorio de Salud Pública, Vigilancia y Sanidad",
    subtitulo:
      "SUSALUD, DIGEMID, INS, vigilancia epidemiológica, sanidad agropecuaria/pesquera y OMS/OPS.",
    enfoque:
      "Combina monitoreo de servicios sanitarios, precios y stock de medicamentos, carga de enfermedad global y sub-bloque diferenciado de sanidad agropecuaria y pesquera.",
  },
  conflictividad: {
    axis: "territorio",
    badge: "Conflictividad · Zonas Calientes",
    accentClass: "accent-gold",
    icon: <Flame size={20} aria-hidden="true" />,
    nombre: "Observatorio de Conflictividad, Infraestructura y Macro",
    subtitulo:
      "Planes de Infraestructura + Marco Macroeconómico para anticipar zonas calientes territoriales.",
    enfoque:
      "Cruza cartera de infraestructura (PNISC/APP/OxI), Marco Macroeconómico Multianual, canon/regalías y fiscalización ambiental (OEFA/SENACE/GEOCATMIN) con mapas de la sociedad civil.",
  },
  integridad: {
    axis: "estado",
    badge: "Integridad · Justicia · OECE",
    accentClass: "accent-blue",
    icon: <Scale size={20} aria-hidden="true" />,
    nombre: "Observatorio de Integridad, Justicia y Contrataciones",
    subtitulo:
      "CONOSCE/OECE, SEACE, Índice de Capacidad Preventiva (ICP), RNSSC, UIF-Perú, CPI y V-Dem.",
    enfoque:
      "Articula contratación pública, integridad preventiva, sanciones administrativas, transparencia judicial e iniciativas ciudadanas de control en el Perú.",
  },
  infraestructura: {
    axis: "territorio",
    badge: "Infraestructura · Conectividad",
    accentClass: "accent-gold",
    icon: <Building2 size={20} aria-hidden="true" />,
    nombre: "Observatorio de Infraestructura, Transporte y Conectividad",
    subtitulo:
      "INFOBRAS, SSI Invierte.pe, OSITRAN, PUNKU-OSIPTEL, ONSV, APN y World Bank LPI.",
    enfoque:
      "Monitorea obras paralizadas, ejecución físico-financiera por CUI, concesiones de transporte, movimiento portuario y brechas de conectividad digital.",
  },
  educacion: {
    axis: "sociedad",
    badge: "Educación · Aprendizajes",
    accentClass: "accent-green",
    icon: <GraduationCap size={20} aria-hidden="true" />,
    nombre: "Observatorio de Educación",
    subtitulo:
      "SICRECE/UMC, SUNEDU, Identicole, SINEACE, OECD PISA, UNESCO UIS y PP 0090.",
    enfoque:
      "Articula resultados de aprendizaje, calidad universitaria, acreditación, infraestructura escolar y evidencia comparada de educación básica, técnica y superior.",
  },
  capital_humano: {
    axis: "sociedad",
    badge: "Capital Humano · I+D",
    accentClass: "accent-blue",
    icon: <Microscope size={20} aria-hidden="true" />,
    nombre: "Observatorio de Capital Humano, Habilidades e I+D",
    subtitulo:
      "Mi Carrera, RENACYT/CTI Vitae, InfoMIDIS DIT, PROCIENCIA, World Bank HCI y GII.",
    enfoque:
      "Reúne evidencia sobre desarrollo infantil temprano, retorno de habilidades, producción científica, financiamiento I+D y brechas de talento.",
  },
  electoral: {
    axis: "estado",
    badge: "Sistema Electoral · Partidos",
    accentClass: "accent-gold",
    icon: <Vote size={20} aria-hidden="true" />,
    nombre: "Observatorio Electoral y de Partidos Políticos",
    subtitulo:
      "ONPE, ROP, resultados electorales, financiamiento partidario, padrón e IDEA Internacional.",
    enfoque:
      "Sigue procesos electorales, organizaciones políticas, fiscalización de campañas, participación ciudadana y estándares comparados.",
  },
  democracia: {
    axis: "estado",
    badge: "Democracia · Derechos",
    accentClass: "accent-blue",
    icon: <Landmark size={20} aria-hidden="true" />,
    nombre: "Observatorio de Calidad Democrática y Derechos",
    subtitulo:
      "Estado de derecho, libertad de prensa, IPYS, LAPOP, Latinobarómetro e índices globales.",
    enfoque:
      "Analiza institucionalidad democrática, garantías ciudadanas, opinión pública, pluralismo informativo y controles constitucionales.",
  },
  trabajo: {
    axis: "sociedad",
    badge: "Trabajo · Previsión Social",
    accentClass: "accent-green",
    icon: <Briefcase size={20} aria-hidden="true" />,
    nombre: "Observatorio de Trabajo, Informalidad y Previsión",
    subtitulo:
      "MTPE, SUNAFIL, OSEL, empleo formal e informal, remuneraciones, AFP/ONP y SST.",
    enfoque:
      "Monitorea dinámica laboral, inspección de trabajo, brechas de formalización, cobertura previsional y seguridad y salud ocupacional.",
  },
  agro_alimentaria: {
    axis: "territorio",
    badge: "Agro · Pesca · Alimentación",
    accentClass: "accent-green",
    icon: <Sprout size={20} aria-hidden="true" />,
    nombre: "Observatorio Agro, Pesca y Seguridad Alimentaria",
    subtitulo:
      "MIDAGRI, SIEA, SISAP, CENAGRO, IMARPE, FAOSTAT y alertas alimentarias WFP.",
    enfoque:
      "Conecta producción agropecuaria y pesquera, precios mayoristas, vulnerabilidad alimentaria y sostenibilidad de cadenas rurales.",
  },
};

export const ObservatoriosHubPage: React.FC<Props> = ({ bundle }) => {
  const [selectedAxis, setSelectedAxis] = useState<AxisFilter>("todos");
  const observatorios = bundle.catalog?.observatorios || [];
  const topPapersMap = bundle.live_feeds?.observatorios_top_papers?.observatorios || {};
  const papersUpdated =
    bundle.live_feeds?.observatorios_top_papers?.generated_at_utc ||
    bundle.live_feeds?.observatorios_top_papers?.actualizado_utc;

  const cards = useMemo<HubCardDescriptor[]>(() => {
    const obsBySlug = new Map<string, ObservatorioCatalogo>();
    for (const o of observatorios) {
      if (o?.slug) obsBySlug.set(o.slug, o);
    }

    const fenTools = bundle.catalog?.fen_catalogo?.master_tools || [];
    const fenRadar = countRadarMatches(bundle, [], FEN_KEYWORDS);
    const fenPapers = resolveTopPapersBucket(topPapersMap.fen).total;

    const fenCard: HubCardDescriptor = {
      slug: "fen",
      axis: "territorio",
      to: "/fen",
      badge: "GRD · SINAGERD · El Niño",
      accentClass: "accent-blue",
      icon: <Waves size={20} aria-hidden="true" />,
      nombre: "Observatorio El Niño y Gestión del Riesgo (GRD)",
      subtitulo:
        "Satélite GOES-19, alertas ENFEN/SENAMHI, SIGRID v3, CAMI Yaku y seguimiento PP 0068.",
      enfoque:
        "Monitoreo hidrometeorológico y geoespacial en tiempo real del SINAGERD conectado con declaratorias de emergencia y ejecución presupuestal PREVAED.",
      visoresCount: 5,
      comunidadCount: 0,
      herramientasCount: fenTools.length,
      radarCount: fenRadar,
      papersCount: fenPapers,
      visoresTabUrl: "/fen?tab=visores",
      herramientasTabUrl: "/fen?tab=catalogo",
      radarTabUrl: "/fen?tab=radar",
    };

    const list: HubCardDescriptor[] = [fenCard];
    const addedSlugs = new Set<string>(["fen"]);

    const buildCatalogCard = (obs: ObservatorioCatalogo): HubCardDescriptor => {
      const meta = OBS_META_MAP[obs.slug];
      const refs = obs.referencias_apocuna;
      const radarCount = countRadarMatches(
        bundle,
        refs?.norma_entidades || [],
        refs?.radar_keywords || []
      );
      return {
        slug: obs.slug,
        axis: meta?.axis || "estado",
        to: `/observatorio/${obs.slug}`,
        badge: meta?.badge || obs.nombre_corto,
        accentClass: meta?.accentClass || "accent-blue",
        icon: meta?.icon || <Radar size={20} aria-hidden="true" />,
        nombre: obs.nombre || meta?.nombre || obs.nombre_corto,
        subtitulo: obs.subtitulo || meta?.subtitulo || "",
        enfoque: obs.enfoque_experto || meta?.enfoque || obs.subtitulo,
        visoresCount: (obs.visores_principales || []).length,
        comunidadCount: (obs.proyectos_comunidad || []).length,
        herramientasCount: (obs.caja_herramientas || []).length,
        radarCount,
        papersCount: resolveTopPapersBucket(topPapersMap[obs.slug]).total,
        visoresTabUrl: `/observatorio/${obs.slug}?tab=visores`,
        herramientasTabUrl: `/observatorio/${obs.slug}?tab=catalogo`,
        radarTabUrl: `/observatorio/${obs.slug}?tab=radar`,
      };
    };

    // Show ONLY observatorios that actually exist in bundle.catalog.observatorios (no empty placeholders)
    for (const slug of ORDERED_NON_FEN_SLUGS) {
      const obs = obsBySlug.get(slug);
      if (obs) {
        list.push(buildCatalogCard(obs));
        addedSlugs.add(slug);
      }
    }

    // Any additional future observatorios automatically surface here
    for (const extra of observatorios) {
      if (extra?.slug && !addedSlugs.has(extra.slug)) {
        list.push(buildCatalogCard(extra));
        addedSlugs.add(extra.slug);
      }
    }

    return list;
  }, [bundle, observatorios, topPapersMap]);

  const axisCounts = useMemo(() => {
    const counts: Record<AxisFilter, number> = {
      todos: cards.length,
      territorio: 0,
      estado: 0,
      sociedad: 0,
    };
    for (const card of cards) {
      counts[card.axis] += 1;
    }
    return counts;
  }, [cards]);

  const visibleCards = useMemo(() => {
    if (selectedAxis === "todos") return cards;
    return cards.filter((c) => c.axis === selectedAxis);
  }, [cards, selectedAxis]);

  const totals = useMemo(() => {
    return cards.reduce(
      (acc, c) => ({
        visores: acc.visores + c.visoresCount,
        comunidad: acc.comunidad + c.comunidadCount,
        herramientas: acc.herramientas + c.herramientasCount,
        papers: acc.papers + c.papersCount,
      }),
      { visores: 0, comunidad: 0, herramientas: 0, papers: 0 }
    );
  }, [cards]);

  return (
    <div className="obs-hub-page">
      <header className="page-header">
        <h1 className="page-title">Observatorios Temáticos</h1>
        <p className="page-lead">
          {cards.length} salas especializadas ({totals.visores} visores, {totals.herramientas}{" "}
          herramientas, {totals.comunidad} proyectos comunitarios y {totals.papers} papers Top 5
          Perú y Global) con la misma estructura editorial que Monitoreo El Niño.
        </p>

        <div className="obs-axis-filters" role="group" aria-label="Filtrar observatorios por eje temático">
          <button
            type="button"
            className={`chip-btn obs-axis-chip ${selectedAxis === "todos" ? "active" : ""}`}
            aria-pressed={selectedAxis === "todos"}
            onClick={() => setSelectedAxis("todos")}
          >
            <span>Todos</span>
            <span className="obs-axis-count">{axisCounts.todos}</span>
          </button>
          {OBSERVATORIO_AXES.map((axis) => (
            <button
              key={axis.id}
              type="button"
              className={`chip-btn obs-axis-chip ${selectedAxis === axis.id ? "active" : ""}`}
              aria-pressed={selectedAxis === axis.id}
              title={axis.label}
              onClick={() => setSelectedAxis(axis.id)}
            >
              <span>{axis.chipLabel}</span>
              <span className="obs-axis-count">{axisCounts[axis.id]}</span>
            </button>
          ))}
        </div>
      </header>

      <section className="obs-hub-grid" aria-label="Catálogo de observatorios">
        {visibleCards.map((card) => (
          <article
            key={card.slug}
            className={`apoc-card apoc-card--interactive obs-hub-card ${card.accentClass}`}
          >
            <div className="obs-hub-card-top">
              <div className="card-meta-row" style={{ marginBottom: 0 }}>
                <span className="badge badge-blue">{card.badge}</span>
                {card.comunidadCount > 0 && (
                  <span className="badge badge-green">
                    {card.comunidadCount} comunidad Perú
                  </span>
                )}
              </div>
              <span className="obs-hub-icon" aria-hidden="true">
                {card.icon}
              </span>
            </div>

            <h2 className="card-title card-title-editorial">{card.nombre}</h2>
            <p className="card-desc obs-hub-sub">{card.subtitulo}</p>

            <div className="obs-hub-counters" aria-label={`Métricas de ${card.nombre}`}>
              <div className="obs-hub-counter">
                <strong>{card.visoresCount}</strong>
                <span>Visores</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.radarCount}</strong>
                <span>En radar</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.herramientasCount}</strong>
                <span>Herramientas</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.papersCount}</strong>
                <span>Papers</span>
              </div>
            </div>

            <div className="obs-hub-shortcuts">
              <Link to={card.visoresTabUrl} className="obs-shortcut-chip">
                <Users size={13} aria-hidden="true" />
                <span>Visores</span>
              </Link>
              <Link to={card.radarTabUrl} className="obs-shortcut-chip">
                <BookOpen size={13} aria-hidden="true" />
                <span>Radar y Papers</span>
              </Link>
              <Link to={card.herramientasTabUrl} className="obs-shortcut-chip">
                <Wrench size={13} aria-hidden="true" />
                <span>Presupuesto y Catálogo</span>
              </Link>
            </div>

            <div className="card-actions" style={{ marginTop: "auto" }}>
              <Link to={card.to} className="btn-secondary">
                Abrir observatorio
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="panel panel-framed obs-hub-methodology" aria-label="Actualización automática">
        <div className="panel-body obs-hub-method-row">
          <div className="obs-hub-method-copy">
            <div className="badge-group" style={{ marginBottom: "0.4rem" }}>
              <span className="badge badge-green">
                <Sparkles size={12} aria-hidden="true" />
                Curaduría viva + Actualización mensual
              </span>
              {papersUpdated && (
                <span className="badge badge-mono">
                  Papers: {formatHumanDate(papersUpdated)}
                </span>
              )}
            </div>
            <h2 className="card-title">
              Arquitectura sin duplicidades y evidencia científica verificada
            </h2>
            <p className="card-desc" style={{ marginBottom: 0 }}>
              Cada observatorio cruza referencias directas hacia las fichas metodológicas de{" "}
              <Link to="/datos">Políticas y Datos</Link>, los 11{" "}
              <Link to="/escuela?tab=sistemas">Sistemas LOPE</Link> y el radar diario de{" "}
              <Link to="/normas">El Peruano</Link>, complementado cada mes con los 5 artículos más
              citados sobre Perú y los 5 más citados a nivel global (últimos 2 años) en Ciencia
              Política y Políticas Públicas vía OpenAlex / Crossref.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
