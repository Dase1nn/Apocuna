import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Flame,
  HeartPulse,
  Radar,
  ShieldAlert,
  Sparkles,
  Users,
  Waves,
  Wrench,
} from "lucide-react";
import type { ApocunaBundle, ObservatorioCatalogo } from "../types/apocuna";
import { normalizeText } from "../lib/searchEngine";
import { formatHumanDate } from "../lib/formatters";

interface Props {
  bundle: ApocunaBundle;
}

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

const FALLBACK_META: Record<
  "seguridad" | "salud" | "conflictividad",
  {
    badge: string;
    accentClass: string;
    nombre: string;
    subtitulo: string;
    enfoque: string;
  }
> = {
  seguridad: {
    badge: "Seguridad · Orden Interno",
    accentClass: "accent-blue",
    nombre: "Observatorio de Seguridad Ciudadana y Criminalidad",
    subtitulo:
      "DATA-CRIM, SIDPOL, estadísticas penitenciarias INPE, proyectos ciudadanos y PP 0030.",
    enfoque:
      "Integra victimización, registros policiales y penitenciarios, observatorios regionales de crimen organizado e iniciativas abiertas de la comunidad peruana.",
  },
  salud: {
    badge: "Salud Pública · Sanidad",
    accentClass: "accent-green",
    nombre: "Observatorio de Salud Pública, Vigilancia y Sanidad",
    subtitulo:
      "SUSALUD, DIGEMID, INS, vigilancia epidemiológica, sanidad agropecuaria/pesquera y OMS/OPS.",
    enfoque:
      "Combina monitoreo de servicios sanitarios, precios y stock de medicamentos, carga de enfermedad global y sub-bloque diferenciado de sanidad agropecuaria y pesquera.",
  },
  conflictividad: {
    badge: "Conflictividad · Zonas Calientes",
    accentClass: "accent-gold",
    nombre: "Observatorio de Conflictividad, Infraestructura y Macro",
    subtitulo:
      "Planes de Infraestructura + Marco Macroeconómico para anticipar zonas calientes territoriales.",
    enfoque:
      "Cruza cartera de infraestructura (PNISC/APP/OxI), Marco Macroeconómico Multianual, canon/regalías y fiscalización ambiental (OEFA/SENACE/GEOCATMIN) con mapas de la sociedad civil.",
  },
};

export const ObservatoriosHubPage: React.FC<Props> = ({ bundle }) => {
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
    const fenPapers = (topPapersMap.fen || []).length;

    const fenCard: HubCardDescriptor = {
      slug: "fen",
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

    const buildSlugCard = (
      slug: "seguridad" | "salud" | "conflictividad",
      icon: React.ReactNode
    ): HubCardDescriptor => {
      const obs = obsBySlug.get(slug);
      const fb = FALLBACK_META[slug];
      const refs = obs?.referencias_apocuna;
      const radarCount = countRadarMatches(
        bundle,
        refs?.norma_entidades || [],
        refs?.radar_keywords || []
      );
      return {
        slug,
        to: `/observatorio/${slug}`,
        badge: fb.badge,
        accentClass: fb.accentClass,
        icon,
        nombre: obs?.nombre || fb.nombre,
        subtitulo: obs?.subtitulo || fb.subtitulo,
        enfoque: obs?.enfoque_experto || fb.enfoque,
        visoresCount: (obs?.visores_principales || []).length,
        comunidadCount: (obs?.proyectos_comunidad || []).length,
        herramientasCount: (obs?.caja_herramientas || []).length,
        radarCount,
        papersCount: (topPapersMap[slug] || []).length,
        visoresTabUrl: `/observatorio/${slug}?tab=visores`,
        herramientasTabUrl: `/observatorio/${slug}?tab=herramientas`,
        radarTabUrl: `/observatorio/${slug}?tab=radar`,
      };
    };

    const list: HubCardDescriptor[] = [
      fenCard,
      buildSlugCard("seguridad", <ShieldAlert size={20} aria-hidden="true" />),
      buildSlugCard("salud", <HeartPulse size={20} aria-hidden="true" />),
      buildSlugCard("conflictividad", <Flame size={20} aria-hidden="true" />),
    ];

    // Any additional future observatorios automatically surface here
    for (const extra of observatorios) {
      if (!["fen", "seguridad", "salud", "conflictividad"].includes(extra.slug)) {
        const refs = extra.referencias_apocuna;
        list.push({
          slug: extra.slug,
          to: `/observatorio/${extra.slug}`,
          badge: extra.nombre_corto,
          accentClass: "accent-blue",
          icon: <Radar size={20} aria-hidden="true" />,
          nombre: extra.nombre,
          subtitulo: extra.subtitulo,
          enfoque: extra.enfoque_experto || extra.subtitulo,
          visoresCount: (extra.visores_principales || []).length,
          comunidadCount: (extra.proyectos_comunidad || []).length,
          herramientasCount: (extra.caja_herramientas || []).length,
          radarCount: countRadarMatches(
            bundle,
            refs?.norma_entidades || [],
            refs?.radar_keywords || []
          ),
          papersCount: (topPapersMap[extra.slug] || []).length,
          visoresTabUrl: `/observatorio/${extra.slug}?tab=visores`,
          herramientasTabUrl: `/observatorio/${extra.slug}?tab=herramientas`,
          radarTabUrl: `/observatorio/${extra.slug}?tab=radar`,
        });
      }
    }

    return list;
  }, [bundle, observatorios, topPapersMap]);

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
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="badge-group" style={{ marginBottom: "0.45rem" }}>
          <span className="badge badge-blue">Observatorios Especializados · Perú y Global</span>
          <span className="badge badge-green">Cero duplicidad · Fuentes verificadas</span>
        </div>
        <h1 className="page-title">Observatorios Temáticos</h1>
        <p className="page-lead">
          Cuatro salas de vigilancia e investigación aplicada que reúnen visores oficiales,
          iniciativas abiertas de la comunidad peruana, caja de herramientas, radar normativo y
          literatura científica más citada.
        </p>

        <div className="metric-strip" aria-label="Totales de los observatorios">
          <div className="metric-inline-link">
            <strong>{cards.length}</strong>
            <span>observatorios activos</span>
          </div>
          <div className="metric-inline-link">
            <strong>{totals.visores}</strong>
            <span>visores principales</span>
          </div>
          <div className="metric-inline-link">
            <strong>{totals.comunidad}</strong>
            <span>proyectos comunidad Perú</span>
          </div>
          <div className="metric-inline-link">
            <strong>{totals.herramientas}</strong>
            <span>herramientas curadas</span>
          </div>
          <div className="metric-inline-link">
            <strong>{totals.papers}</strong>
            <span>papers Top 5 indexados</span>
          </div>
        </div>
      </header>

      <section className="obs-hub-grid" aria-label="Catálogo de observatorios">
        {cards.map((card) => (
          <article
            key={card.slug}
            className={`apoc-card apoc-card--interactive obs-hub-card ${card.accentClass}`}
          >
            <div className="obs-hub-card-top">
              <div className="card-meta-row" style={{ marginBottom: 0 }}>
                <span className="badge badge-blue">{card.badge}</span>
                {card.papersCount > 0 && (
                  <span className="badge badge-gold">Top {card.papersCount} Papers</span>
                )}
              </div>
              <span className="obs-hub-icon" aria-hidden="true">
                {card.icon}
              </span>
            </div>

            <h2 className="card-title card-title-editorial">{card.nombre}</h2>
            <p className="card-desc">{card.subtitulo}</p>
            <p className="obs-hub-enfoque">{card.enfoque}</p>

            <div className="obs-hub-counters" aria-label={`Métricas de ${card.nombre}`}>
              <div className="obs-hub-counter">
                <strong>{card.visoresCount}</strong>
                <span>Visores</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.comunidadCount}</strong>
                <span>Comunidad</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.herramientasCount}</strong>
                <span>Herramientas</span>
              </div>
              <div className="obs-hub-counter">
                <strong>{card.radarCount}</strong>
                <span>En radar</span>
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
              <Link to={card.herramientasTabUrl} className="obs-shortcut-chip">
                <Wrench size={13} aria-hidden="true" />
                <span>Herramientas</span>
              </Link>
              <Link to={card.radarTabUrl} className="obs-shortcut-chip">
                <BookOpen size={13} aria-hidden="true" />
                <span>Radar y Papers</span>
              </Link>
            </div>

            <div className="card-actions" style={{ marginTop: "auto" }}>
              <Link to={card.to} className="btn-primary">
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
              <Link to="/normas">El Peruano</Link>, complementado cada mes con los 5 artículos
              científicos más citados (últimos 2 años) en Ciencia Política y Políticas Públicas vía
              OpenAlex / Crossref.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
