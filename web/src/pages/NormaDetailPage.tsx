import React, { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { formatEntityName, formatHumanDate } from "../lib/formatters";
import { CopyButton } from "../components/CopyButton";

interface Props {
  bundle: ApocunaBundle;
}

export const NormaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const fromQuery = searchParams.get("from");
  const backPath = fromQuery ? `/normas?${fromQuery}` : "/normas";

  const norma = (bundle.live_feeds?.normas_oficiales || []).find((n) => n.id === id);

  const politicasMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of bundle.catalog?.politicas_nacionales || []) {
      map[p.id] = p.nombre;
    }
    return map;
  }, [bundle.catalog]);

  if (!norma) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "640px" }}>
        <h1 className="page-title" style={{ fontSize: "1.6rem" }}>
          Ficha normativa no encontrada
        </h1>
        <p className="page-lead">
          La norma solicitada (<code>{id}</code>) no figura en el índice actual.
        </p>
        <div className="action-row" style={{ marginTop: "1rem" }}>
          <Link to={backPath} className="btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Volver a Rastrea la Norma
          </Link>
        </div>
      </div>
    );
  }

  const pns = (norma.politica_nacional || []).filter((p) => p.id && p.id !== "ninguna");
  const isPolicy = (norma.eje || "").toLowerCase() === "policy";
  const normLabel = `${norma.tipo || ""} ${norma.numero_raw || norma.numero || ""}`.trim();
  const estado = norma.estado || "Borrador IA";

  return (
    <div>
      <div className="breadcrumb-bar">
        <Link to={backPath} className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" />
          Volver a Rastrea la Norma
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
          <span className={`badge ${isPolicy ? "badge-green" : "badge-blue"}`}>
            {isPolicy ? "Policy" : "Polity"}
          </span>
          <span className="badge badge-gold">{estado}</span>
          {norma.subtema && <span className="badge">{norma.subtema}</span>}
          {norma.fecha_publicacion && (
            <span className="badge badge-mono">{formatHumanDate(norma.fecha_publicacion)}</span>
          )}
        </div>
        <div className="card-inst" style={{ marginBottom: "0.25rem" }}>
          {formatEntityName(norma.entidad)}
        </div>
        <h1 className="page-title">{normLabel}</h1>
        {norma.sumilla && <p className="page-lead">{norma.sumilla}</p>}
      </header>

      <div className="read-layout">
        <article className="read-main">
          <section className="read-section">
            <h2>¿Qué dispone esta norma?</h2>
            <p className="card-desc" style={{ lineHeight: 1.7 }}>
              {norma.que_dispone || "Sin síntesis disponible; consulta la publicación oficial."}
            </p>
          </section>

          {(norma.repercusiones_esperadas || []).length > 0 && (
            <section className="read-section">
              <h2>Repercusiones esperadas y citas verificadas</h2>
              {norma.repercusiones_esperadas!.map((rep, i) => (
                <div key={i} className="repercusion-item">
                  {rep.articulo && <span className="badge badge-gold">{rep.articulo}</span>}
                  <p className="card-desc" style={{ marginTop: rep.articulo ? "0.45rem" : 0 }}>
                    {rep.efecto}
                  </p>
                  {rep.cita && (
                    <blockquote className="quote-citation">«{rep.cita}»</blockquote>
                  )}
                </div>
              ))}
            </section>
          )}

          {(norma.normas_citadas || []).length > 0 && (
            <section className="read-section">
              <h2>Normas citadas</h2>
              <ul className="read-list">
                {norma.normas_citadas!.map((c, idx) => (
                  <li key={idx}>
                    <strong>
                      {c.tipo} {c.numero}
                      {c.anio ? `-${c.anio}` : ""}
                    </strong>
                    {c.relacion_detectada ? ` — ${c.relacion_detectada}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(norma.preguntas_a_verificar || []).length > 0 && (
            <section className="read-section">
              <h2>Preguntas de verificación e investigación</h2>
              <ul className="read-list">
                {norma.preguntas_a_verificar!.map((preg, idx) => (
                  <li key={idx}>{preg}</li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="read-rail" aria-label="Trazabilidad y acciones oficiales">
          <div className="rail-card accent-blue">
            {norma.url_oficial && (
              <a
                href={norma.url_oficial}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{ width: "100%" }}
              >
                Ver publicación en El Peruano
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}

            <div>
              <div className="field-label" style={{ marginBottom: "0.3rem" }}>
                Identificador de norma
              </div>
              <div className="copy-code-box">
                <code>{normLabel}</code>
                <CopyButton
                  text={normLabel}
                  label="Copiar"
                  ariaLabel="Copiar identificador de la norma"
                />
              </div>
            </div>

            <dl className="meta-dl">
              <div className="meta-dl-row">
                <dt>Entidad emisora</dt>
                <dd>{formatEntityName(norma.entidad) || "No especificada"}</dd>
              </div>
              <div className="meta-dl-row">
                <dt>Fecha de publicación</dt>
                <dd>{formatHumanDate(norma.fecha_publicacion) || "Reciente"}</dd>
              </div>
              <div className="meta-dl-row">
                <dt>Alineación CEPLAN</dt>
                <dd>
                  {pns.length > 0 ? (
                    pns.map((p, idx) => (
                      <div key={idx} style={{ marginTop: idx > 0 ? "0.35rem" : 0 }}>
                        <strong>{politicasMap[p.id] || p.id}</strong>
                        {p.tipo_alineacion ? ` (${p.tipo_alineacion})` : ""}
                        {p.evidencia ? `: ${p.evidencia}` : ""}
                      </div>
                    ))
                  ) : (
                    <span>Sin Política Nacional vinculada explícitamente en el texto.</span>
                  )}
                </dd>
              </div>
            </dl>

            {norma.hash_texto && (
              <div>
                <div className="field-label" style={{ marginBottom: "0.3rem" }}>
                  Huella verificable SHA-256
                </div>
                <div className="copy-code-box">
                  <code>{norma.hash_texto.slice(0, 18)}…</code>
                  <CopyButton
                    text={norma.hash_texto}
                    label="Copiar"
                    ariaLabel="Copiar huella SHA-256 completa"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
