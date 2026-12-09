import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { marked } from "marked";
import type { ApocunaBundle } from "../types/apocuna";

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
  const nota = (bundle.notas || []).find((n) => n.id === id);

  const htmlBody = useMemo(() => {
    if (!nota) return "";
    return marked.parse(nota.contenido_md || "") as string;
  }, [nota]);

  if (!nota) {
    return (
      <div className="apoc-card">
        <h2 className="card-title">Ensayo no encontrado</h2>
        <Link to="/biblioteca?tab=notas" className="btn-primary">
          <ArrowLeft size={14} /> Volver a Notas y Ensayos
        </Link>
      </div>
    );
  }

  const maquetaSrc = nota.maqueta ? resolveMaquetaSrc(nota.maqueta) : "";
  const isExternalMaqueta = /^https?:\/\//i.test(maquetaSrc);

  return (
    <div>
      <div style={{ marginBottom: "0.9rem" }}>
        <Link to="/biblioteca?tab=notas" className="btn-secondary">
          <ArrowLeft size={14} /> Volver a Notas y Ensayos
        </Link>
      </div>

      <article className="hero-banner">
        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="hero-banner-inner">
          <div className="card-meta-row" style={{ marginBottom: "0.45rem" }}>
            <span className="badge badge-pink">{nota.tipo}</span>
            <span className="badge">{nota.fecha} • {nota.autor}</span>
          </div>
          <h1 className="hero-title">{nota.titulo}</h1>
        </div>
      </article>

      {maquetaSrc && (
        <section className="apoc-card card-accent-blue" style={{ marginBottom: "1.2rem" }}>
          <div className="card-meta-row">
            <span className="badge badge-blue">
              {isExternalMaqueta ? "PRESENTACIÓN INTERACTIVA" : "MAQUETA INTERACTIVA APOCUNOSO"}
            </span>
            <a
              href={maquetaSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem" }}
            >
              Abrir en pantalla completa ↗
            </a>
          </div>
          <iframe
            src={maquetaSrc}
            title={nota.titulo}
            allowFullScreen
            style={{
              width: "100%",
              height: `${nota.maqueta_altura || 780}px`,
              border: "1.5px solid var(--surface-border)",
              background: "#FAF7E9",
            }}
          />
        </section>
      )}

      <article className="apoc-card">
        <div
          className="markdown-prose"
          dangerouslySetInnerHTML={{ __html: htmlBody }}
        />
      </article>
    </div>
  );
};
