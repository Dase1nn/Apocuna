import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { marked } from "marked";
import type { ApocunaBundle } from "../types/apocuna";
import type { SistemaFicha, SistemasBundle } from "../types/sistema";
import { sanitizeMarkdownHtml, stripMarkdown } from "../lib/formatters";
import { ApocunaCubeLoader } from "../components/ApocunaCubeLoader";
import { CopyButton } from "../components/CopyButton";
import { BookmarkButton } from "../components/BookmarkButton";
import { SistemaInteractiveGuide } from "../components/SistemaInteractiveGuide";

interface Props {
  bundle: ApocunaBundle;
}

interface NormalizedSistemasData {
  items: SistemaFicha[];
  byId: Record<string, SistemaFicha>;
}

interface TocHeading {
  id: string;
  text: string;
}

let sistemasCache: NormalizedSistemasData | null = null;
let sistemasInFlight: Promise<NormalizedSistemasData> | null = null;

function normalizeSistemasPayload(raw: unknown): NormalizedSistemasData {
  if (!raw || typeof raw !== "object") {
    return { items: [], byId: {} };
  }
  const obj = raw as Partial<SistemasBundle> & Record<string, unknown>;
  if (Array.isArray(obj.items)) {
    const items = obj.items as SistemaFicha[];
    const byId: Record<string, SistemaFicha> = {};
    for (const item of items) {
      if (item && item.id) byId[item.id] = item;
    }
    return { items, byId };
  }
  const mapEntries = Object.values(obj).filter(
    (v): v is SistemaFicha =>
      Boolean(v && typeof v === "object" && "id" in (v as Record<string, unknown>))
  );
  mapEntries.sort((a, b) => a.id.localeCompare(b.id));
  const byId: Record<string, SistemaFicha> = {};
  for (const item of mapEntries) {
    byId[item.id] = item;
  }
  return { items: mapEntries, byId };
}

async function loadSistemasData(): Promise<NormalizedSistemasData> {
  if (sistemasCache) return sistemasCache;
  if (!sistemasInFlight) {
    sistemasInFlight = fetch("/data/sistemas_administrativos.json")
      .then(async (resp) => {
        if (!resp.ok) {
          throw new Error(`No se pudo cargar el catálogo de sistemas (${resp.status}).`);
        }
        const json = await resp.json();
        const normalized = normalizeSistemasPayload(json);
        sistemasCache = normalized;
        return normalized;
      })
      .finally(() => {
        sistemasInFlight = null;
      });
  }
  return sistemasInFlight;
}

function slugifyHeading(raw: string, index: number): string {
  const base = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48);
  return base ? `sec-${base}` : `sec-ensayo-${index + 1}`;
}

function injectHeadingIds(html: string): { html: string; headings: TocHeading[] } {
  const headings: TocHeading[] = [];
  if (!html) return { html: "", headings };

  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const h2s = doc.body.querySelectorAll("h2");
    h2s.forEach((h2, idx) => {
      const text = (h2.textContent || "").trim();
      const id = slugifyHeading(text, idx);
      h2.setAttribute("id", id);
      if (text) headings.push({ id, text });
    });
    return { html: doc.body.innerHTML, headings };
  }

  let idx = 0;
  const patched = html.replace(/<h2>([\s\S]*?)<\/h2>/gi, (_match, inner: string) => {
    const plain = inner.replace(/<[^>]+>/g, "").trim();
    const id = slugifyHeading(plain, idx++);
    if (plain) headings.push({ id, text: plain });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: patched, headings };
}

function renderApaWithLinks(refText: string): React.ReactNode {
  const urlRegex = /(https?:\/\/[^\s<>")]+)/g;
  const parts = refText.split(urlRegex);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) {
      const cleaned = part.replace(/[.,;]+$/, "");
      const trailing = part.slice(cleaned.length);
      return (
        <React.Fragment key={idx}>
          <a href={cleaned} target="_blank" rel="noopener noreferrer" className="sis-apa-link">
            {cleaned}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const SistemaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<NormalizedSistemasData | null>(() => sistemasCache);
  const [loading, setLoading] = useState<boolean>(() => !sistemasCache);
  const [error, setError] = useState<string | null>(null);

  const fetchCatalog = useCallback(() => {
    setLoading(true);
    setError(null);
    loadSistemasData()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar la ficha del Sistema Administrativo."
        );
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!sistemasCache) {
      fetchCatalog();
    }
  }, [fetchCatalog]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  const sistema = useMemo(() => {
    if (!data || !id) return undefined;
    return data.byId[id] || data.items.find((item) => item.slug === id);
  }, [data, id]);

  const { prevSistema, nextSistema, currentPosition } = useMemo(() => {
    if (!data || !sistema) {
      return { prevSistema: undefined, nextSistema: undefined, currentPosition: -1 };
    }
    const idx = data.items.findIndex((item) => item.id === sistema.id);
    return {
      prevSistema: idx > 0 ? data.items[idx - 1] : undefined,
      nextSistema: idx >= 0 && idx < data.items.length - 1 ? data.items[idx + 1] : undefined,
      currentPosition: idx,
    };
  }, [data, sistema]);

  const { essayHtml, essayHeadings } = useMemo(() => {
    if (!sistema?.ensayo_md) return { essayHtml: "", essayHeadings: [] as TocHeading[] };
    const rawHtml = marked.parse(sistema.ensayo_md) as string;
    const safeHtml = sanitizeMarkdownHtml(rawHtml);
    const { html, headings } = injectHeadingIds(safeHtml);
    return { essayHtml: html, essayHeadings: headings };
  }, [sistema]);

  const readingStats = useMemo(() => {
    if (!sistema?.ensayo_md) return { words: 0, minutes: 0 };
    const words = stripMarkdown(sistema.ensayo_md).split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 220));
    return { words, minutes };
  }, [sistema]);

  const permalink = useMemo(() => {
    if (typeof window === "undefined") return `/sistema/${id || ""}`;
    return window.location.href;
  }, [id]);

  // Fallback title from main bundle if not found yet
  const fallbackApunte = useMemo(() => {
    const lopeSub = (bundle.catalog?.estudiantes || []).find((s) => s.id === "est_sub_5");
    return lopeSub?.apuntes?.find((a) => a.id === id);
  }, [bundle, id]);

  if (loading) {
    return <ApocunaCubeLoader compact message="Cargando ficha del Sistema Administrativo…" />;
  }

  if (error) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "660px" }}>
        <h1 className="page-title" style={{ fontSize: "1.6rem" }}>
          No se pudo cargar el catálogo LOPE
        </h1>
        <p className="page-lead">{error}</p>
        <div className="action-row" style={{ marginTop: "1rem" }}>
          <button type="button" className="btn-primary" onClick={fetchCatalog}>
            <RotateCcw size={15} aria-hidden="true" />
            Reintentar
          </button>
          <Link to="/escuela?tab=sistemas" className="btn-secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            Volver a Sistemas del Estado
          </Link>
        </div>
      </div>
    );
  }

  if (!sistema) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "660px" }}>
        <h1 className="page-title" style={{ fontSize: "1.6rem" }}>
          Sistema Administrativo no encontrado
        </h1>
        <p className="page-lead">
          No ubicamos la ficha{" "}
          <code>{fallbackApunte?.titulo || id || "desconocido"}</code> en el catálogo de los 11
          Sistemas Administrativos (LOPE).
        </p>
        <div className="action-row" style={{ marginTop: "1rem" }}>
          <Link to="/escuela?tab=sistemas" className="btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Volver a Sistemas del Estado (LOPE)
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sis-page">
      <div className="breadcrumb-bar">
        <Link to="/escuela?tab=sistemas" className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Volver a Sistemas del Estado (LOPE)
        </Link>
        {currentPosition >= 0 && data && (
          <span className="badge badge-mono">
            Sistema {String(currentPosition + 1).padStart(2, "0")} /{" "}
            {String(data.items.length).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* ENCABEZADO EDITORIAL */}
      <header className="page-header sis-hero">
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="badge-group" style={{ marginBottom: "0.7rem" }}>
          <span className="badge badge-green">LOPE · Ley N.° 29158</span>
          {sistema.normativa_base && (
            <span className="badge badge-blue">{sistema.normativa_base}</span>
          )}
          {sistema.curso_referencia && (
            <span className="badge">{sistema.curso_referencia}</span>
          )}
          {readingStats.words > 0 && (
            <span className="badge badge-mono">
              <Clock size={12} aria-hidden="true" />
              {readingStats.minutes} min · {readingStats.words.toLocaleString("es-PE")} palabras
            </span>
          )}
        </div>

        <h1 className="page-title">{sistema.titulo_oficial}</h1>
        <p className="page-lead">{sistema.resumen_corto}</p>

        <div className="sis-hero-meta">
          <div className="sis-hero-meta-item">
            <span className="sis-meta-label">Ente rector</span>
            <span className="sis-meta-val">{sistema.ente_rector}</span>
          </div>
          {sistema.ambito_afsp && (
            <div className="sis-hero-meta-item">
              <span className="sis-meta-label">Ámbito institucional</span>
              <span className="sis-meta-val">{sistema.ambito_afsp}</span>
            </div>
          )}
        </div>

        <div className="sis-hero-cta-row">
          <a
            href={sistema.url_oficial}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            <span>{sistema.url_oficial_label || "Ir al portal oficial del sistema"}</span>
            <ExternalLink size={15} aria-hidden="true" />
          </a>

          <BookmarkButton
            item={{
              itemId: sistema.id,
              itemType: "sistema",
              title: sistema.titulo_oficial,
              url: `/sistema/${sistema.id}`,
            }}
          />

          <a href="#guia-interactiva" className="btn-secondary">
            <span>Explorar guía interactiva</span>
          </a>

          <a href="#ensayo-analisis" className="btn-quiet">
            <BookOpen size={15} aria-hidden="true" />
            <span>Leer ensayo ({readingStats.words.toLocaleString("es-PE")} pal.)</span>
          </a>
        </div>

        {sistema.url_auditoria_nota && (
          <div className="sis-audit-note">
            <ShieldCheck size={15} aria-hidden="true" className="sis-audit-icon" />
            <span>
              <strong>Enlace oficial auditado:</strong> {sistema.url_auditoria_nota}
            </span>
          </div>
        )}
      </header>

      {/* BLOQUE DE FICHA TÉCNICA */}
      <section
        id="ficha-tecnica"
        className="sis-section"
        aria-labelledby="ficha-tecnica-heading"
      >
        <div className="section-head-bar" style={{ marginTop: 0 }}>
          <h2 id="ficha-tecnica-heading" className="section-heading">
            Ficha técnica del sistema
          </h2>
          <span className="badge badge-mono">{sistema.sistema}</span>
        </div>

        <div className="grid-2 sis-tech-grid">
          <div className="panel panel-body sis-tech-card">
            <h3 className="sis-tech-title">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Principios rectores clave</span>
            </h3>
            <ul className="sis-principles-list">
              {(sistema.principios_clave || []).map((princ, idx) => (
                <li key={idx}>{princ}</li>
              ))}
            </ul>
          </div>

          <div className="panel panel-body sis-tech-card">
            <h3 className="sis-tech-title">
              <Cpu size={16} aria-hidden="true" />
              <span>Soportes informáticos y aplicativos</span>
            </h3>
            <div className="badge-group" style={{ marginTop: "0.45rem" }}>
              {(sistema.soportes_informaticos || []).map((ti, idx) => (
                <span key={idx} className="badge badge-mono sis-ti-badge">
                  {ti}
                </span>
              ))}
            </div>

            {(sistema.datos_apocuna || []).length > 0 && (
              <div className="sis-apocuna-links">
                <h4 className="sis-tech-subtitle">
                  <Database size={14} aria-hidden="true" />
                  <span>Microdatos y fichas vinculadas en Apocuna</span>
                </h4>
                <div className="sis-apocuna-list">
                  {sistema.datos_apocuna.map((d, idx) => (
                    <Link
                      key={`${d.ruta_interna}-${idx}`}
                      to={d.ruta_interna}
                      className="sis-apocuna-item"
                    >
                      <div className="sis-apocuna-item-top">
                        <span className="sis-apocuna-item-title">{d.titulo}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </div>
                      <span className="sis-apocuna-item-note">{d.nota}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {(sistema.recursos_oficiales || []).length > 0 && (
          <div className="sis-resources-block">
            <h3 className="sis-tech-subtitle" style={{ marginBottom: "0.65rem" }}>
              <FileText size={15} aria-hidden="true" />
              <span>Recursos oficiales verificados ({sistema.recursos_oficiales.length})</span>
            </h3>
            <div className="grid-cards">
              {sistema.recursos_oficiales.map((rec, idx) => (
                <a
                  key={`${rec.url}-${idx}`}
                  href={rec.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="apoc-card apoc-card--interactive sis-resource-card accent-blue"
                >
                  <div className="card-meta-row">
                    <span className="badge">{rec.tipo}</span>
                    <ExternalLink size={14} aria-hidden="true" className="sis-resource-ext" />
                  </div>
                  <h4 className="card-title">{rec.titulo}</h4>
                  <p className="card-desc">{rec.descripcion}</p>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* GUÍA INTERACTIVA */}
      <div className="sis-section">
        <SistemaInteractiveGuide sistema={sistema} />
      </div>

      {/* BANNER DESTACADO DEL PROBLEMA CRÍTICO */}
      {sistema.problema_critico && (
        <section
          id="problema-critico"
          className="sis-section sis-problem-banner panel accent-pink"
          aria-labelledby="problema-critico-heading"
        >
          <div className="sis-problem-head">
            <span className="badge badge-pink">
              <AlertOctagon size={13} aria-hidden="true" />
              <span>Problema estructural más crítico (2023–2026)</span>
            </span>
            <h2 id="problema-critico-heading" className="sis-problem-title">
              {sistema.problema_critico.titulo}
            </h2>
            <p className="sis-problem-lead">{sistema.problema_critico.resumen_evidencia}</p>
          </div>

          {(sistema.problema_critico.indicadores_clave || []).length > 0 && (
            <div className="sis-indicators-grid">
              {sistema.problema_critico.indicadores_clave.map((ind, idx) => (
                <div key={idx} className="sis-indicator-card">
                  <span className="sis-indicator-val">{ind.valor}</span>
                  <span className="sis-indicator-label">{ind.etiqueta}</span>
                  <span className="sis-indicator-source">{ind.fuente_anio}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ENSAYO DE ~1,200 PALABRAS + RAIL STICKY */}
      <section id="ensayo-analisis" className="sis-section" aria-labelledby="ensayo-heading">
        <div className="section-head-bar" style={{ marginTop: 0 }}>
          <h2 id="ensayo-heading" className="section-heading">
            Ensayo analítico de profundidad
          </h2>
          <span className="badge badge-mono">
            {readingStats.words.toLocaleString("es-PE")} palabras · ~{readingStats.minutes} min de
            lectura
          </span>
        </div>

        <div className="read-layout">
          <article className="read-main">
            <div className="panel panel-body sis-essay-panel">
              <div
                className="markdown-prose"
                dangerouslySetInnerHTML={{ __html: essayHtml }}
              />
            </div>

            {(sistema.referencias_apa || []).length > 0 && (
              <section
                id="referencias-apa"
                className="panel panel-body sis-apa-section"
                aria-labelledby="apa-heading"
              >
                <h2 id="apa-heading" className="sis-apa-title">
                  Referencias bibliográficas y normativas (APA 7.ª ed.)
                </h2>
                <ol className="sis-apa-list">
                  {sistema.referencias_apa.map((ref, idx) => (
                    <li key={idx} className="sis-apa-item">
                      {renderApaWithLinks(ref)}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </article>

          <aside className="read-rail" aria-label="Navegación y metadatos del ensayo">
            <div className="rail-card accent-green">
              <h3 className="rail-title">Resumen de lectura</h3>
              <dl className="meta-dl">
                <div className="meta-dl-row">
                  <dt>Extensión del ensayo</dt>
                  <dd>{readingStats.words.toLocaleString("es-PE")} palabras netas</dd>
                </div>
                <div className="meta-dl-row">
                  <dt>Tiempo estimado</dt>
                  <dd>{readingStats.minutes} minutos</dd>
                </div>
                <div className="meta-dl-row">
                  <dt>Normativa base</dt>
                  <dd>{sistema.normativa_base}</dd>
                </div>
              </dl>

              <div className="sis-rail-actions">
                <a
                  href={sistema.url_oficial}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{ width: "100%" }}
                >
                  <span>Portal oficial auditado</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <div className="sis-copy-row">
                  <span className="sis-copy-label">Enlace permanente</span>
                  <CopyButton
                    text={permalink}
                    label="Copiar enlace"
                    ariaLabel="Copiar enlace permanente de esta ficha"
                  />
                </div>
              </div>
            </div>

            {essayHeadings.length > 0 && (
              <nav className="rail-card" aria-label="Índice rápido del ensayo">
                <h3 className="rail-title">Índice del ensayo</h3>
                <ul className="toc-list">
                  {essayHeadings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                  {(sistema.referencias_apa || []).length > 0 && (
                    <li>
                      <a href="#referencias-apa">Referencias APA 7.ª ed.</a>
                    </li>
                  )}
                </ul>
              </nav>
            )}

            {(prevSistema || nextSistema) && (
              <nav
                className="rail-card sis-prevnext-card"
                aria-label="Navegación entre los 11 sistemas LOPE"
              >
                <h3 className="rail-title">Explorar los 11 sistemas LOPE</h3>
                <div className="sis-prevnext-links">
                  {prevSistema && (
                    <Link to={`/sistema/${prevSistema.id}`} className="sis-prevnext-link">
                      <span className="sis-prevnext-dir">
                        <ArrowLeft size={13} aria-hidden="true" />
                        <span>Anterior</span>
                      </span>
                      <span className="sis-prevnext-name">{prevSistema.sistema}</span>
                    </Link>
                  )}
                  {nextSistema && (
                    <Link
                      to={`/sistema/${nextSistema.id}`}
                      className="sis-prevnext-link sis-prevnext-link--next"
                    >
                      <span className="sis-prevnext-dir">
                        <span>Siguiente</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </span>
                      <span className="sis-prevnext-name">{nextSistema.sistema}</span>
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
};
