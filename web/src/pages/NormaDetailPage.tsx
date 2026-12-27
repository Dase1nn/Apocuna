import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2, ExternalLink, Flag, Info } from "lucide-react";
import type { ApocunaBundle, NormaOficial } from "../types/apocuna";
import { loadAllNormasArchive } from "../lib/dataService";
import { formatEntityName, formatHumanDate } from "../lib/formatters";
import { CopyButton } from "../components/CopyButton";
import { BookmarkButton } from "../components/BookmarkButton";

interface Props {
  bundle: ApocunaBundle;
}

function getEditorialStatus(estado?: string): {
  label: string;
  badgeClass: string;
  kind: "revisado" | "ia" | "radar";
} {
  const norm = (estado || "").trim().toLowerCase();
  if (norm === "revisado por persona" || norm === "revisado") {
    return { label: "Revisado", badgeClass: "badge-green", kind: "revisado" };
  }
  if (norm === "borrador ia") {
    return { label: "Borrador IA", badgeClass: "badge-gold", kind: "ia" };
  }
  return { label: "Radar sin IA", badgeClass: "badge-blue", kind: "radar" };
}

function getEjeMeta(eje?: string): { label: string; badgeClass: string } {
  const norm = (eje || "").trim().toLowerCase();
  if (norm === "policy") return { label: "Policy", badgeClass: "badge-green" };
  if (norm === "polity") return { label: "Polity", badgeClass: "badge-blue" };
  if (norm === "mixto") return { label: "Mixto", badgeClass: "badge-gold" };
  return { label: "Otro", badgeClass: "badge-neutral" };
}

function parseEvidencia(
  evidencia: unknown
): { articulo?: string; cita?: string; text?: string } | null {
  if (!evidencia) return null;
  if (typeof evidencia === "string") {
    const trimmed = evidencia.trim();
    return trimmed ? { text: trimmed } : null;
  }
  if (typeof evidencia === "object") {
    const rec = evidencia as Record<string, unknown>;
    const articulo =
      typeof rec.articulo === "string" ? rec.articulo.trim() : "";
    const cita = typeof rec.cita === "string" ? rec.cita.trim() : "";
    if (articulo || cita) {
      return { articulo: articulo || undefined, cita: cita || undefined };
    }
  }
  return null;
}

function buildReportErrorUrl(
  normaId: string,
  normLabel: string,
  fechaPublicacion?: string,
  urlOficial?: string
): string {
  const title = `Error en ficha de norma: ${normLabel || normaId} (${normaId})`;
  const body = [
    `Ficha ID: \`${normaId}\``,
    `Fecha de publicación: ${fechaPublicacion || "N/D"}`,
    `Fuente oficial: ${urlOficial || "N/D"}`,
    "",
    "Describe brevemente el error detectado:",
  ].join("\n");
  const params = new URLSearchParams({ title, body });
  return `https://github.com/Dase1nn/Apocuna/issues/new?${params.toString()}`;
}

export const NormaDetailPage: React.FC<Props> = ({ bundle }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const fromQuery = searchParams.get("from");
  const backPath = fromQuery ? `/normas?${fromQuery}` : "/normas";

  const liveList = bundle.live_feeds?.normas_oficiales || [];
  const initialNorma = liveList.find((n) => n.id === id);
  const [archivedNorma, setArchivedNorma] = useState<NormaOficial | undefined>(undefined);
  const [loadingArchive, setLoadingArchive] = useState(!initialNorma);

  useEffect(() => {
    if (initialNorma) {
      setLoadingArchive(false);
      return;
    }
    let active = true;
    setLoadingArchive(true);
    void loadAllNormasArchive(liveList).then((all) => {
      if (!active) return;
      setArchivedNorma(all.find((n) => n.id === id));
      setLoadingArchive(false);
    });
    return () => {
      active = false;
    };
  }, [id, initialNorma, liveList]);

  const norma = initialNorma || archivedNorma;

  const politicasMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of bundle.catalog?.politicas_nacionales || []) {
      map[p.id] = p.nombre;
    }
    return map;
  }, [bundle.catalog]);

  if (!norma && loadingArchive) {
    return (
      <div className="panel panel-body" style={{ maxWidth: "640px" }}>
        <p className="page-lead" style={{ margin: 0 }}>
          Buscando ficha en el archivo histórico de El Peruano…
        </p>
      </div>
    );
  }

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
  const ejeMeta = getEjeMeta(norma.eje);
  const statusMeta = getEditorialStatus(norma.estado);
  const isLowPriority = norma.prioridad === "baja prioridad";
  const normLabel = `${norma.tipo || ""} ${norma.numero_raw || norma.numero || ""}`.trim();
  const reportErrorUrl = buildReportErrorUrl(
    norma.id,
    normLabel,
    norma.fecha_publicacion || norma.fecha,
    norma.url_oficial
  );
  const iaDateLabel = formatHumanDate(norma.fecha_ia || norma.fecha_publicacion || norma.fecha);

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
          <span className={`badge ${ejeMeta.badgeClass}`}>{ejeMeta.label}</span>
          <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
          {isLowPriority && <span className="badge badge-neutral">Baja prioridad</span>}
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
          {statusMeta.kind === "ia" && (
            <div
              className="panel panel-body accent-gold"
              role="note"
              aria-label="Aviso de síntesis asistida por inteligencia artificial"
              style={{ marginBottom: "1.25rem", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "0.15rem" }} aria-hidden="true" />
              <p className="card-desc" style={{ margin: 0 }}>
                <strong>
                  Generado con IA
                  {norma.modelo || iaDateLabel
                    ? ` (${[norma.modelo, iaDateLabel].filter(Boolean).join(" · ")})`
                    : ""}
                  .
                </strong>{" "}
                Puede contener errores u omisiones. No constituye texto oficial ni asesoría legal;
                verifica siempre en la publicación original de El Peruano.
              </p>
            </div>
          )}

          {statusMeta.kind === "radar" && (
            <div
              className="panel panel-body accent-blue"
              role="note"
              aria-label="Ficha en modo radar determinístico"
              style={{ marginBottom: "1.25rem", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}
            >
              <Info size={18} style={{ flexShrink: 0, marginTop: "0.15rem" }} aria-hidden="true" />
              <p className="card-desc" style={{ margin: 0 }}>
                <strong>Modo Radar sin IA.</strong> Esta ficha fue indexada y clasificada de forma
                determinística desde el cuadernillo oficial, sin síntesis generada por IA.
              </p>
            </div>
          )}

          {statusMeta.kind === "revisado" && (
            <div
              className="panel panel-body accent-green"
              role="note"
              aria-label="Ficha revisada por persona"
              style={{ marginBottom: "1.25rem", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}
            >
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "0.15rem" }} aria-hidden="true" />
              <p className="card-desc" style={{ margin: 0 }}>
                <strong>Versión revisada por persona.</strong> Esta ficha cuenta con verificación
                editorial humana contrastada contra el boletín oficial.
              </p>
            </div>
          )}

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

            <BookmarkButton
              item={{
                itemId: norma.id,
                itemType: "norma",
                title: normLabel,
                url: `/norma/${norma.id}`,
              }}
              className="bookmark-btn--full"
            />

            <a
              href={reportErrorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              style={{ width: "100%" }}
            >
              <Flag size={14} aria-hidden="true" />
              Reportar error en esta ficha
              <ExternalLink size={13} aria-hidden="true" />
            </a>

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
                <dt>Estado editorial</dt>
                <dd>{statusMeta.label}</dd>
              </div>
              <div className="meta-dl-row">
                <dt>Alineación CEPLAN</dt>
                <dd>
                  {pns.length > 0 ? (
                    pns.map((p, idx) => {
                      const evid = parseEvidencia(p.evidencia);
                      return (
                        <div key={idx} style={{ marginTop: idx > 0 ? "0.45rem" : 0 }}>
                          <strong>{politicasMap[p.id] || p.id}</strong>
                          {p.tipo_alineacion ? ` (${p.tipo_alineacion})` : ""}
                          {evid?.text && <span>: {evid.text}</span>}
                          {(evid?.articulo || evid?.cita) && (
                            <div className="card-footnote" style={{ marginTop: "0.2rem" }}>
                              {evid.articulo && <em>{evid.articulo}: </em>}
                              {evid.cita && <span>«{evid.cita}»</span>}
                            </div>
                          )}
                        </div>
                      );
                    })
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
