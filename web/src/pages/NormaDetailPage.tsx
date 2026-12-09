import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";

interface Props {
  bundle: ApocunaBundle;
}

export const NormaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const fromQuery = searchParams.get("from");
  const backPath = fromQuery ? `/normas?${fromQuery}` : "/normas";

  const norma = (bundle.live_feeds?.normas_oficiales || []).find((n) => n.id === id);

  if (!norma) {
    return (
      <div className="apoc-card">
        <h2 className="card-title">Ficha normativa no encontrada</h2>
        <p className="card-desc">La norma solicitada (`{id}`) no figura en el índice actual.</p>
        <div className="card-actions">
          <Link to={backPath} className="btn-primary">
            <ArrowLeft size={14} /> Volver a Rastrea la Norma
          </Link>
        </div>
      </div>
    );
  }

  const pns = (norma.politica_nacional || []).filter((p) => p.id && p.id !== "ninguna");
  const estado = (norma.estado || "borrador IA").toUpperCase();

  return (
    <div>
      <div style={{ marginBottom: "0.9rem" }}>
        <Link to={backPath} className="btn-secondary">
          <ArrowLeft size={14} /> Volver a Rastrea la Norma (conservando filtros)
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
          <div className="card-meta-row" style={{ marginBottom: "0.5rem" }}>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <span className="badge badge-blue">{(norma.eje || "NORMA").toUpperCase()}</span>
              <span className="badge badge-gold">{estado}</span>
              {norma.subtema && <span className="badge">{norma.subtema}</span>}
            </div>
            <span className="badge">{norma.fecha_publicacion}</span>
          </div>

          <div className="card-inst">{norma.entidad}</div>
          <h1 className="hero-title" style={{ marginTop: "0.25rem" }}>
            {norma.tipo} {norma.numero_raw || norma.numero}
          </h1>
          <p className="hero-subtitle">{norma.sumilla}</p>

          <div className="card-actions" style={{ marginTop: "1rem" }}>
            {norma.url_oficial && (
              <a
                href={norma.url_oficial}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                Consultar publicación oficial en El Peruano <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </article>

      <div className="grid-2">
        <section className="apoc-card card-accent-blue">
          <div>
            <span className="badge badge-blue">DISPOSICIÓN CENTRAL</span>
            <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
              ¿Qué dispone esta norma?
            </h2>
            <p className="card-desc" style={{ marginTop: "0.45rem", lineHeight: 1.65 }}>
              {norma.que_dispone || "Sin síntesis disponible; revisar enlace oficial."}
            </p>
          </div>
        </section>

        <section className="apoc-card card-accent-green">
          <div>
            <span className="badge badge-green">TRAZABILIDAD Y POLÍTICA NACIONAL</span>
            <h2 className="card-title" style={{ marginTop: "0.45rem" }}>
              Alineación CEPLAN y Huella Verificable
            </h2>
            <ul style={{ paddingLeft: "1.2rem", marginTop: "0.45rem" }}>
              {pns.length > 0 ? (
                pns.map((p, idx) => (
                  <li key={idx}>
                    <strong>{p.id}</strong> ({p.tipo_alineacion}): {p.evidencia || "Alineación detectada"}
                  </li>
                ))
              ) : (
                <li>Sin Política Nacional CEPLAN vinculada explícitamente en el texto.</li>
              )}
            </ul>
            {norma.hash_texto && (
              <p style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                SHA-256: {norma.hash_texto}
              </p>
            )}
          </div>
        </section>
      </div>

      {(norma.repercusiones_esperadas || []).length > 0 && (
        <section className="apoc-card card-accent-gold" style={{ marginTop: "1rem" }}>
          <h2 className="card-title">📌 Repercusiones Esperadas y Citas Verificadas</h2>
          <div className="grid-cards" style={{ marginTop: "0.5rem" }}>
            {norma.repercusiones_esperadas!.map((rep, i) => (
              <div key={i} style={{ border: "1px solid var(--surface-border-muted)", padding: "0.7rem" }}>
                {rep.articulo && <span className="badge badge-gold">{rep.articulo}</span>}
                <p className="card-desc" style={{ marginTop: "0.35rem" }}>
                  {rep.efecto}
                </p>
                {rep.cita && (
                  <blockquote
                    style={{
                      margin: "0.45rem 0 0 0",
                      paddingLeft: "0.6rem",
                      borderLeft: "3px solid var(--kene-blue)",
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    «{rep.cita}»
                  </blockquote>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid-2" style={{ marginTop: "1rem" }}>
        <section className="apoc-card">
          <h2 className="card-title">⚖️ Normas Citadas</h2>
          <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
            {(norma.normas_citadas || []).map((c, idx) => (
              <li key={idx} style={{ marginBottom: "0.3rem" }}>
                <strong>
                  {c.tipo} {c.numero}
                  {c.anio ? `-${c.anio}` : ""}
                </strong>{" "}
                — {c.relacion_detectada}
              </li>
            ))}
          </ul>
        </section>

        <section className="apoc-card">
          <h2 className="card-title">🔎 Preguntas de Verificación / Investigación</h2>
          <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
            {(norma.preguntas_a_verificar || []).map((preg, idx) => (
              <li key={idx} style={{ marginBottom: "0.35rem" }}>
                {preg}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
