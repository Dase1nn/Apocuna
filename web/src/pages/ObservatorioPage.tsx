import React, { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Landmark,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  ApocunaBundle,
  ObservatorioHerramienta,
  ObservatorioPilarAnalitico,
  ObservatorioProyectoComunidad,
  ObservatorioToolModalItem,
  ObservatorioTopPaper,
  ObservatorioVisor,
} from "../types/apocuna";
import { resolveTopPapersBucket } from "../types/observatorio";
import { ALL_LOPE_OPTIONS } from "../types/user";
import { resolveFichaForItem } from "../lib/dataService";
import { normalizeText } from "../lib/searchEngine";
import { cleanNewsSummary, formatEntityName, formatHumanDate } from "../lib/formatters";
import { EmptyFilterState } from "../components/EmptyFilterState";
import { BookmarkButton } from "../components/BookmarkButton";
import {
  ObservatorioPreviewPicture,
  ObservatorioToolModal,
} from "../components/ObservatorioToolModal";

interface Props {
  bundle: ApocunaBundle;
}

type ObsTab = "visores" | "radar" | "catalogo";
type AmbitoFilter = "todos" | "peru" | "global" | "comunidad";

function classifyAmbito(raw?: string): "peru" | "global" | "comunidad" {
  const norm = normalizeText(raw || "");
  if (norm.includes("comunid") || norm.includes("ciudadan") || norm.includes("sociedad")) {
    return "comunidad";
  }
  if (
    norm.includes("global") ||
    norm.includes("region") ||
    norm.includes("internac") ||
    norm.includes("latam")
  ) {
    return "global";
  }
  return "peru";
}

function getAmbitoLabel(raw?: string): string {
  const grp = classifyAmbito(raw);
  if (grp === "comunidad") return "Comunidad Perú";
  if (grp === "global") return "Global / Regional";
  return "Perú";
}

function visorToModalItem(v: ObservatorioVisor): ObservatorioToolModalItem {
  return {
    id: v.id,
    titulo: v.titulo,
    entidad: v.entidad,
    kind: "visor",
    ambitoLabel: getAmbitoLabel(v.ambito),
    estadoOCategoria: v.estado,
    descripcion: v.descripcion,
    previewBase: v.previewBase,
    metricas: v.metricas,
    url: v.url,
    btnLabel: v.btn || "Abrir visor oficial",
    enlaces_secundarios: v.enlaces_secundarios,
    guia_leyenda: v.guia_leyenda,
  };
}

function comunidadToModalItem(p: ObservatorioProyectoComunidad): ObservatorioToolModalItem {
  return {
    id: p.id,
    titulo: p.titulo,
    entidad: p.autor_colectivo || p.organizacion || p.entidad || "Comunidad Peruana",
    kind: "comunidad",
    ambitoLabel: "Comunidad Perú",
    estadoOCategoria: p.tipo || p.estado,
    descripcion: p.descripcion,
    previewBase: p.previewBase,
    metricas: p.metricas,
    url: p.url,
    btnLabel: p.btn || "Abrir proyecto",
    enlaces_secundarios: p.enlaces_secundarios,
    guia_leyenda: p.guia_leyenda,
  };
}

function herramientaToModalItem(h: ObservatorioHerramienta): ObservatorioToolModalItem {
  return {
    id: h.id,
    titulo: h.nombre,
    entidad: h.institucion,
    kind: "herramienta",
    ambitoLabel: getAmbitoLabel(h.ambito),
    estadoOCategoria: h.categoria,
    frecuencia: h.frecuencia,
    descripcion: h.utilidad,
    previewBase: h.previewBase,
    url: h.url,
    btnLabel: "Abrir herramienta",
    fichaRefId: h.ficha_ref_id,
    guia_leyenda: h.guia_leyenda,
  };
}

export const ObservatorioTopPapersSection: React.FC<{
  papersPeru: ObservatorioTopPaper[];
  papersGlobal: ObservatorioTopPaper[];
  observatorioNombre: string;
  observatorioSlug: string;
  actualizadoUtc?: string;
  criterio?: string;
}> = ({
  papersPeru,
  papersGlobal,
  observatorioNombre,
  observatorioSlug,
  actualizadoUtc,
  criterio,
}) => {
  const [activeScope, setActiveScope] = useState<"peru" | "global">("peru");

  useEffect(() => {
    setActiveScope("peru");
  }, [observatorioSlug]);

  const activePapers = activeScope === "peru" ? papersPeru : papersGlobal;
  const totalPapers = papersPeru.length + papersGlobal.length;
  const isPeru = activeScope === "peru";

  return (
    <section className="obs-papers-section" aria-labelledby={`top-papers-${observatorioSlug}`}>
      <div className="obs-papers-head">
        <div className="obs-papers-head-copy">
          <div className="badge-group" style={{ marginBottom: "0.35rem" }}>
            <span className="badge badge-gold">
              <Award size={12} aria-hidden="true" />
              Top 5 Perú + Top 5 Global · Últimos 2 años
            </span>
            <span className="badge badge-green">Actualización mensual automática</span>
            {actualizadoUtc && (
              <span className="badge badge-mono">
                Corte: {formatHumanDate(actualizadoUtc)}
              </span>
            )}
          </div>
          <h2 id={`top-papers-${observatorioSlug}`} className="section-heading">
            Literatura más citada en Ciencia Política y Políticas Públicas
          </h2>
          <p className="section-sub" style={{ marginBottom: 0 }}>
            {criterio ||
              `Selección automatizada (OpenAlex / Crossref) de los 5 artículos más citados sobre Perú y los 5 más citados a nivel global vinculados a ${observatorioNombre}.`}
          </p>
        </div>

        <div
          className="obs-papers-toggle"
          role="group"
          aria-label={`Ámbito de artículos científicos de ${observatorioNombre}`}
        >
          <button
            type="button"
            className={`obs-papers-toggle-btn ${isPeru ? "is-active" : ""}`}
            aria-pressed={isPeru}
            onClick={() => setActiveScope("peru")}
          >
            <MapPin size={14} aria-hidden="true" />
            <span>Top 5 Perú</span>
            <span className="obs-papers-toggle-count">{papersPeru.length}</span>
          </button>
          <button
            type="button"
            className={`obs-papers-toggle-btn ${!isPeru ? "is-active" : ""}`}
            aria-pressed={!isPeru}
            onClick={() => setActiveScope("global")}
          >
            <Globe size={14} aria-hidden="true" />
            <span>Top 5 Global</span>
            <span className="obs-papers-toggle-count">{papersGlobal.length}</span>
          </button>
        </div>
      </div>

      {activePapers.length === 0 ? (
        <div className="panel panel-body">
          <p className="card-desc" style={{ marginBottom: totalPapers > 0 ? "0.75rem" : 0 }}>
            {isPeru && papersGlobal.length > 0
              ? `El bloque Top 5 Perú para ${observatorioNombre} se está sincronizando vía OpenAlex / Crossref. Puedes revisar mientras tanto la literatura comparada internacional.`
              : `La curaduría mensual de Top 5 artículos científicos (${isPeru ? "Perú" : "Global"}) para este observatorio se está sincronizando vía OpenAlex / Crossref. Mientras tanto, revisa la `}
            {!(isPeru && papersGlobal.length > 0) && (
              <Link to="/biblioteca?tab=revistas">Biblioteca de Revistas y Papers</Link>
            )}
            {!(isPeru && papersGlobal.length > 0) && "."}
          </p>
          {isPeru && papersGlobal.length > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveScope("global")}
            >
              <Globe size={14} aria-hidden="true" />
              Ver Top 5 Global ({papersGlobal.length})
            </button>
          )}
        </div>
      ) : (
        <div className="obs-papers-list">
          {activePapers.slice(0, 5).map((paper, idx) => {
            const paperScope = paper.ambito === "peru" || (paper.ambito !== "global" && isPeru)
              ? "peru"
              : "global";
            return (
              <article
                key={paper.id || `${observatorioSlug}-${paperScope}-p-${idx}`}
                className="apoc-card apoc-card--interactive obs-paper-card"
              >
                <div className="obs-paper-rank-col" aria-hidden="true">
                  <span className="obs-paper-rank">#{idx + 1}</span>
                  {typeof paper.cited_by_count === "number" && (
                    <div className="obs-paper-cites">
                      <strong>{paper.cited_by_count.toLocaleString("es-PE")}</strong>
                      <span>citas</span>
                    </div>
                  )}
                </div>

                <div className="obs-paper-body">
                  <div className="card-meta-row">
                    <span
                      className={`badge ${paperScope === "peru" ? "badge-green" : "badge-blue"}`}
                    >
                      {paperScope === "peru" ? "Perú" : "Global"}
                    </span>
                    {paper.anio && <span className="badge badge-mono">{paper.anio}</span>}
                    {paper.revista && <span className="badge badge-blue">{paper.revista}</span>}
                    {paper.tema_disciplina && <span className="badge">{paper.tema_disciplina}</span>}
                    {paper.open_access && <span className="badge badge-green">Open Access</span>}
                    {typeof paper.cited_by_count === "number" && (
                      <span className="badge badge-gold obs-paper-cites-mobile">
                        {paper.cited_by_count.toLocaleString("es-PE")} citas
                      </span>
                    )}
                  </div>

                  <h3 className="card-title">{paper.titulo}</h3>
                  {paper.autores && <div className="card-inst">{paper.autores}</div>}
                  {paper.resumen && <p className="card-desc">{paper.resumen}</p>}

                  <div className="card-actions">
                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      Leer artículo {paper.doi ? "(DOI)" : ""}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    <BookmarkButton
                      compact
                      item={{
                        itemId: `paper_${observatorioSlug}_${paperScope}_${paper.id || idx}`,
                        itemType: "revista",
                        title: paper.titulo,
                        url: paper.url,
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const ObservatorioPilarCard: React.FC<{
  nombreCorto: string;
  enfoqueExperto?: string;
  pilar?: ObservatorioPilarAnalitico;
  notas?: ApocunaBundle["notas"];
  headingId?: string;
}> = ({ nombreCorto, enfoqueExperto, pilar, notas = [], headingId = "obs-pilar-heading" }) => {
  if (!enfoqueExperto && !pilar) return null;
  const ensayo = pilar?.ensayo_destacado;
  const linkedNota = ensayo?.nota_slug
    ? notas.find((n) => n.id === ensayo.nota_slug)
    : undefined;

  return (
    <article className="panel panel-framed accent-gold" aria-labelledby={headingId}>
      <div className="panel-body obs-pilar-grid">
        <div className="obs-pilar-main">
          <div className="badge-group" style={{ marginBottom: "0.35rem" }}>
            <span className="badge badge-gold">
              <Sparkles size={12} aria-hidden="true" />
              Enfoque analítico
            </span>
            <span className="badge badge-blue">{nombreCorto}</span>
          </div>
          <h2 id={headingId} className="card-title card-title-editorial">
            {pilar?.titulo || `Marco analítico: ${nombreCorto}`}
          </h2>
          {enfoqueExperto && <p className="obs-pilar-lead">{enfoqueExperto}</p>}
          {pilar?.resumen && pilar.resumen !== enfoqueExperto && (
            <p className="card-desc">{pilar.resumen}</p>
          )}

          {pilar?.pasos_rastreo && pilar.pasos_rastreo.length > 0 && (
            <div className="obs-rastreo-box">
              <h3 className="obs-rastreo-title">Hoja de ruta analítica</h3>
              <ol className="obs-rastreo-steps">
                {pilar.pasos_rastreo.map((paso, idx) => (
                  <li key={idx}>
                    <span className="obs-rastreo-num">0{idx + 1}</span>
                    <span>
                      {paso.replace(/^(?:paso\s*\d+\s*[·.:–-]\s*|\d+[.)]\s*)/i, "")}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {ensayo && (
          <aside className="obs-ensayo-card" aria-label="Ensayo destacado del observatorio">
            <div className="badge-group" style={{ marginBottom: "0.35rem" }}>
              {linkedNota ? (
                <span className="badge badge-green">Ensayo publicado</span>
              ) : (
                <span className="badge badge-gold">
                  Ensayo en preparación · Listo para enlazar
                </span>
              )}
            </div>
            <h3 className="obs-ensayo-title">{ensayo.titulo}</h3>
            <p className="obs-ensayo-desc">{ensayo.resumen}</p>
            <div className="card-actions" style={{ marginTop: "auto" }}>
              {linkedNota ? (
                <Link to={`/nota/${linkedNota.id}`} className="btn-primary">
                  <BookOpen size={14} aria-hidden="true" />
                  Leer ensayo completo
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <Link to="/biblioteca?tab=notas" className="btn-secondary">
                  <BookOpen size={14} aria-hidden="true" />
                  Ver notas y ensayos
                </Link>
              )}
            </div>
          </aside>
        )}
      </div>
    </article>
  );
};

export const ObservatorioPage: React.FC<Props> = ({ bundle }) => {
  const { slug = "" } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [visorAmbito, setVisorAmbito] = useState<"todos" | "peru" | "global">("todos");
  const [modalItem, setModalItem] = useState<ObservatorioToolModalItem | null>(null);

  const observatorio = useMemo(
    () => (bundle.catalog?.observatorios || []).find((o) => o.slug === slug),
    [bundle.catalog?.observatorios, slug]
  );

  // Retrocompatibilidad: ?tab=herramientas mapea a ?tab=catalogo (contrato unificado FEN)
  const tabRaw = searchParams.get("tab");
  const tab: ObsTab =
    tabRaw === "radar"
      ? "radar"
      : tabRaw === "catalogo" || tabRaw === "herramientas"
        ? "catalogo"
        : "visores";
  const q = searchParams.get("q") || "";
  const ambitoParam = (searchParams.get("ambito") as AmbitoFilter) || "todos";
  const rawCats = searchParams.get("cats") || "";
  const selectedCats = useMemo(() => rawCats.split("|").filter(Boolean), [rawCats]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const politicas = bundle.catalog?.politicas_nacionales || [];
  const notas = bundle.notas || [];

  const topPapersPayload = bundle.live_feeds?.observatorios_top_papers;
  const topPapersBucket = useMemo(
    () => resolveTopPapersBucket(topPapersPayload?.observatorios?.[slug]),
    [topPapersPayload, slug]
  );

  const radarData = useMemo(() => {
    if (!observatorio) return { oficiales: [], prensa: [] };
    const refs = observatorio.referencias_apocuna;
    const entNorms = (refs?.norma_entidades || []).map(normalizeText).filter(Boolean);
    const kwNorms = (refs?.radar_keywords || []).map(normalizeText).filter(Boolean);

    const matchEntry = (txt: string, ent?: string) => {
      const eNorm = normalizeText(ent || "");
      if (eNorm && entNorms.some((en) => eNorm.includes(en))) return true;
      const tNorm = normalizeText(txt);
      return kwNorms.some((kw) => tNorm.includes(kw));
    };

    const oficiales = (bundle.live_feeds?.normas_oficiales || []).filter((n) =>
      matchEntry(
        `${n.sumilla || ""} ${n.subtema || ""} ${n.que_dispone || ""} ${n.motivo_clasificacion || ""}`,
        n.entidad
      )
    );

    const seen = new Set<string>();
    const prensa = [
      ...(bundle.live_feeds?.normas_prensa || []),
      ...(bundle.live_feeds?.polity_alertas || []),
      ...(bundle.live_feeds?.noticias || []),
    ].filter((item) => {
      if (seen.has(item.id)) return false;
      const ok = matchEntry(
        `${item.titulo} ${item.resumen || ""} ${item.fuente || ""} ${item.categoria || ""}`,
        item.entidad
      );
      if (ok) seen.add(item.id);
      return ok;
    });

    return { oficiales, prensa };
  }, [bundle.live_feeds, observatorio]);

  const allVisores = observatorio?.visores_principales || [];
  const hasBothVisorAmbitos = useMemo(() => {
    const amb = new Set(allVisores.map((v) => classifyAmbito(v.ambito)));
    return amb.has("peru") && amb.has("global");
  }, [allVisores]);

  const filteredVisores = useMemo(() => {
    if (visorAmbito === "todos") return allVisores;
    return allVisores.filter((v) => classifyAmbito(v.ambito) === visorAmbito);
  }, [allVisores, visorAmbito]);

  const allTools = observatorio?.caja_herramientas || [];
  const toolCategories = useMemo(
    () => Array.from(new Set(allTools.map((t) => t.categoria).filter(Boolean))),
    [allTools]
  );

  const filteredTools = useMemo(() => {
    const qNorm = normalizeText(q);
    return allTools.filter((tool) => {
      if (ambitoParam !== "todos" && classifyAmbito(tool.ambito) !== ambitoParam) {
        return false;
      }
      if (selectedCats.length > 0 && !selectedCats.includes(tool.categoria)) {
        return false;
      }
      if (qNorm) {
        const blob = normalizeText(
          `${tool.nombre} ${tool.institucion} ${tool.categoria} ${tool.utilidad} ${tool.ambito || ""}`
        );
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [allTools, ambitoParam, selectedCats, q]);

  const crossRefs = useMemo(() => {
    const refs = observatorio?.referencias_apocuna;
    const refFichas = (refs?.ficha_ids || [])
      .map((id) => fichas.find((f) => f.id === id))
      .filter((f): f is (typeof fichas)[number] => Boolean(f));
    const refPoliticas = (refs?.ceplan_ids || [])
      .map((id) => politicas.find((p) => p.id === id))
      .filter((p): p is (typeof politicas)[number] => Boolean(p));
    const refLope = (refs?.lope_ids || [])
      .map((id) => ALL_LOPE_OPTIONS.find((s) => s.id === id))
      .filter((s): s is (typeof ALL_LOPE_OPTIONS)[number] => Boolean(s));
    return { refFichas, refPoliticas, refLope };
  }, [observatorio, fichas, politicas]);

  if (slug === "fen" && !observatorio) {
    return <Navigate to="/fen" replace />;
  }

  if (!observatorio) {
    return (
      <div className="panel panel-framed">
        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="panel-body">
          <div className="badge-group" style={{ marginBottom: "0.5rem" }}>
            <span className="badge badge-gold">Observatorio en sincronización</span>
          </div>
          <h1 className="page-title">Observatorio no encontrado en el catálogo actual</h1>
          <p className="page-lead">
            No encontramos el observatorio «{slug}» en el bundle cargado actualmente. Explora el hub
            de observatorios para acceder a los módulos disponibles.
          </p>
          <div className="action-row">
            <Link to="/observatorios" className="btn-primary">
              <ArrowLeft size={15} aria-hidden="true" />
              Volver a Observatorios
            </Link>
            <Link to="/fen" className="btn-secondary">
              Ir a El Niño y GRD
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const proyectosComunidad = observatorio.proyectos_comunidad || [];
  const documentosGestion = observatorio.documentos_gestion || [];
  const impactCards = observatorio.impact_cards || [];
  const pilar = observatorio.pilar_analitico;

  const toggleCat = (cat: string) => {
    const next = selectedCats.includes(cat)
      ? selectedCats.filter((c) => c !== cat)
      : [...selectedCats, cat];
    updateParam("cats", next.join("|"));
  };

  return (
    <div className="obs-page">
      {/* Header homogéneo al patrón limpio de Monitoreo El Niño */}
      <header className="page-header">
        <div className="obs-breadcrumb">
          <Link to="/observatorios" className="btn-quiet obs-back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Observatorios</span>
          </Link>
        </div>
        <h1 className="page-title">{observatorio.nombre}</h1>
        <p className="page-lead">{observatorio.subtitulo}</p>
      </header>

      {/* Orden y etiquetas unificados con FenPage.tsx */}
      <div className="tabs-toolbar">
        <div className="tabs-bar" role="tablist" aria-label={`Secciones de ${observatorio.nombre}`}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "visores"}
            className={`tab-btn ${tab === "visores" ? "active" : ""}`}
            onClick={() => updateParam("tab", "visores")}
          >
            <span>Visores en Vivo</span>
            <span className="tab-count">{allVisores.length + proyectosComunidad.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "radar"}
            className={`tab-btn ${tab === "radar" ? "active" : ""}`}
            onClick={() => updateParam("tab", "radar")}
          >
            <span>Radar Legal y Papers</span>
            <span className="tab-count">
              {radarData.oficiales.length + radarData.prensa.length + topPapersBucket.total}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "catalogo"}
            className={`tab-btn ${tab === "catalogo" ? "active" : ""}`}
            onClick={() => updateParam("tab", "catalogo")}
          >
            <span>Presupuesto y Catálogo</span>
            <span className="tab-count">{allTools.length}</span>
          </button>
        </div>
      </div>

      {/* ============================================================
          TAB 1: VISORES EN VIVO (mismo orden en los 6 observatorios)
          1. Enfoque analítico + Hoja de ruta + Ensayo destacado
          2. Grid-2 de visores principales
          3. Proyectos de la Comunidad Peruana
         ============================================================ */}
      {tab === "visores" && (
        <div className="obs-tab-stack">
          <ObservatorioPilarCard
            nombreCorto={observatorio.nombre_corto}
            enfoqueExperto={observatorio.enfoque_experto}
            pilar={pilar}
            notas={notas}
          />

          <section aria-labelledby="obs-visores-heading">
            {hasBothVisorAmbitos && (
              <div className="section-head-bar">
                <h2 id="obs-visores-heading" className="section-heading">
                  Visores Principales ({filteredVisores.length})
                </h2>
                <div className="filter-chips-row" role="group" aria-label="Filtrar visores por ámbito">
                  {(
                    [
                      { id: "todos", label: "Todos" },
                      { id: "peru", label: "Perú" },
                      { id: "global", label: "Global / Regional" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`filter-chip ${visorAmbito === opt.id ? "selected" : ""}`}
                      aria-pressed={visorAmbito === opt.id}
                      onClick={() => setVisorAmbito(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid-2">
              {filteredVisores.map((v, idx) => (
                <article key={v.id} className="apoc-card apoc-card--interactive accent-blue">
                  <div className="card-meta-row">
                    <span className="badge badge-blue">{v.entidad}</span>
                    <span className="badge">{getAmbitoLabel(v.ambito)}</span>
                    {v.estado && <span className="badge badge-green">{v.estado}</span>}
                  </div>

                  <ObservatorioPreviewPicture
                    previewBase={v.previewBase}
                    alt={v.titulo}
                    eager={idx < 2}
                  />

                  <h2 className="card-title">{v.titulo}</h2>
                  <p className="card-desc">{v.descripcion}</p>

                  {v.metricas && v.metricas.length > 0 && (
                    <div className="badge-group">
                      {v.metricas.map((m) => (
                        <span key={m} className="badge">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="card-actions">
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      {(v.btn || "Abrir visor").replace(/\s*↗\s*$/, "")}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      className="btn-quiet"
                      onClick={() => setModalItem(visorToModalItem(v))}
                    >
                      <Info size={14} aria-hidden="true" />
                      Ficha y leyenda
                    </button>
                    <BookmarkButton
                      compact
                      item={{
                        itemId: `obs_${observatorio.slug}_visor_${v.id}`,
                        itemType: "fen",
                        title: v.titulo,
                        url: v.url,
                      }}
                    />
                    {(v.enlaces_secundarios || []).map((sec) => (
                      <a
                        key={sec.url}
                        href={sec.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-quiet"
                      >
                        {sec.label}
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {proyectosComunidad.length > 0 && (
            <section aria-labelledby="obs-comunidad-heading">
              <div className="section-head-bar">
                <div>
                  <h2 id="obs-comunidad-heading" className="section-heading">
                    Proyectos de la Comunidad Peruana ({proyectosComunidad.length})
                  </h2>
                  <p className="section-sub" style={{ marginBottom: 0 }}>
                    Iniciativas ciudadanas, datos abiertos y periodismo de investigación creados en
                    el Perú.
                  </p>
                </div>
                <span className="badge badge-gold">
                  <Users size={12} aria-hidden="true" />
                  Sociedad Civil y Periodismo
                </span>
              </div>

              <div className="grid-2">
                {proyectosComunidad.map((proj) => {
                  const autor =
                    proj.autor_colectivo || proj.organizacion || proj.entidad || "Comunidad Perú";
                  return (
                    <article
                      key={proj.id}
                      className="apoc-card apoc-card--interactive accent-gold"
                    >
                      <div className="card-meta-row">
                        <span className="badge badge-gold">Comunidad Perú</span>
                        <span className="badge badge-blue">{autor}</span>
                        {proj.tipo && <span className="badge">{proj.tipo}</span>}
                      </div>

                      <ObservatorioPreviewPicture
                        previewBase={proj.previewBase}
                        alt={proj.titulo}
                      />

                      <h3 className="card-title">{proj.titulo}</h3>
                      <p className="card-desc">{proj.descripcion}</p>

                      {proj.metricas && proj.metricas.length > 0 && (
                        <div className="badge-group">
                          {proj.metricas.map((m) => (
                            <span key={m} className="badge">
                              {m}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="card-actions">
                        <a
                          href={proj.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary"
                        >
                          {(proj.btn || "Abrir proyecto").replace(/\s*↗\s*$/, "")}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          className="btn-quiet"
                          onClick={() => setModalItem(comunidadToModalItem(proj))}
                        >
                          <Info size={14} aria-hidden="true" />
                          Ficha y leyenda
                        </button>
                        <BookmarkButton
                          compact
                          item={{
                            itemId: `obs_${observatorio.slug}_com_${proj.id}`,
                            itemType: "fen",
                            title: proj.titulo,
                            url: proj.url,
                          }}
                        />
                        {(proj.enlaces_secundarios || []).map((sec) => (
                          <a
                            key={sec.url}
                            href={sec.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-quiet"
                          >
                            {sec.label}
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: RADAR LEGAL Y PAPERS (idéntico a FenPage.tsx)
         ============================================================ */}
      {tab === "radar" && (
        <div className="obs-tab-stack">
          <ObservatorioTopPapersSection
            papersPeru={topPapersBucket.peru}
            papersGlobal={topPapersBucket.global}
            observatorioNombre={observatorio.nombre_corto}
            observatorioSlug={observatorio.slug}
            actualizadoUtc={
              topPapersPayload?.generated_at_utc || topPapersPayload?.actualizado_utc
            }
            criterio={
              topPapersPayload?.criterio ||
              (topPapersPayload?.ventana_desde && topPapersPayload?.ventana_hasta
                ? `Top 5 Perú y Top 5 Global más citados en Ciencia Política, Políticas Públicas y Gestión Pública (${topPapersPayload.ventana_desde} a ${topPapersPayload.ventana_hasta} · ${topPapersPayload.fuente || "OpenAlex / Crossref"}).`
                : undefined)
            }
          />

          <div className="grid-2">
            <section aria-labelledby="obs-radar-normas-heading">
              <div className="section-head-bar">
                <h2 id="obs-radar-normas-heading" className="section-heading">
                  Normas y Canales Oficiales ({radarData.oficiales.length})
                </h2>
                <Link to="/normas" className="btn-quiet">
                  Ver todas
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {radarData.oficiales.length === 0 ? (
                <div className="panel panel-body">
                  <p className="card-desc" style={{ marginBottom: 0 }}>
                    No se detectaron normas específicas de este observatorio en el corte actual de
                    El Peruano. Revisa el módulo completo en{" "}
                    <Link to="/normas">Rastrea la Norma</Link>.
                  </p>
                </div>
              ) : (
                <div className="obs-radar-list">
                  {radarData.oficiales.slice(0, 12).map((n) => (
                    <article key={n.id} className="apoc-card apoc-card--interactive">
                      <div className="card-meta-row">
                        <span className="badge badge-blue">{formatEntityName(n.entidad)}</span>
                        {n.eje && <span className="badge">{n.eje}</span>}
                        {n.fecha_publicacion && (
                          <span className="badge badge-mono">
                            {formatHumanDate(n.fecha_publicacion)}
                          </span>
                        )}
                      </div>
                      <h3 className="card-title">
                        {n.tipo} {n.numero_raw || n.numero}
                      </h3>
                      <p className="card-desc">{n.sumilla}</p>
                      <div className="card-actions">
                        <Link to={`/norma/${n.id}`} className="btn-secondary">
                          Analizar ficha
                        </Link>
                        <BookmarkButton
                          compact
                          item={{
                            itemId: n.id,
                            itemType: "norma",
                            title: `${n.tipo || "Norma"} ${n.numero_raw || n.numero || ""}`.trim(),
                            url: `/norma/${n.id}`,
                          }}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="obs-radar-prensa-heading">
              <div className="section-head-bar">
                <h2 id="obs-radar-prensa-heading" className="section-heading">
                  Prensa y Alertas Afines ({radarData.prensa.length})
                </h2>
              </div>

              {radarData.prensa.length === 0 ? (
                <div className="panel panel-body">
                  <p className="card-desc" style={{ marginBottom: 0 }}>
                    Sin notas o alertas de coyuntura coincidentes en el corte actual. Explora los
                    visores en vivo para seguimiento diario.
                  </p>
                </div>
              ) : (
                <div className="obs-radar-list">
                  {radarData.prensa.slice(0, 12).map((item) => {
                    const summary = cleanNewsSummary(item.titulo, item.resumen);
                    return (
                      <article key={item.id} className="apoc-card apoc-card--interactive">
                        <div className="card-meta-row">
                          <span className="badge">{item.fuente || item.entidad || "Prensa"}</span>
                          {item.fecha_iso && (
                            <span className="badge badge-mono">
                              {formatHumanDate(item.fecha_iso)}
                            </span>
                          )}
                        </div>
                        <h3 className="card-title">{item.titulo}</h3>
                        {summary && <p className="card-desc">{summary}</p>}
                        <div className="card-actions">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-quiet"
                          >
                            Leer reporte
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 3: PRESUPUESTO Y CATÁLOGO (orden idéntico a FenPage.tsx)
          1. Presupuesto e Impacto Sectorial (grid-2 accent-gold)
          2. Catálogo de Herramientas (filtros + cards limpias / tabla)
          3. Documentos de Gestión y Referencias cruzadas
         ============================================================ */}
      {tab === "catalogo" && (
        <div className="obs-tab-stack">
          {impactCards.length > 0 && (
            <section aria-labelledby="obs-impact-heading">
              <h2 id="obs-impact-heading" className="section-heading">
                Presupuesto e Impacto Sectorial
              </h2>
              <div className="grid-2">
                {impactCards.map((c) => {
                  const ficha = c.ficha_ref_id
                    ? fichas.find((f) => f.id === c.ficha_ref_id)
                    : resolveFichaForItem(fichas, c.id, c.url);
                  const fichaBase = ficha?.ficha_base_id
                    ? fichas.find((f) => f.id === ficha.ficha_base_id)
                    : undefined;
                  return (
                    <article
                      key={c.id}
                      className="apoc-card apoc-card--interactive accent-gold"
                    >
                      <div className="card-meta-row">
                        <span className="badge badge-gold">{c.eje}</span>
                        <span className="badge">{c.institucion}</span>
                      </div>
                      <h3 className="card-title">{c.titulo}</h3>
                      <p className="card-desc">{c.descripcion}</p>
                      {c.indicadores && c.indicadores.length > 0 && (
                        <div className="badge-group">
                          {c.indicadores.map((ind) => (
                            <span key={ind} className="badge">
                              {ind}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="card-actions">
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary"
                        >
                          {(c.btn_label || "Abrir plataforma").replace(/\s*↗\s*$/, "")}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        <BookmarkButton
                          compact
                          item={{
                            itemId: `obs_${observatorio.slug}_impact_${c.id}`,
                            itemType: "fuente",
                            title: c.titulo,
                            url: c.url,
                          }}
                        />
                        {ficha && (
                          <Link
                            to={`/ficha/${ficha.id}?origen=${observatorio.slug}`}
                            className="btn-quiet"
                          >
                            <FileText size={14} aria-hidden="true" />
                            {fichaBase ? "Ficha temática" : "Ficha técnica"}
                          </Link>
                        )}
                        {fichaBase && (
                          <Link
                            to={`/ficha/${fichaBase.id}?origen=${observatorio.slug}`}
                            className="btn-quiet"
                          >
                            <FileText size={14} aria-hidden="true" />
                            Guía general
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <section aria-labelledby="obs-tools-heading">
            <div className="section-head-bar">
              <h2 id="obs-tools-heading" className="section-heading">
                Catálogo de Herramientas ({filteredTools.length})
              </h2>
              <div className="view-switcher" role="group" aria-label="Formato del catálogo">
                <button
                  type="button"
                  className={`view-switch-btn ${viewMode === "cards" ? "active" : ""}`}
                  aria-pressed={viewMode === "cards"}
                  onClick={() => setViewMode("cards")}
                >
                  <LayoutGrid size={15} aria-hidden="true" />
                  <span>Tarjetas</span>
                </button>
                <button
                  type="button"
                  className={`view-switch-btn ${viewMode === "table" ? "active" : ""}`}
                  aria-pressed={viewMode === "table"}
                  onClick={() => setViewMode("table")}
                >
                  <List size={15} aria-hidden="true" />
                  <span>Tabla</span>
                </button>
              </div>
            </div>

            <div className="filters-panel">
              <div className="filter-controls-row">
                <div className="field-group">
                  <label htmlFor="obs-tool-search" className="field-label">
                    Buscar herramienta o institución
                  </label>
                  <input
                    id="obs-tool-search"
                    type="search"
                    className="input-field"
                    value={q}
                    onChange={(e) => updateParam("q", e.target.value)}
                    placeholder={`Buscar en ${observatorio.nombre_corto}…`}
                  />
                </div>
                {(q || ambitoParam !== "todos" || selectedCats.length > 0) && (
                  <div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSearchParams({ tab: "catalogo" }, { replace: true })}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Limpiar filtros
                    </button>
                  </div>
                )}
              </div>

              <div className="filter-chips-row">
                <span className="filter-chips-label">Ámbito:</span>
                {(
                  [
                    { id: "todos", label: "Todos" },
                    { id: "peru", label: "Perú" },
                    { id: "global", label: "Global" },
                    { id: "comunidad", label: "Comunidad Perú" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`filter-chip ${ambitoParam === opt.id ? "selected" : ""}`}
                    aria-pressed={ambitoParam === opt.id}
                    onClick={() => updateParam("ambito", opt.id === "todos" ? "" : opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {toolCategories.length > 0 && (
                <div className="filter-chips-row">
                  <span className="filter-chips-label">Categorías:</span>
                  {toolCategories.map((cat) => {
                    const selected = selectedCats.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={`filter-chip ${selected ? "selected" : ""}`}
                        aria-pressed={selected}
                        onClick={() => toggleCat(cat)}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {filteredTools.length === 0 ? (
              <EmptyFilterState
                title="No hay herramientas con esos filtros"
                onReset={() => setSearchParams({ tab: "catalogo" }, { replace: true })}
              />
            ) : viewMode === "cards" ? (
              <div className="grid-cards">
                {filteredTools.map((tool) => {
                  const ficha = tool.ficha_ref_id
                    ? fichas.find((f) => f.id === tool.ficha_ref_id)
                    : resolveFichaForItem(fichas, tool.id, tool.url);
                  return (
                    <article key={tool.id} className="apoc-card apoc-card--interactive">
                      <div className="card-meta-row">
                        <span className="badge badge-blue">{tool.categoria}</span>
                        <span className="badge">{getAmbitoLabel(tool.ambito)}</span>
                        {tool.frecuencia && <span className="badge">{tool.frecuencia}</span>}
                      </div>
                      <div className="card-inst">{tool.institucion}</div>
                      <h3 className="card-title">{tool.nombre}</h3>
                      <p className="card-desc">{tool.utilidad}</p>
                      <div className="card-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setModalItem(herramientaToModalItem(tool))}
                        >
                          <Info size={14} aria-hidden="true" />
                          Ficha y leyenda
                        </button>
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Abrir plataforma
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        {ficha && (
                          <Link
                            to={`/ficha/${ficha.id}?origen=${observatorio.slug}`}
                            className="btn-quiet"
                          >
                            <FileText size={14} aria-hidden="true" />
                            Ficha Apocuna
                          </Link>
                        )}
                        <BookmarkButton
                          compact
                          item={{
                            itemId: `obs_${observatorio.slug}_tool_${tool.id}`,
                            itemType: "fuente",
                            title: tool.nombre,
                            url: tool.url,
                          }}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Herramienta / Plataforma</th>
                      <th scope="col">Institución</th>
                      <th scope="col">Categoría</th>
                      <th scope="col">Frecuencia</th>
                      <th scope="col">Utilidad</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTools.map((tool) => (
                      <tr key={tool.id}>
                        <td>
                          <strong>{tool.nombre}</strong>
                        </td>
                        <td>{tool.institucion}</td>
                        <td>{tool.categoria}</td>
                        <td>{tool.frecuencia || getAmbitoLabel(tool.ambito)}</td>
                        <td>{tool.utilidad}</td>
                        <td>
                          <div className="obs-table-actions">
                            <button
                              type="button"
                              className="btn-quiet"
                              onClick={() => setModalItem(herramientaToModalItem(tool))}
                            >
                              Leyenda
                            </button>
                            <a href={tool.url} target="_blank" rel="noopener noreferrer">
                              Abrir
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {documentosGestion.length > 0 && (
            <section aria-labelledby="obs-gestion-heading">
              <h2 id="obs-gestion-heading" className="section-heading">
                Documentos de Gestión ({documentosGestion.length})
              </h2>
              <div className="grid-cards">
                {documentosGestion.map((doc) => (
                  <article key={doc.id} className="apoc-card apoc-card--interactive">
                    <div className="card-meta-row">
                      <span className="badge badge-blue">{doc.tipo || "Documento"}</span>
                      {doc.anio && <span className="badge badge-mono">{doc.anio}</span>}
                      {doc.norma_o_codigo && (
                        <span className="badge badge-mono">{doc.norma_o_codigo}</span>
                      )}
                    </div>
                    <div className="card-inst">{doc.institucion}</div>
                    <h3 className="card-title">{doc.titulo}</h3>
                    {(doc.descripcion || doc.resumen) && (
                      <p className="card-desc">{doc.descripcion || doc.resumen}</p>
                    )}
                    <div className="card-actions">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                      >
                        Consultar documento
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <BookmarkButton
                        compact
                        item={{
                          itemId: `obs_${observatorio.slug}_doc_${doc.id}`,
                          itemType: "fuente",
                          title: doc.titulo,
                          url: doc.url,
                        }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {(crossRefs.refFichas.length > 0 ||
            crossRefs.refPoliticas.length > 0 ||
            crossRefs.refLope.length > 0) && (
            <section
              className="panel panel-framed obs-crossrefs-panel"
              aria-labelledby="obs-crossrefs-heading"
            >
              <div className="panel-body">
                <div className="badge-group" style={{ marginBottom: "0.4rem" }}>
                  <span className="badge badge-green">Sin duplicidad · Catálogo integrado</span>
                </div>
                <h2 id="obs-crossrefs-heading" className="section-heading">
                  Referencias cruzadas en Apocuna
                </h2>
                <p className="section-sub">
                  Fichas de microdatos, Políticas Nacionales CEPLAN y Sistemas Administrativos LOPE
                  articulados con este observatorio.
                </p>

                <div className="obs-crossrefs-grid">
                  {crossRefs.refFichas.length > 0 && (
                    <div className="obs-crossref-group">
                      <h3 className="obs-crossref-label">
                        <FileText size={15} aria-hidden="true" />
                        <span>Fichas técnicas y microdatos</span>
                      </h3>
                      <div className="obs-crossref-chips">
                        {crossRefs.refFichas.map((f) => (
                          <Link
                            key={f.id}
                            to={`/ficha/${f.id}?origen=${observatorio.slug}`}
                            className="obs-crossref-chip"
                          >
                            <span>{f.nombre}</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {crossRefs.refPoliticas.length > 0 && (
                    <div className="obs-crossref-group">
                      <h3 className="obs-crossref-label">
                        <Compass size={15} aria-hidden="true" />
                        <span>Políticas Nacionales CEPLAN</span>
                      </h3>
                      <div className="obs-crossref-chips">
                        {crossRefs.refPoliticas.map((p) => (
                          <Link
                            key={p.id}
                            to="/datos?tab=ceplan"
                            className="obs-crossref-chip"
                          >
                            <span>{p.nombre}</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {crossRefs.refLope.length > 0 && (
                    <div className="obs-crossref-group">
                      <h3 className="obs-crossref-label">
                        <Landmark size={15} aria-hidden="true" />
                        <span>Sistemas Administrativos LOPE</span>
                      </h3>
                      <div className="obs-crossref-chips">
                        {crossRefs.refLope.map((s) => (
                          <Link
                            key={s.id}
                            to={`/sistema/${s.id}`}
                            className="obs-crossref-chip"
                          >
                            <span>{s.nombre}</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      <ObservatorioToolModal
        item={modalItem}
        observatorioSlug={observatorio.slug}
        onClose={() => setModalItem(null)}
      />
    </div>
  );
};
