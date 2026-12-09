import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";

interface Props {
  bundle: ApocunaBundle;
}

export const FichaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const origen = searchParams.get("origen") || "datos";
  const from = searchParams.get("from");
  const backUrl = origen === "fen" ? "/fen" : from ? `/datos?${from}` : "/datos";

  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const ficha = resolveFichaForItem(fichas, id);

  if (!ficha) {
    return (
      <div className="apoc-card">
        <h2 className="card-title">Ficha técnica no encontrada</h2>
        <p className="card-desc">No se ubicó la ficha `{id}` en el catálogo actual.</p>
        <div className="card-actions">
          <Link to={backUrl} className="btn-primary">
            <ArrowLeft size={14} /> Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: "0.9rem" }}>
        <Link to={backUrl} className="btn-secondary">
          <ArrowLeft size={14} /> Volver al catálogo (sin perder filtros)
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
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <span className="badge badge-blue">FICHA TÉCNICA METODOLÓGICA</span>
              {ficha.categoria && <span className="badge">{ficha.categoria}</span>}
              {ficha.frecuencia && <span className="badge badge-green">{ficha.frecuencia}</span>}
            </div>
          </div>
          <div className="card-inst">{ficha.institucion}</div>
          <h1 className="hero-title" style={{ marginTop: "0.25rem" }}>
            {ficha.nombre}
          </h1>
          <p className="hero-subtitle">{ficha.resumen_ejecutivo}</p>
          <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginTop: "0.6rem" }}>
            <strong>📦 Tipo:</strong> {ficha.tipo_insumo || "Datos"} &nbsp;•&nbsp;{" "}
            <strong>🔓 Acceso:</strong> {ficha.acceso || "Acceso abierto"}
          </p>
          {ficha.url_oficial && (
            <div className="card-actions" style={{ marginTop: "0.75rem" }}>
              <a
                href={ficha.url_oficial}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                Acceder a la fuente oficial <ExternalLink size={14} />
              </a>
            </div>
          )}
        </div>
      </article>

      {((ficha.guia_acceso && ficha.guia_acceso.length > 0) ||
        (ficha.capturas_acceso && ficha.capturas_acceso.length > 0)) && (
        <section className="apoc-card card-accent-blue" style={{ marginBottom: "1rem" }}>
          <div className="card-meta-row">
            <span className="badge badge-blue">GUÍA DE ACCESO</span>
            <span className="badge">RUTA PASO A PASO EN LA PLATAFORMA OFICIAL</span>
          </div>
          <h2 className="card-title">Cómo encontrar y descargar los datos / microdatos</h2>
          {ficha.guia_acceso && ficha.guia_acceso.length > 0 && (
            <ol style={{ paddingLeft: "1.3rem", margin: "0.25rem 0 0.5rem 0", lineHeight: 1.65 }}>
              {ficha.guia_acceso.map((paso, idx) => (
                <li key={idx}>{paso}</li>
              ))}
            </ol>
          )}
          {ficha.capturas_acceso &&
            ficha.capturas_acceso.map((cap, idx) => (
              <figure key={idx} style={{ margin: "0.5rem 0 0 0" }}>
                <img
                  src={`/${cap.ruta.replace(/^\/+/, "")}`}
                  alt={cap.pie}
                  className="preview-img"
                />
                <figcaption
                  style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.35rem" }}
                >
                  📸 {cap.pie}
                </figcaption>
              </figure>
            ))}
        </section>
      )}

      <div className="grid-2">
        <section className="apoc-card card-accent-blue">
          <span className="badge badge-blue">SECCIÓN 01 · VARIABLES Y FORMATOS</span>
          <h3 className="card-title">¿Qué contiene y en qué formatos?</h3>
          <p className="card-desc">{ficha.contenido_variables?.descripcion}</p>
          <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
            {(ficha.contenido_variables?.modulos_principales || []).map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
          <div className="filter-chips-row">
            {(ficha.contenido_variables?.formatos || []).map((fmt, i) => (
              <span key={i} className="badge">
                {fmt}
              </span>
            ))}
          </div>
        </section>

        <section className="apoc-card card-accent-green">
          <span className="badge badge-green">SECCIÓN 02 · ALCANCE Y CRUCES</span>
          <h3 className="card-title">Alcance, cobertura y llaves de cruce</h3>
          <ul style={{ paddingLeft: "1.2rem", margin: 0, lineHeight: 1.65 }}>
            <li>
              <strong>Unidad de análisis:</strong> {ficha.alcance_cobertura?.unidad_analisis}
            </li>
            <li>
              <strong>Cobertura geográfica:</strong> {ficha.alcance_cobertura?.cobertura_geografica}
            </li>
            <li>
              <strong>Serie temporal:</strong> {ficha.alcance_cobertura?.cobertura_temporal}
            </li>
            <li>
              <strong>Llaves recomendadas de cruce:</strong>{" "}
              <code>{ficha.alcance_cobertura?.llaves_cruce}</code>
            </li>
          </ul>
        </section>

        <section className="apoc-card card-accent-gold">
          <span className="badge badge-gold">SECCIÓN 03 · APLICACIONES</span>
          <h3 className="card-title">Usos recomendados en política pública</h3>
          <ul style={{ paddingLeft: "1.2rem", margin: 0, lineHeight: 1.65 }}>
            {(ficha.usos_aplicaciones || []).map((u, i) => (
              <li key={i}>{u}</li>
            ))}
          </ul>
        </section>

        <section className="apoc-card card-accent-pink">
          <span className="badge badge-pink">SECCIÓN 04 · RIGOR METODOLÓGICO</span>
          <h3 className="card-title">Precauciones y limitaciones</h3>
          <ul style={{ paddingLeft: "1.2rem", margin: 0, lineHeight: 1.65 }}>
            {(ficha.precauciones_metodologicas || []).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>
      </div>

      {(ficha.investigaciones_referencia || []).length > 0 && (
        <section className="apoc-card" style={{ marginTop: "1rem" }}>
          <span className="badge">05 · EVIDENCIA APLICADA</span>
          <h3 className="card-title">Estudios y reportes recomendados</h3>
          <div className="grid-cards">
            {ficha.investigaciones_referencia!.map((ref, idx) => (
              <div
                key={idx}
                style={{ border: "1px solid var(--surface-border-muted)", padding: "0.75rem" }}
              >
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  {ref.autores} • {ref.anio}
                </div>
                <strong style={{ display: "block", margin: "0.25rem 0" }}>{ref.titulo}</strong>
                <p className="card-desc">{ref.uso_especifico}</p>
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ marginTop: "0.5rem" }}
                  >
                    Consultar estudio <ExternalLink size={13} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
