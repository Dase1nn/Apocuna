import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronUp, Clock, Download, ExternalLink } from "lucide-react";
import { marked } from "marked";
import type { ApocunaBundle, NotaEnsayo } from "../types/apocuna";
import { formatHumanDate, sanitizeMarkdownHtml, stripMarkdown } from "../lib/formatters";
import { BookmarkButton } from "../components/BookmarkButton";

type NotaExtended = NotaEnsayo & {
  lectura_min?: number;
  palabras?: number;
};

interface Props {
  bundle: ApocunaBundle;
}

function resolveAssetSrc(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return "";
  }
  return `/${trimmed.replace(/^\/+/, "")}`;
}

function resolveMaquetaTheme(): "obsidian" | "paper" {
  if (typeof document === "undefined") return "paper";
  const resolved = document.documentElement.getAttribute("data-resolved-theme");
  return resolved === "dark" ? "obsidian" : "paper";
}

export const NotaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const nota = ((bundle.notas || []) as NotaExtended[]).find((n) => n.id === id);

  const htmlBody = useMemo(() => {
    if (!nota) return "";
    const parsed = marked.parse(nota.contenido_md || "") as string;
    return sanitizeMarkdownHtml(parsed);
  }, [nota]);

  const readingStats = useMemo(() => {
    if (!nota) return { lecturaMin: 0, palabras: 0 };
    const rawWords = stripMarkdown(nota.contenido_md || nota.resumen || "")
      .split(/\s+/)
      .filter(Boolean).length;
    const palabras =
      typeof nota.palabras === "number" && nota.palabras > 0 ? nota.palabras : rawWords;
    const lecturaMin =
      typeof nota.lectura_min === "number" && nota.lectura_min > 0
        ? nota.lectura_min
        : Math.max(1, Math.round(palabras / 220));
    return { lecturaMin, palabras };
  }, [nota]);

  const maquetaRaw = nota?.maqueta ? resolveAssetSrc(nota.maqueta) : "";
  const isExternalMaqueta = /^https?:\/\//i.test(maquetaRaw);
  const maquetaVersion = encodeURIComponent(bundle.meta?.generated_at_utc || "2026-12-27-v2");
  const maquetaSrc =
    maquetaRaw && !isExternalMaqueta && /\.html$/i.test(maquetaRaw)
      ? `${maquetaRaw}?v=${maquetaVersion}`
      : maquetaRaw;

  const syncIframeTheme = useCallback(() => {
    if (isExternalMaqueta) return;
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;
      const targetTheme = resolveMaquetaTheme();
      doc.documentElement.setAttribute("data-theme", targetTheme);
      if (doc.body && doc.body.hasAttribute("data-theme")) {
        doc.body.setAttribute("data-theme", targetTheme);
      }
    } catch {
      // Cross-origin iframe: theme sync not permitted
    }
  }, [isExternalMaqueta]);

  useEffect(() => {
    if (!maquetaSrc || isExternalMaqueta || typeof MutationObserver === "undefined") return;
    syncIframeTheme();
    const observer = new MutationObserver(() => syncIframeTheme());
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-resolved-theme", "data-theme"],
    });
    return () => observer.disconnect();
  }, [maquetaSrc, isExternalMaqueta, syncIframeTheme]);

  if (!nota) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "640px" }}>
        <h1 className="page-title" style={{ fontSize: "1.6rem" }}>
          Ensayo no encontrado
        </h1>
        <p className="page-lead">No ubicamos este ensayo en la biblioteca de Apocuna.</p>
        <div className="action-row" style={{ marginTop: "1rem" }}>
          <Link to="/biblioteca?tab=notas" className="btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Volver a Notas y Ensayos
          </Link>
        </div>
      </div>
    );
  }

  const clampedHeight =
    typeof nota.maqueta_altura === "number" && Number.isFinite(nota.maqueta_altura)
      ? Math.max(600, Math.min(1300, Math.round(nota.maqueta_altura)))
      : undefined;

  const gifSrc =
    nota.imagen && /\.gif(\?.*)?$/i.test(nota.imagen.trim()) ? resolveAssetSrc(nota.imagen) : "";
  const gifFilename = gifSrc
    ? gifSrc.split("/").pop()?.split("?")[0] || "maqueta_apocunoso.gif"
    : "maqueta_apocunoso.gif";

  return (
    <div>
      <div className="breadcrumb-bar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem" }}>
        <Link to="/biblioteca?tab=notas" className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Volver a Notas y Ensayos
        </Link>
        <BookmarkButton
          item={{
            itemId: nota.id,
            itemType: "nota",
            title: nota.titulo,
            url: `/nota/${nota.id}`,
          }}
        />
      </div>

      <header className="page-header">
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "1rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="badge-group" style={{ marginBottom: "0.6rem" }}>
          <span className="badge badge-pink">{nota.tipo}</span>
          {nota.fecha && <span className="badge badge-mono">{formatHumanDate(nota.fecha)}</span>}
          {nota.autor && <span className="badge">{nota.autor}</span>}
          {readingStats.lecturaMin > 0 && (
            <span className="badge">
              <Clock size={12} aria-hidden="true" style={{ marginRight: "0.25rem" }} />
              {readingStats.lecturaMin} min
              {readingStats.palabras > 0 ? ` · ${readingStats.palabras} palabras` : ""}
            </span>
          )}
        </div>
        <h1 className="page-title">{nota.titulo}</h1>
      </header>

      {maquetaSrc && (
        <section className="maqueta-shell" aria-label="Recurso interactivo integrado">
          <div className="maqueta-toolbar">
            <span className="badge badge-blue">
              {isExternalMaqueta ? "Presentación interactiva" : "Maqueta interactiva Apocunoso"}
            </span>
            <a
              href={maquetaSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Abrir en pantalla completa
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="maqueta-iframe-wrap">
            {!iframeLoaded && (
              <div
                style={{
                  padding: "1rem 1.25rem",
                  fontSize: "0.875rem",
                  color: "var(--text-muted)",
                  borderBottom: "1px solid var(--surface-border-subtle)",
                }}
                role="status"
              >
                Cargando recurso interactivo… Si demora, ábrelo en pantalla completa con el botón
                superior.
              </div>
            )}
            <iframe
              ref={iframeRef}
              src={maquetaSrc}
              title={nota.titulo}
              loading="lazy"
              referrerPolicy="no-referrer"
              sandbox={
                isExternalMaqueta
                  ? "allow-scripts allow-same-origin"
                  : "allow-scripts allow-same-origin allow-popups"
              }
              allowFullScreen
              onLoad={() => {
                setIframeLoaded(true);
                syncIframeTheme();
              }}
              className="maqueta-iframe"
              style={clampedHeight ? { height: `${clampedHeight}px` } : undefined}
            />
          </div>
          {gifSrc && (
            <div
              style={{
                borderTop: "1px solid var(--surface-border-subtle)",
                padding: "0.85rem 1.15rem",
              }}
            >
              <div className="action-row" style={{ justifyContent: "space-between" }}>
                <button
                  type="button"
                  className="btn-quiet"
                  aria-expanded={gifOpen}
                  onClick={() => setGifOpen((v) => !v)}
                >
                  {gifOpen ? (
                    <ChevronUp size={15} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={15} aria-hidden="true" />
                  )}
                  <span>Ver o descargar versión GIF animada de la maqueta</span>
                </button>
                <a href={gifSrc} download={gifFilename} className="btn-secondary">
                  <Download size={14} aria-hidden="true" />
                  Descargar GIF
                </a>
              </div>
              {gifOpen && (
                <div style={{ marginTop: "0.85rem" }}>
                  <img
                    src={gifSrc}
                    alt={`${nota.titulo} (versión GIF animada)`}
                    loading="lazy"
                    style={{
                      width: "100%",
                      maxHeight: "520px",
                      objectFit: "contain",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--surface-border-subtle)",
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <article className="panel panel-body nota-article">
        <div
          className="markdown-prose"
          dangerouslySetInnerHTML={{ __html: htmlBody }}
        />
      </article>
    </div>
  );
};
