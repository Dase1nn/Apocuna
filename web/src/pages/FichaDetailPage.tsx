import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { resolveFichaForItem } from "../lib/dataService";
import { CopyButton } from "../components/CopyButton";
import { BookmarkButton } from "../components/BookmarkButton";

interface Props {
  bundle: ApocunaBundle;
}

export const FichaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const origen = searchParams.get("origen") || "datos";
  const from = searchParams.get("from");
  const observatorios = bundle.catalog?.observatorios || [];
  const obsOrigen =
    origen !== "datos" && origen !== "fen"
      ? observatorios.find((o) => o.slug === origen)
      : undefined;
  const backUrl =
    origen === "fen"
      ? "/fen?tab=catalogo"
      : obsOrigen
        ? `/observatorio/${obsOrigen.slug}?tab=catalogo`
        : from
          ? `/datos?${from}`
          : "/datos";
  const backLabel =
    origen === "fen"
      ? "Volver a Monitoreo El Niño"
      : obsOrigen
        ? `Volver a ${obsOrigen.nombre_corto || obsOrigen.nombre}`
        : "Volver a Políticas y Datos";

  const fichas = bundle.catalog?.fichas_tecnicas || [];
  const ficha = resolveFichaForItem(fichas, id);

  if (!ficha) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "640px" }}>
        <h1 className="page-title" style={{ fontSize: "1.6rem" }}>
          Ficha técnica no encontrada
        </h1>
        <p className="page-lead">
          No ubicamos la ficha <code>{id}</code> en el catálogo vigente.
        </p>
        <div className="action-row" style={{ marginTop: "1rem" }}>
          <Link to={backUrl} className="btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  const hasGuide =
    (ficha.guia_acceso && ficha.guia_acceso.length > 0) ||
    (ficha.capturas_acceso && ficha.capturas_acceso.length > 0);
  const interpretacion = ficha.interpretacion_indicadores || [];
  const fichaBase = ficha.ficha_base_id
    ? fichas.find((f) => f.id === ficha.ficha_base_id)
    : undefined;
  const fichasTematicas = fichas.filter((f) => f.ficha_base_id === ficha.id);
  const formats = ficha.contenido_variables?.formatos || [];
  const keysText = ficha.alcance_cobertura?.llaves_cruce || "";
  const refs = ficha.investigaciones_referencia || [];

  const getObsLabel = (slug?: string): string | undefined => {
    if (!slug) return undefined;
    if (slug === "fen") return "El Niño y GRD";
    return observatorios.find((o) => o.slug === slug)?.nombre_corto || slug;
  };

  return (
    <div>
      <div className="breadcrumb-bar">
        <Link to={backUrl} className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          {backLabel}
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
          {ficha.institucion && <span className="badge badge-blue">{ficha.institucion}</span>}
          {ficha.categoria && <span className="badge">{ficha.categoria}</span>}
          {ficha.observatorio_slug && (
            <span className="badge badge-gold">
              Ficha temática · {getObsLabel(ficha.observatorio_slug)}
            </span>
          )}
          {ficha.frecuencia && <span className="badge badge-green">{ficha.frecuencia}</span>}
        </div>
        <h1 className="page-title">{ficha.nombre}</h1>
        {ficha.resumen_ejecutivo && <p className="page-lead">{ficha.resumen_ejecutivo}</p>}
      </header>

      <div className="read-layout">
        <article className="read-main">
          {fichaBase && (
            <section className="panel panel-body accent-gold" style={{ marginBottom: "1.5rem" }}>
              <div className="badge-group" style={{ marginBottom: "0.4rem" }}>
                <span className="badge badge-gold">Guía matriz de la plataforma</span>
              </div>
              <p className="card-desc" style={{ marginBottom: "0.75rem" }}>
                Esta es una ficha técnica temática. Para el tutorial general de navegación,
                exportación y uso de la plataforma base, consulta{" "}
                <strong>{fichaBase.nombre}</strong>.
              </p>
              <div className="action-row">
                <Link
                  to={`/ficha/${fichaBase.id}${
                    origen && origen !== "datos" ? `?origen=${encodeURIComponent(origen)}` : ""
                  }`}
                  className="btn-secondary"
                >
                  Ver ficha general de uso
                </Link>
              </div>
            </section>
          )}

          {hasGuide && (
            <section id="guia-acceso" className="read-section">
              <h2>Cómo encontrar y descargar los datos</h2>
              {ficha.guia_acceso && ficha.guia_acceso.length > 0 && (
                <ol className="read-list">
                  {ficha.guia_acceso.map((paso, idx) => (
                    <li key={idx}>{paso}</li>
                  ))}
                </ol>
              )}
              {ficha.capturas_acceso &&
                ficha.capturas_acceso.map((cap, idx) => (
                  <figure key={idx} className="figure-block">
                    <img
                      src={`/${cap.ruta.replace(/^\/+/, "")}`}
                      alt={cap.pie}
                      loading="lazy"
                      className="preview-img-natural"
                    />
                    <figcaption className="figure-caption">{cap.pie}</figcaption>
                  </figure>
                ))}
            </section>
          )}

          {interpretacion.length > 0 && (
            <section id="interpretacion" className="read-section">
              <h2>Cómo interpretar los datos</h2>
              <ul className="read-list">
                {interpretacion.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          <section id="variables" className="read-section">
            <h2>Variables y módulos principales</h2>
            {ficha.contenido_variables?.descripcion && (
              <p className="card-desc">{ficha.contenido_variables.descripcion}</p>
            )}
            {(ficha.contenido_variables?.modulos_principales || []).length > 0 && (
              <ul className="read-list">
                {ficha.contenido_variables!.modulos_principales!.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            )}
            {formats.length > 0 && (
              <div className="badge-group" style={{ marginTop: "0.85rem" }}>
                {formats.map((fmt, i) => (
                  <span key={i} className="badge badge-mono">
                    {fmt}
                  </span>
                ))}
              </div>
            )}
          </section>

          {(ficha.usos_aplicaciones || []).length > 0 && (
            <section id="usos" className="read-section">
              <h2>Usos recomendados en política pública</h2>
              <ul className="read-list">
                {ficha.usos_aplicaciones!.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </section>
          )}

          {(ficha.precauciones_metodologicas || []).length > 0 && (
            <section id="precauciones" className="read-section">
              <h2>Precauciones y limitaciones metodológicas</h2>
              <ul className="read-list">
                {ficha.precauciones_metodologicas!.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>
          )}

          {fichasTematicas.length > 0 && (
            <section id="fichas-tematicas" className="read-section">
              <h2>Fichas técnicas temáticas vinculadas ({fichasTematicas.length})</h2>
              <p className="card-desc" style={{ marginBottom: "0.9rem" }}>
                Guías específicas por observatorio y programa presupuestal para buscar, extraer e
                interpretar información puntual usando esta plataforma:
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {fichasTematicas.map((tf) => (
                  <div key={tf.id} className="panel panel-body accent-gold">
                    <div className="badge-group" style={{ marginBottom: "0.35rem" }}>
                      {tf.observatorio_slug && (
                        <span className="badge badge-gold">
                          {getObsLabel(tf.observatorio_slug)}
                        </span>
                      )}
                      {tf.frecuencia && <span className="badge">{tf.frecuencia}</span>}
                    </div>
                    <h3 className="card-title" style={{ marginTop: "0.2rem" }}>
                      {tf.nombre}
                    </h3>
                    {tf.resumen_ejecutivo && (
                      <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                        {tf.resumen_ejecutivo}
                      </p>
                    )}
                    <div className="action-row" style={{ marginTop: "0.65rem" }}>
                      <Link
                        to={`/ficha/${tf.id}${
                          tf.observatorio_slug
                            ? `?origen=${encodeURIComponent(tf.observatorio_slug)}`
                            : ""
                        }`}
                        className="btn-secondary"
                      >
                        Abrir ficha temática
                      </Link>
                      {tf.url_oficial && (
                        <a
                          href={tf.url_oficial}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Portal oficial
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {refs.length > 0 && (
            <section id="referencias" className="read-section">
              <h2>Estudios y reportes de referencia</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {refs.map((ref, idx) => (
                  <div key={idx} className="panel panel-body">
                    <div className="card-footnote">
                      {ref.autores}
                      {ref.anio ? ` · ${ref.anio}` : ""}
                    </div>
                    <h3 className="card-title" style={{ marginTop: "0.25rem" }}>
                      {ref.titulo}
                    </h3>
                    {ref.uso_especifico && (
                      <p className="card-desc" style={{ marginTop: "0.3rem" }}>
                        {ref.uso_especifico}
                      </p>
                    )}
                    {ref.url && (
                      <div className="action-row" style={{ marginTop: "0.6rem" }}>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-quiet"
                        >
                          Consultar estudio
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="read-rail" aria-label="Resumen técnico de la fuente">
          <div className="rail-card accent-blue">
            {ficha.url_oficial && (
              <a
                href={ficha.url_oficial}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{ width: "100%" }}
              >
                Acceder al portal oficial
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}

            <BookmarkButton
              item={{
                itemId: ficha.id,
                itemType: "ficha_tecnica",
                title: ficha.nombre,
                url: `/ficha/${ficha.id}`,
              }}
              className="bookmark-btn--full"
            />

            <dl className="meta-dl">
              <div className="meta-dl-row">
                <dt>Tipo de insumo</dt>
                <dd>{ficha.tipo_insumo || "Datos públicos"}</dd>
              </div>
              <div className="meta-dl-row">
                <dt>Condición de acceso</dt>
                <dd>{ficha.acceso || "Acceso abierto"}</dd>
              </div>
              {ficha.alcance_cobertura?.unidad_analisis && (
                <div className="meta-dl-row">
                  <dt>Unidad de análisis</dt>
                  <dd>{ficha.alcance_cobertura.unidad_analisis}</dd>
                </div>
              )}
              {ficha.alcance_cobertura?.cobertura_geografica && (
                <div className="meta-dl-row">
                  <dt>Cobertura geográfica</dt>
                  <dd>{ficha.alcance_cobertura.cobertura_geografica}</dd>
                </div>
              )}
              {ficha.alcance_cobertura?.cobertura_temporal && (
                <div className="meta-dl-row">
                  <dt>Serie temporal</dt>
                  <dd>{ficha.alcance_cobertura.cobertura_temporal}</dd>
                </div>
              )}
            </dl>

            {keysText && (
              <div>
                <div className="field-label" style={{ marginBottom: "0.35rem" }}>
                  Llaves recomendadas de cruce
                </div>
                <div className="copy-code-box">
                  <code>{keysText}</code>
                  <CopyButton
                    text={keysText}
                    label="Copiar"
                    ariaLabel="Copiar llaves de cruce"
                  />
                </div>
              </div>
            )}
          </div>

          <nav className="rail-card" aria-label="Índice de la ficha">
            <h2 className="rail-title">Contenido de la ficha</h2>
            <ul className="toc-list">
              {hasGuide && (
                <li>
                  <a href="#guia-acceso">Cómo encontrar y descargar</a>
                </li>
              )}
              {interpretacion.length > 0 && (
                <li>
                  <a href="#interpretacion">Cómo interpretar los datos</a>
                </li>
              )}
              <li>
                <a href="#variables">Variables y formatos</a>
              </li>
              {(ficha.usos_aplicaciones || []).length > 0 && (
                <li>
                  <a href="#usos">Usos en política pública</a>
                </li>
              )}
              {(ficha.precauciones_metodologicas || []).length > 0 && (
                <li>
                  <a href="#precauciones">Precauciones metodológicas</a>
                </li>
              )}
              {fichasTematicas.length > 0 && (
                <li>
                  <a href="#fichas-tematicas">
                    Fichas temáticas ({fichasTematicas.length})
                  </a>
                </li>
              )}
              {refs.length > 0 && (
                <li>
                  <a href="#referencias">Estudios de referencia</a>
                </li>
              )}
            </ul>
          </nav>
        </aside>
      </div>
    </div>
  );
};
