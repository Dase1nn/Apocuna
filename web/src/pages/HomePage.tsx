import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  Database,
  ExternalLink,
  Flame,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  Microscope,
  Radar,
  Scale,
  Settings2,
  ShieldAlert,
  Sparkles,
  Sprout,
  Vote,
  Waves,
  Wrench,
} from "lucide-react";
import type {
  ApocunaBundle,
  FeedItem,
  FichaTecnica,
  NormaOficial,
  ObservatorioCatalogo,
} from "../types/apocuna";
import { resolveTopPapersBucket } from "../types/observatorio";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";
import {
  ALL_LOPE_OPTIONS,
  getAreaSummaryLabel,
  getObservatorioSlugsForIntereses,
  getPersonalizationKeywords,
  getRoleLabel,
  type ObservatorioAreaSlug,
} from "../types/user";
import { normalizeText } from "../lib/searchEngine";
import {
  cleanNewsSummary,
  formatEntityName,
  formatHumanDate,
} from "../lib/formatters";
import { NormasCountdown } from "../components/NormasCountdown";

interface Props {
  bundle: ApocunaBundle;
}

type NewsTab = "gestion" | "politicas_publicas" | "politica";

const GRD_KEYWORDS = [
  "emergencia",
  "riesgo",
  "desastre",
  "nino",
  "fen",
  "lluvia",
  "inundaci",
  "cenepred",
  "indeci",
  "senamhi",
  "anin",
  "clima",
  "ambient",
  "agua",
  "territori",
  "pp 0068",
  "infraestructura",
  "gobierno regional",
];

const GRD_VISOR_CARDS = [
  {
    id: "enfen",
    entidad: "ENFEN · IMARPE",
    estado: "Alerta oficial",
    titulo: "Estado del Sistema de Alerta El Niño (ICEN / Niño 1+2)",
    descripcion:
      "Comunicados oficiales sobre temperatura superficial del mar, ondas Kelvin y probabilidad de eventos El Niño / La Niña.",
    url: "https://enfen.imarpe.gob.pe/",
    cta: "Abrir ENFEN",
  },
  {
    id: "senamhi",
    entidad: "SENAMHI · GOES-19",
    estado: "Tiempo real",
    titulo: "Satélite GOES-19, Avisos Meteorológicos e Hidrología",
    descripcion:
      "Imágenes infrarrojas cada 10 minutos, alertas de lluvias intensas, activación de quebradas y monitoreo de caudales.",
    url: "https://www.senamhi.gob.pe/?p=satelites-goes19",
    cta: "Abrir SENAMHI",
  },
  {
    id: "sigrid",
    entidad: "CENEPRED · SIGRID v3",
    estado: "Geoespacial",
    titulo: "SIGRID — Escenarios de Riesgo y Población Expuesta",
    descripcion:
      "Visor cartográfico oficial del SINAGERD para cruzar peligros por inundación o movimientos en masa con viviendas e infraestructura.",
    url: "https://sigrid.cenepred.gob.pe/sigridv3/",
    cta: "Abrir SIGRID v3",
  },
  {
    id: "coen",
    entidad: "INDECI · COEN / SINPAD",
    estado: "Emergencias",
    titulo: "Reportes COEN y Registro Nacional de Emergencias",
    descripcion:
      "Seguimiento operativo de declaratorias de emergencia, daños a medios de vida y respuesta humanitaria en regiones.",
    url: "https://www.gob.pe/indeci",
    cta: "Abrir COEN / INDECI",
  },
] as const;

const GRD_LOPE_ROUTE = [
  {
    id: "apunte_004",
    to: "/sistema/apunte_004",
    tag: "Inversión Pública",
    titulo: "Invierte.pe",
    enfoque: "Proyectos de prevención, IOARR de emergencia y reconstrucción con resiliencia.",
  },
  {
    id: "apunte_001",
    to: "/sistema/apunte_001",
    tag: "Finanzas y PP 0068",
    titulo: "Presupuesto Público",
    enfoque: "Programa Presupuestal PP 0068 (PREVAED) y créditos suplementarios ante desastres.",
  },
  {
    id: "apunte_003",
    to: "/sistema/apunte_003",
    tag: "Planeamiento",
    titulo: "SINAPLAN / CEPLAN",
    enfoque: "Política Nacional de GRD al 2050 (PNGRD) y planes de desarrollo territorial.",
  },
  {
    id: "apunte_005",
    to: "/sistema/apunte_005",
    tag: "Integridad",
    titulo: "Control Gubernamental",
    enfoque: "Control concurrente de la Contraloría en obras de prevención y compras de emergencia.",
  },
] as const;

type NonFenObservatorioSlug = Exclude<ObservatorioAreaSlug, "fen">;

const OBS_HOME_META: Record<
  NonFenObservatorioSlug,
  {
    titulo: string;
    subtitulo: string;
    badge: string;
    accentClass: string;
  }
> = {
  seguridad: {
    titulo: "Observatorio de Seguridad Ciudadana y Orden Interno",
    subtitulo: "DATA-CRIM, SIDPOL, INPE, proyectos comunitarios peruanos y PP 0030.",
    badge: "Seguridad · Orden Interno",
    accentClass: "accent-blue",
  },
  salud: {
    titulo: "Observatorio de Salud Pública, Vigilancia y Sanidad",
    subtitulo: "SUSALUD, DIGEMID, INS, vigilancia epidemiológica, SENASA/SANIPES y OMS/OPS.",
    badge: "Salud Pública · Sanidad",
    accentClass: "accent-green",
  },
  conflictividad: {
    titulo: "Observatorio de Conflictividad, Infraestructura y Macro",
    subtitulo: "Zonas calientes: Planes de Infraestructura + Marco Macroeconómico, OEFA y SENACE.",
    badge: "Conflictividad · Zonas Calientes",
    accentClass: "accent-gold",
  },
  integridad: {
    titulo: "Observatorio de Integridad, Justicia y Contrataciones",
    subtitulo: "CONOSCE/OECE, SEACE, Índice de Capacidad Preventiva (ICP), RNSSC, UIF-Perú, CPI y V-Dem.",
    badge: "Integridad · Justicia · OECE",
    accentClass: "accent-blue",
  },
  infraestructura: {
    titulo: "Observatorio de Infraestructura, Transporte y Conectividad",
    subtitulo: "INFOBRAS, SSI Invierte.pe, OSITRAN, PUNKU-OSIPTEL, ONSV, APN y World Bank LPI.",
    badge: "Infraestructura · Conectividad",
    accentClass: "accent-gold",
  },
  educacion: {
    titulo: "Observatorio de Educación",
    subtitulo: "SICRECE/UMC, SUNEDU, Identicole, SINEACE, OECD PISA, UNESCO UIS y PP 0090.",
    badge: "Educación · Aprendizajes",
    accentClass: "accent-green",
  },
  capital_humano: {
    titulo: "Observatorio de Capital Humano, Habilidades e I+D",
    subtitulo: "Mi Carrera, RENACYT/CTI Vitae, InfoMIDIS DIT, PROCIENCIA, World Bank HCI y GII.",
    badge: "Capital Humano · I+D",
    accentClass: "accent-blue",
  },
  electoral: {
    titulo: "Observatorio Electoral y de Partidos Políticos",
    subtitulo: "ONPE, ROP, financiamiento partidario, resultados electorales e IDEA Internacional.",
    badge: "Sistema Electoral · Partidos",
    accentClass: "accent-gold",
  },
  democracia: {
    titulo: "Observatorio de Calidad Democrática y Derechos",
    subtitulo: "Estado de derecho, libertad de prensa, IPYS, LAPOP, Latinobarómetro e índices globales.",
    badge: "Democracia · Derechos",
    accentClass: "accent-blue",
  },
  trabajo: {
    titulo: "Observatorio de Trabajo, Informalidad y Previsión",
    subtitulo: "MTPE, SUNAFIL, OSEL, empleo formal e informal, salarios, AFP/ONP y SST.",
    badge: "Trabajo · Previsión Social",
    accentClass: "accent-green",
  },
  agro_alimentaria: {
    titulo: "Observatorio Agro, Pesca y Seguridad Alimentaria",
    subtitulo: "MIDAGRI, SIEA, SISAP, CENAGRO, IMARPE, FAOSTAT y alertas alimentarias WFP.",
    badge: "Agro · Pesca · Alimentación",
    accentClass: "accent-green",
  },
};

export const HomePage: React.FC<Props> = ({ bundle }) => {
  const { profile, isPersonalizedActive, setViewMode } = useAuth();
  const { bookmarks } = useBookmarks();
  const [newsTab, setNewsTab] = useState<NewsTab>("politicas_publicas");
  const [visibleLimit, setVisibleLimit] = useState(6);

  const activeKeywords = useMemo(() => {
    const kws = getPersonalizationKeywords(profile?.intereses);
    return kws.length > 0 ? kws : GRD_KEYWORDS;
  }, [profile?.intereses]);

  const matchesProfileKeywords = (text: string): boolean => {
    const normalized = normalizeText(text);
    return activeKeywords.some((kw) => normalized.includes(kw));
  };

  const personalizedLopeCards = useMemo(() => {
    const chosenIds = profile?.intereses?.sistemas_lope || [];
    if (chosenIds.length > 0) {
      return chosenIds
        .map((id) => ALL_LOPE_OPTIONS.find((opt) => opt.id === id))
        .filter((x): x is (typeof ALL_LOPE_OPTIONS)[number] => Boolean(x))
        .slice(0, 4)
        .map((opt) => ({
          id: opt.id,
          to: `/sistema/${opt.id}`,
          tag: opt.nombre.includes("(") ? opt.nombre.split("(")[1].replace(")", "") : "LOPE",
          titulo: opt.nombre.split(" (")[0],
          enfoque: opt.relevanciaGrd,
        }));
    }
    return GRD_LOPE_ROUTE;
  }, [profile?.intereses?.sistemas_lope]);

  const personalizedObsSlugs = useMemo(
    () => getObservatorioSlugsForIntereses(profile?.intereses),
    [profile?.intereses]
  );

  const promotedNonFenObservatorios = useMemo(() => {
    const slugs = personalizedObsSlugs.filter(
      (s): s is NonFenObservatorioSlug => s !== "fen"
    );
    const catalogObs = bundle.catalog?.observatorios || [];
    const papersMap = bundle.live_feeds?.observatorios_top_papers?.observatorios || {};
    return slugs.map((slug) => {
      const obs: ObservatorioCatalogo | undefined = catalogObs.find((o) => o.slug === slug);
      const fb = OBS_HOME_META[slug];
      return {
        slug,
        obs,
        titulo: obs?.nombre || fb.titulo,
        subtitulo: obs?.subtitulo || fb.subtitulo,
        badge: fb.badge,
        accentClass: fb.accentClass,
        topVisores: (obs?.visores_principales || []).slice(0, 3),
        comunidadCount: (obs?.proyectos_comunidad || []).length,
        toolsCount: (obs?.caja_herramientas || []).length,
        papersCount: resolveTopPapersBucket(papersMap[slug]).total,
      };
    });
  }, [personalizedObsSlugs, bundle.catalog?.observatorios, bundle.live_feeds?.observatorios_top_papers]);

  const noticias = bundle.live_feeds?.noticias || [];
  const oficiales = bundle.live_feeds?.normas_oficiales || [];
  const polityAlertas = bundle.live_feeds?.polity_alertas || [];
  const fuentes = bundle.catalog?.fuentes || [];
  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const cursos = bundle.catalog?.cursos || [];
  const becas = bundle.catalog?.becas || [];
  const eventos = bundle.catalog?.eventos || [];
  const oportunidadesTotal = cursos.length + becas.length + eventos.length;

  const latestNorms = useMemo(() => oficiales.slice(0, 3), [oficiales]);

  const grdNormsData = useMemo(() => {
    const matched: NormaOficial[] = [];
    const matchedIds = new Set<string>();
    for (const n of oficiales) {
      const blob = `${n.entidad || ""} ${n.sumilla || ""} ${n.subtema || ""} ${n.que_dispone || ""} ${n.motivo_clasificacion || ""}`;
      if (matchesProfileKeywords(blob)) {
        matched.push(n);
        matchedIds.add(n.id);
      }
    }
    const usedFallback = matched.length < 3;
    const items: Array<{ norm: NormaOficial; isFallback: boolean }> = matched
      .slice(0, 5)
      .map((norm) => ({ norm, isFallback: false }));

    if (usedFallback) {
      const highPriority = oficiales.filter(
        (n) => !matchedIds.has(n.id) && (n.prioridad || "").toLowerCase() === "alta"
      );
      const rest = oficiales.filter(
        (n) => !matchedIds.has(n.id) && (n.prioridad || "").toLowerCase() !== "alta"
      );
      for (const candidate of [...highPriority, ...rest]) {
        if (items.length >= 4) break;
        items.push({ norm: candidate, isFallback: true });
      }
    }
    return { items, matchedCount: matched.length, usedFallback };
  }, [oficiales, activeKeywords]);

  const grdAlerts = useMemo(() => {
    const combined = [...polityAlertas, ...noticias];
    const matched = combined.filter((item) =>
      matchesProfileKeywords(`${item.titulo} ${item.resumen || ""} ${item.fuente || ""} ${item.entidad || ""}`)
    );
    if (matched.length >= 2) {
      return { items: matched.slice(0, 4), isFallback: false };
    }
    const seen = new Set(matched.map((x) => x.id));
    const fallback = combined.filter((x) => !seen.has(x.id)).slice(0, Math.max(0, 4 - matched.length));
    return { items: [...matched, ...fallback].slice(0, 4), isFallback: matched.length === 0 };
  }, [noticias, polityAlertas, activeKeywords]);

  const grdFichas = useMemo(() => {
    const scored = fichas.map((f: FichaTecnica) => {
      const blob = normalizeText(
        `${f.nombre} ${f.institucion} ${f.categoria || ""} ${f.resumen_ejecutivo || ""} ${(f.aliases || []).join(" ")}`
      );
      let score = 0;
      if (matchesProfileKeywords(blob)) score += 3;
      if (blob.includes("sigrid") || blob.includes("cenepred") || blob.includes("senamhi") || blob.includes("enfen")) score += 4;
      if (blob.includes("siaf") || blob.includes("mef") || blob.includes("ceplan") || blob.includes("inei") || blob.includes("enaho")) score += 2;
      return { f, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((x) => x.f);
  }, [fichas]);

  const methodCoursesCount = useMemo(() => {
    return cursos.filter((c) => {
      const blob = normalizeText(`${c.nombre} ${c.tema || ""} ${c.proveedor}`);
      return blob.includes("python") || blob.includes(" r ") || blob.includes("datos") || blob.includes("estad") || blob.includes("politic");
    }).length;
  }, [cursos]);

  const groupedNews = useMemo(() => {
    const groups: Record<NewsTab, FeedItem[]> = {
      gestion: [],
      politicas_publicas: [],
      politica: [],
    };
    for (const item of noticias) {
      const cat = (item.categoria || "").toLowerCase();
      if (cat.includes("gest")) groups.gestion.push(item);
      else if (cat.includes("politicas") || cat.includes("políticas"))
        groups.politicas_publicas.push(item);
      else groups.politica.push(item);
    }
    return groups;
  }, [noticias]);

  const effectiveTab: NewsTab =
    groupedNews[newsTab].length > 0
      ? newsTab
      : groupedNews.politicas_publicas.length > 0
      ? "politicas_publicas"
      : groupedNews.gestion.length > 0
      ? "gestion"
      : "politica";

  const activeNews = groupedNews[effectiveTab];
  const visibleNews = activeNews.slice(0, visibleLimit);

  const handleTabChange = (next: NewsTab) => {
    setNewsTab(next);
    setVisibleLimit(6);
  };

  if (isPersonalizedActive && profile) {
    const firstName = (profile.displayName || "Usuario").trim().split(/\s+/)[0];
    const focusLabel = profile.subEnfoqueLabel || getAreaSummaryLabel(profile.intereses);
    const roleLabel = getRoleLabel(profile.perfil);
    const showFenBlock = Boolean(profile.intereses?.alertas_fen);

    return (
      <div className="grd-home">
        <header className="page-header grd-hero">
          <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
            <span />
            <span />
            <span />
            <span />
          </div>

          <div className="grd-hero-top">
            <div className="badge-group">
              <span className="badge badge-green">
                <Sparkles size={12} aria-hidden="true" />
                {roleLabel} · {focusLabel}
              </span>
              <span className="badge badge-blue">Modo Personalizado</span>
            </div>

            <div className="grd-hero-actions">
              <Link to="/guardados" className="btn-secondary">
                <Bookmark size={14} aria-hidden="true" />
                Guardados ({bookmarks.length})
              </Link>
              <Link to="/cuenta" className="btn-secondary">
                <Settings2 size={14} aria-hidden="true" />
                Mi perfil
              </Link>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => setViewMode("base")}
              >
                Ver en Modo Base
              </button>
            </div>
          </div>

          <h1 className="page-title">Tu espacio: {getAreaSummaryLabel(profile.intereses)}</h1>
          <p className="page-lead">
            Hola, {firstName}. Normativa filtrada y sistemas clave según tu perfil de {roleLabel}.
          </p>

          <div className="metric-strip" aria-label="Resumen de tu ruta personalizada">
            {promotedNonFenObservatorios.length > 0 && (
              <a href="#obs-personalizados" className="metric-inline-link">
                <strong>{promotedNonFenObservatorios.length}</strong>
                <span>
                  {promotedNonFenObservatorios.length === 1
                    ? "observatorio promovido"
                    : "observatorios promovidos"}
                </span>
              </a>
            )}
            {showFenBlock && (
              <a href="#grd-radar" className="metric-inline-link">
                <strong>4</strong>
                <span>visores FEN en vivo</span>
              </a>
            )}
            <a href="#grd-normas" className="metric-inline-link">
              <strong>{grdNormsData.matchedCount}</strong>
              <span>normas afines</span>
            </a>
            <a href="#grd-sistemas" className="metric-inline-link">
              <strong>{personalizedLopeCards.length}</strong>
              <span>sistemas LOPE</span>
            </a>
            <Link to="/guardados" className="metric-inline-link">
              <strong>{bookmarks.length}</strong>
              <span>guardados</span>
            </Link>
          </div>
        </header>

        {/* BLOQUE PROMOVIDO: Observatorios temáticos elegidos (Seguridad / Salud / Conflictividad) */}
        {promotedNonFenObservatorios.length > 0 && (
          <section
            id="obs-personalizados"
            className="grd-section"
            aria-labelledby="obs-personalizados-heading"
          >
            <div className="section-head-bar">
              <div>
                <div className="grd-section-eyebrow">Observatorios Prioritarios</div>
                <h2 id="obs-personalizados-heading" className="section-heading">
                  Tus Observatorios Curados
                </h2>
                <p className="section-sub" style={{ marginBottom: 0 }}>
                  Acceso directo a visores, comunidad peruana, caja de herramientas, radar legal y
                  Top 5 Perú + Global de artículos científicos según tus áreas seleccionadas.
                </p>
              </div>
              <Link to="/observatorios" className="btn-secondary">
                <Radar size={14} aria-hidden="true" />
                Todos los observatorios
              </Link>
            </div>

            <div className="obs-home-promoted-grid">
              {promotedNonFenObservatorios.map((item) => {
                const OBS_ICON_MAP = {
                  seguridad: ShieldAlert,
                  salud: HeartPulse,
                  conflictividad: Flame,
                  integridad: Scale,
                  infraestructura: Building2,
                  educacion: GraduationCap,
                  capital_humano: Microscope,
                  electoral: Vote,
                  democracia: Landmark,
                  trabajo: Briefcase,
                  agro_alimentaria: Sprout,
                } as const;
                const IconComp = OBS_ICON_MAP[item.slug] || Radar;
                return (
                  <article
                    key={item.slug}
                    className={`panel panel-framed obs-home-promoted-card ${item.accentClass}`}
                  >
                    <div className="panel-body obs-home-promoted-body">
                      <div className="obs-hub-card-top">
                        <div className="badge-group">
                          <span className="badge badge-blue">{item.badge}</span>
                          {item.papersCount > 0 && (
                            <span className="badge badge-gold">
                              {item.papersCount} Papers
                            </span>
                          )}
                          {item.comunidadCount > 0 && (
                            <span className="badge badge-green">
                              {item.comunidadCount} comunidad Perú
                            </span>
                          )}
                        </div>
                        <span className="obs-hub-icon" aria-hidden="true">
                          <IconComp size={19} />
                        </span>
                      </div>

                      <h3 className="card-title card-title-editorial">{item.titulo}</h3>
                      <p className="card-desc">{item.subtitulo}</p>

                      {item.obs?.pilar_analitico && (
                        <div className="obs-home-pilar-pill">
                          <strong>Pilar:</strong> {item.obs.pilar_analitico.titulo}
                        </div>
                      )}

                      {item.topVisores.length > 0 && (
                        <div className="obs-home-visors-mini">
                          {item.topVisores.map((v) => (
                            <a
                              key={v.id}
                              href={v.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="obs-home-visor-link"
                            >
                              <span>
                                <strong>{v.entidad}:</strong> {v.titulo}
                              </span>
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      )}

                      <div className="obs-hub-shortcuts">
                        <Link
                          to={`/observatorio/${item.slug}?tab=visores`}
                          className="obs-shortcut-chip"
                        >
                          <Radar size={13} aria-hidden="true" />
                          <span>Visores ({item.obs?.visores_principales?.length || 0})</span>
                        </Link>
                        <Link
                          to={`/observatorio/${item.slug}?tab=radar`}
                          className="obs-shortcut-chip"
                        >
                          <BookOpen size={13} aria-hidden="true" />
                          <span>Radar y Papers</span>
                        </Link>
                        <Link
                          to={`/observatorio/${item.slug}?tab=catalogo`}
                          className="obs-shortcut-chip"
                        >
                          <Wrench size={13} aria-hidden="true" />
                          <span>Presupuesto y Catálogo ({item.toolsCount})</span>
                        </Link>
                      </div>

                      <div className="action-row" style={{ marginTop: "auto" }}>
                        <Link to={`/observatorio/${item.slug}`} className="btn-primary">
                          Abrir observatorio
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* BLOQUE 1 (condicional cuando alertas_fen está activo): Radar FEN & GRD en vivo */}
        {showFenBlock && <section id="grd-radar" className="grd-section" aria-labelledby="grd-radar-heading">
          <div className="section-head-bar">
            <div>
              <div className="grd-section-eyebrow">Bloque 1 · Monitoreo Prioritario</div>
              <h2 id="grd-radar-heading" className="section-heading">
                Radar FEN &amp; GRD en vivo
              </h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>
                Acceso directo a las cuatro plataformas oficiales de alerta climática, riesgo
                geoespacial y respuesta ante emergencias en el Perú.
              </p>
            </div>
            <Link to="/fen" className="btn-secondary">
              Panel completo FEN
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grd-visor-grid">
            {GRD_VISOR_CARDS.map((v) => (
              <article key={v.id} className="apoc-card apoc-card--interactive accent-blue grd-visor-card">
                <div className="card-meta-row">
                  <span className="badge badge-blue">{v.entidad}</span>
                  <span className="badge badge-green">{v.estado}</span>
                </div>
                <h3 className="card-title">{v.titulo}</h3>
                <p className="card-desc">{v.descripcion}</p>
                <div className="card-actions">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    {v.cta}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div className="grd-pp68-banner">
            <div className="grd-pp68-copy">
              <div className="badge-group" style={{ marginBottom: "0.35rem" }}>
                <span className="badge badge-gold">PP 0068 · PREVAED</span>
                <span className="badge badge-mono">Presupuesto y Catálogo FEN</span>
              </div>
              <h3 className="grd-pp68-title">
                Audita el Programa Presupuestal 0068 y las herramientas de datos FEN
              </h3>
              <p className="card-desc" style={{ marginBottom: 0 }}>
                Consulta el seguimiento de ejecución presupuestal de reducción de vulnerabilidad y
                atención de emergencias junto al catálogo maestro de herramientas hidrometeorológicas.
              </p>
            </div>
            <div className="grd-pp68-actions">
              <Link to="/fen?tab=catalogo" className="btn-primary">
                <Waves size={15} aria-hidden="true" />
                Ir a PP 0068 y Catálogo FEN
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>}

        {/* BLOQUE 2: Normas y Alertas */}
        <section id="grd-normas" className="grd-section" aria-labelledby="grd-normas-heading">
          <div className="section-head-bar">
            <div>
              <div className="grd-section-eyebrow">Bloque 2 · Seguimiento Diario</div>
              <h2 id="grd-normas-heading" className="section-heading">
                Normas y alertas: {focusLabel}
              </h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>
                Filtrado automático de <strong>El Peruano</strong> y noticias según tus áreas
                temáticas seleccionadas.
              </p>
              <div style={{ marginTop: "0.45rem" }}>
                <NormasCountdown lastSync={bundle.meta?.last_sync} />
              </div>
            </div>
            <Link to="/normas" className="btn-secondary">
              Ver todas las normas
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grd-norms-split">
            <div className="spotlight-panel accent-gold">
              <div className="spotlight-body">
                <div className="card-meta-row">
                  <span className="badge badge-gold">
                    <ShieldAlert size={12} aria-hidden="true" />
                    Normas Oficiales · El Peruano
                  </span>
                  {grdNormsData.usedFallback && (
                    <span className="badge">
                      Incluye prioridad alta del día ({grdNormsData.matchedCount} directas)
                    </span>
                  )}
                </div>

                {grdNormsData.items.length > 0 ? (
                  <ul className="daily-norm-list" aria-label="Normas priorizadas para GRD">
                    {grdNormsData.items.map(({ norm: n, isFallback }) => {
                      const isPolicy = (n.eje || "").toLowerCase() === "policy";
                      return (
                        <li key={n.id} className="daily-norm-item">
                          <Link to={`/norma/${n.id}`} className="daily-norm-link">
                            <div className="daily-norm-top">
                              <span className="daily-norm-num">
                                {n.tipo} {n.numero_raw || n.numero}
                              </span>
                              <div className="badge-group">
                                {isFallback ? (
                                  <span className="badge badge-gold">Prioridad alta</span>
                                ) : (
                                  <span className="badge badge-green">Afín</span>
                                )}
                                <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                                  {isPolicy ? "Policy" : "Polity"}
                                </span>
                                {n.fecha_publicacion && (
                                  <span className="badge badge-mono">
                                    {formatHumanDate(n.fecha_publicacion)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="card-inst">{formatEntityName(n.entidad)}</span>
                            {n.sumilla && <span className="daily-norm-sumilla">{n.sumilla}</span>}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="card-desc">
                    No hay normas indexadas disponibles en este corte. Revisa el módulo completo de
                    Rastrea la Norma.
                  </p>
                )}
              </div>
            </div>

            <aside className="task-rail-panel" aria-label="Alertas y coyuntura territorial">
              <div className="card-meta-row" style={{ marginBottom: 0 }}>
                <span className="badge badge-blue">
                  <AlertTriangle size={12} aria-hidden="true" />
                  Alertas y prensa afín
                </span>
                {grdAlerts.isFallback && <span className="badge">Coyuntura reciente</span>}
              </div>
              <div className="grd-alerts-list">
                {grdAlerts.items.map((item) => {
                  const summary = cleanNewsSummary(item.titulo, item.resumen);
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grd-alert-row"
                    >
                      <div className="grd-alert-meta">
                        <span className="badge">{item.fuente || item.entidad || "Alerta"}</span>
                        {item.fecha_iso && (
                          <span className="badge badge-mono">
                            {formatHumanDate(item.fecha_iso)}
                          </span>
                        )}
                      </div>
                      <span className="grd-alert-title">{item.titulo}</span>
                      {summary && <span className="grd-alert-summary">{summary}</span>}
                    </a>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>

        {/* BLOQUE 3: Ruta de Estudio — 4 Sistemas Administrativos clave para GRD */}
        <section id="grd-sistemas" className="grd-section" aria-labelledby="grd-sistemas-heading">
          <div className="section-head-bar">
            <div>
              <div className="grd-section-eyebrow">Bloque 3 · Marco Institucional LOPE</div>
              <h2 id="grd-sistemas-heading" className="section-heading">
                Tus Sistemas Administrativos (LOPE)
              </h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>
                Los sistemas rectores priorizados para tu rol de {roleLabel} y tus temas de estudio.
              </p>
            </div>
            <Link to="/escuela?tab=sistemas" className="btn-secondary">
              Ver los 11 Sistemas LOPE
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grd-lope-grid">
            {personalizedLopeCards.map((sys, idx) => (
              <Link key={sys.id} to={sys.to} className="apoc-card apoc-card--interactive grd-lope-card">
                <div className="card-meta-row">
                  <span className="badge badge-mono">0{idx + 1}</span>
                  <span className="badge badge-blue">{sys.tag}</span>
                </div>
                <h3 className="card-title">{sys.titulo}</h3>
                <p className="card-desc">{sys.enfoque}</p>
                <span className="grd-lope-cta">
                  Abrir guía del sistema
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* BLOQUE 4: Datos Territoriales y Herramientas para tu Tesis/Curso */}
        <section id="grd-datos" className="grd-section" aria-labelledby="grd-datos-heading">
          <div className="section-head-bar">
            <div>
              <div className="grd-section-eyebrow">Bloque 4 · Evidencia y Metodología</div>
              <h2 id="grd-datos-heading" className="section-heading">
                Datos Territoriales y Herramientas para tu Tesis o Curso
              </h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>
                Fichas técnicas listas para citar y recursos de análisis cuantitativo en R y Python.
              </p>
            </div>
          </div>

          <div className="grd-data-layout">
            <div className="grd-fichas-grid">
              {grdFichas.map((ficha) => (
                <Link
                  key={ficha.id}
                  to={`/ficha/${ficha.id}`}
                  className="apoc-card apoc-card--interactive grd-ficha-card"
                >
                  <div className="card-meta-row">
                    <span className="badge badge-green">{ficha.institucion}</span>
                    {ficha.frecuencia && (
                      <span className="badge badge-mono">{ficha.frecuencia}</span>
                    )}
                  </div>
                  <h3 className="card-title">{ficha.nombre}</h3>
                  {ficha.resumen_ejecutivo && (
                    <p className="card-desc">{ficha.resumen_ejecutivo}</p>
                  )}
                  <span className="grd-lope-cta">
                    Ver ficha metodológica
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>

            <aside className="task-rail-panel grd-tools-rail" aria-label="Accesos rápidos de investigación">
              <h3 className="task-rail-heading">Herramientas para tu investigación</h3>
              <div className="task-list">
                <Link to="/datos" className="task-link-row">
                  <span className="task-link-left">
                    <Database size={18} className="task-link-icon" aria-hidden="true" />
                    <span>
                      <span className="task-link-title">Catálogo de Datos Territoriales</span>
                      <span className="task-link-sub">
                        {fuentes.length} fuentes oficiales y microdatos con guía de descarga
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <Link to="/escuela?tab=cursos" className="task-link-row">
                  <span className="task-link-left">
                    <GraduationCap size={18} className="task-link-icon" aria-hidden="true" />
                    <span>
                      <span className="task-link-title">Cursos de Metodología R / Python</span>
                      <span className="task-link-sub">
                        {methodCoursesCount > 0
                          ? `${methodCoursesCount} recursos seleccionados de análisis de datos públicos`
                          : "Cursos abiertos de ciencia de datos y evaluación de políticas"}
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <Link to="/datos?tab=ceplan" className="task-link-row">
                  <span className="task-link-left">
                    <Compass size={18} className="task-link-icon" aria-hidden="true" />
                    <span>
                      <span className="task-link-title">Políticas Nacionales CEPLAN</span>
                      <span className="task-link-sub">
                        PNGRD al 2050, evaluaciones de impacto y reportes territoriales
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <Link to="/fen?tab=radar" className="task-link-row">
                  <span className="task-link-left">
                    <Layers size={18} className="task-link-icon" aria-hidden="true" />
                    <span>
                      <span className="task-link-title">Radar Legal y Prensa FEN</span>
                      <span className="task-link-sub">
                        Cruza declaratorias de emergencia con cobertura regional
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>
        <h1 className="page-title">Apocuna Hub</h1>
        <p className="page-lead">
          Normativa oficial y datos públicos del Perú, organizados para investigar y decidir.
        </p>

        <div className="metric-strip" aria-label="Resumen del catálogo activo">
          <Link to="/normas" className="metric-inline-link">
            <strong>{oficiales.length}</strong>
            <span>normas en seguimiento</span>
          </Link>
          <Link to="/datos" className="metric-inline-link">
            <strong>{fuentes.length}</strong>
            <span>fuentes con ficha técnica</span>
          </Link>
          <a href="#radar-noticias" className="metric-inline-link">
            <strong>{noticias.length}</strong>
            <span>noticias en radar</span>
          </a>
          <Link to="/escuela" className="metric-inline-link">
            <strong>{oportunidadesTotal}</strong>
            <span>cursos, becas y eventos</span>
          </Link>
        </div>
      </header>

      <section className="home-briefing-grid" aria-label="Briefing diario y accesos por tarea">
        <div id="edicion-diaria" className="spotlight-panel accent-gold">
          <div className="spotlight-body">
            <div className="card-meta-row">
              <span className="badge badge-gold">Edición diaria · El Peruano</span>
              <span className="badge badge-mono">{oficiales.length} fichas</span>
              <NormasCountdown lastSync={bundle.meta?.last_sync} compact />
            </div>

            <h2 className="spotlight-title">Normas Legales clasificadas por Polity y Policy</h2>
            <p className="card-desc">
              Seguimiento automatizado del cuadernillo oficial con alineación a Políticas Nacionales
              CEPLAN, citas verificables y trazabilidad criptográfica.
            </p>

            {latestNorms.length > 0 && (
              <ul className="daily-norm-list" aria-label="Últimas normas indexadas">
                {latestNorms.map((n) => {
                  const isPolicy = (n.eje || "").toLowerCase() === "policy";
                  return (
                    <li key={n.id} className="daily-norm-item">
                      <Link to={`/norma/${n.id}`} className="daily-norm-link">
                        <div className="daily-norm-top">
                          <span className="daily-norm-num">
                            {n.tipo} {n.numero_raw || n.numero}
                          </span>
                          <div className="badge-group">
                            <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
                              {isPolicy ? "Policy" : "Polity"}
                            </span>
                            {n.fecha_publicacion && (
                              <span className="badge badge-mono">
                                {formatHumanDate(n.fecha_publicacion)}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="card-inst">{formatEntityName(n.entidad)}</span>
                        {n.sumilla && <span className="daily-norm-sumilla">{n.sumilla}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="action-row">
              <Link to="/normas" className="btn-primary">
                Explorar Rastrea la Norma
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <a
                href="https://busquedas.elperuano.pe/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                Abrir El Peruano
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <aside id="acceso-tarea" className="task-rail-panel" aria-labelledby="task-rail-heading">
          <h2 id="task-rail-heading" className="task-rail-heading">
            Acceso por tarea
          </h2>
          <p className="card-footnote" style={{ margin: 0 }}>
            Ingresa directo al módulo según el insumo que necesitas para investigar o gestionar.
          </p>
          <div className="task-list">
            <Link to="/datos" className="task-link-row">
              <span className="task-link-left">
                <Database size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Descargar microdatos con ficha</span>
                  <span className="task-link-sub">
                    ENAHO, ESCALE, MEF, CEPLAN y guías de acceso paso a paso
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/observatorios" className="task-link-row">
              <span className="task-link-left">
                <Radar size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Explorar Observatorios Temáticos</span>
                  <span className="task-link-sub">
                    {1 + (bundle.catalog?.observatorios?.length || 0)} salas: Clima/GRD, Seguridad,
                    Salud, Educación, Democracia, Trabajo y Agro
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/biblioteca" className="task-link-row">
              <span className="task-link-left">
                <BookOpen size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Leer ensayos y revistas arbitradas</span>
                  <span className="task-link-sub">
                    Maquetas interactivas propias, revistas LatAm y congresos
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link to="/escuela" className="task-link-row">
              <span className="task-link-left">
                <Scale size={18} className="task-link-icon" aria-hidden="true" />
                <span>
                  <span className="task-link-title">Formación pública y Sistemas LOPE</span>
                  <span className="task-link-sub">
                    Cursos abiertos (ENAP, MIT, BID), becas y 11 sistemas rectores
                  </span>
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </section>

      <section id="radar-noticias" aria-labelledby="radar-heading">
        <div className="section-head-bar">
          <div>
            <h2 id="radar-heading" className="section-heading">
              Radar de Noticias y Coyuntura
            </h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Selección temática con apertura directa en pestaña nueva para lectura en paralelo.
            </p>
          </div>
        </div>

        <div className="tabs-toolbar">
          <div className="tabs-bar" role="tablist" aria-label="Categorías del radar de noticias">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "politicas_publicas"}
              className={`tab-btn ${effectiveTab === "politicas_publicas" ? "active" : ""}`}
              onClick={() => handleTabChange("politicas_publicas")}
            >
              <span>Políticas Públicas</span>
              <span className="tab-count">{groupedNews.politicas_publicas.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "gestion"}
              className={`tab-btn ${effectiveTab === "gestion" ? "active" : ""}`}
              onClick={() => handleTabChange("gestion")}
            >
              <span>Gestión Pública</span>
              <span className="tab-count">{groupedNews.gestion.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "politica"}
              className={`tab-btn ${effectiveTab === "politica" ? "active" : ""}`}
              onClick={() => handleTabChange("politica")}
            >
              <span>Gobernabilidad</span>
              <span className="tab-count">{groupedNews.politica.length}</span>
            </button>
          </div>
        </div>

        <div className="grid-3">
          {visibleNews.map((n) => {
            const summary = cleanNewsSummary(n.titulo, n.resumen);
            return (
              <article key={n.id} className="apoc-card apoc-card--interactive">
                <div className="card-meta-row">
                  <span className="badge">{n.fuente || "Prensa"}</span>
                  {n.fecha_iso && (
                    <span className="badge badge-mono">{formatHumanDate(n.fecha_iso)}</span>
                  )}
                </div>
                <h3 className="card-title">{n.titulo}</h3>
                {summary && <p className="card-desc">{summary}</p>}
                <div className="card-actions">
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-quiet"
                  >
                    Leer en fuente
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {activeNews.length > visibleLimit && (
          <div className="pagination-bar">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setVisibleLimit((prev) => prev + 9)}
            >
              Mostrar más noticias ({activeNews.length - visibleLimit} restantes)
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
