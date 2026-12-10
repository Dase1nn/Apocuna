import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { marked } from "marked";
import type { ApocunaBundle } from "../types/apocuna";
import { formatHumanDate, sanitizeMarkdownHtml } from "../lib/formatters";

interface Props {
  bundle: ApocunaBundle;
}

function resolveMaquetaSrc(maqueta: string): string {
  const trimmed = maqueta.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `/${trimmed.replace(/^\/+/, "")}`;
}

export const NotaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const nota = (bundle.notas || []).find((n) => n.id === id);

  const htmlBody = useMemo(() => {
    if (!nota) return "";
    const parsed = marked.parse(nota.contenido_md || "") as string;
    return sanitizeMarkdownHtml(parsed);
  }, [nota]);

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

  const maquetaSrc = nota.maqueta ? resolveMaquetaSrc(nota.maqueta) : "";
  const isExternalMaqueta = /^https?:\/\//i.test(maquetaSrc);

  return (
    <div>
      <div className="breadcrumb-bar">
        <Link to="/biblioteca?tab=notas" className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Volver a Notas y Ensayos
        </Link>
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
              src={maquetaSrc}
              title={nota.titulo}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups"
              allowFullScreen
              onLoad={() => setIframeLoaded(true)}
              className="maqueta-iframe"
            />
          </div>
        </section>
      )}

      <article className="panel panel-body">
        <div
          className="markdown-prose"
          dangerouslySetInnerHTML={{ __html: htmlBody }}
        />
      </article>
    </div>
  );
};
