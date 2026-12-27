import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  ExternalLink,
  FileText,
  KeyRound,
  Layers,
  ListChecks,
  X,
} from "lucide-react";
import type { ObservatorioToolModalItem } from "../types/observatorio";
import { BookmarkButton } from "./BookmarkButton";

interface PreviewPictureProps {
  previewBase?: string;
  alt: string;
  eager?: boolean;
  sizes?: string;
  className?: string;
}

export const ObservatorioPreviewPicture: React.FC<PreviewPictureProps> = ({
  previewBase,
  alt,
  eager = false,
  sizes = "(max-width: 640px) 92vw, (max-width: 1200px) 46vw, 540px",
  className = "preview-img",
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [previewBase]);

  if (!previewBase || failed) return null;

  const cleanBase = previewBase.replace(/\.(png|webp|jpg|jpeg)$/i, "");

  return (
    <div className="preview-frame">
      <picture>
        <source
          type="image/webp"
          srcSet={`${cleanBase}_480.webp 480w, ${cleanBase}_960.webp 960w`}
          sizes={sizes}
        />
        <img
          src={`${cleanBase}.png`}
          alt={alt}
          width={960}
          height={540}
          decoding="async"
          loading={eager ? "eager" : "lazy"}
          className={className}
          onError={() => setFailed(true)}
        />
      </picture>
    </div>
  );
};

interface ObservatorioToolModalProps {
  item: ObservatorioToolModalItem | null;
  observatorioSlug: string;
  onClose: () => void;
}

export const ObservatorioToolModal: React.FC<ObservatorioToolModalProps> = ({
  item,
  observatorioSlug,
  onClose,
}) => {
  useEffect(() => {
    if (!item) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevBodyPadding;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const guia = item.guia_leyenda;
  const bookmarkType = item.kind === "herramienta" ? "fuente" : "fen";
  const kindLabel =
    item.kind === "comunidad"
      ? "Proyecto Comunidad Perú"
      : item.kind === "visor"
        ? "Visor Principal"
        : "Caja de Herramientas";

  return (
    <div
      className="obs-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="obs-modal panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="obs-modal-title"
      >
        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="obs-modal-header">
          <div className="obs-modal-heading">
            <div className="badge-group">
              <span
                className={`badge ${
                  item.kind === "comunidad" ? "badge-gold" : "badge-blue"
                }`}
              >
                {kindLabel}
              </span>
              <span className="badge">{item.entidad}</span>
              {item.ambitoLabel && <span className="badge badge-green">{item.ambitoLabel}</span>}
              {item.estadoOCategoria && <span className="badge">{item.estadoOCategoria}</span>}
            </div>
            <h2 id="obs-modal-title" className="obs-modal-title">
              {item.titulo}
            </h2>
          </div>

          <button
            type="button"
            className="btn-quiet auth-close-btn"
            onClick={onClose}
            aria-label="Cerrar ficha y leyenda"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="obs-modal-scroll">
          {item.previewBase && (
            <div className="obs-modal-preview">
              <ObservatorioPreviewPicture
                previewBase={item.previewBase}
                alt={`Captura real de ${item.titulo}`}
                eager
                sizes="(max-width: 760px) 92vw, 760px"
              />
            </div>
          )}

          <section className="obs-modal-section">
            <h3 className="obs-modal-sec-title">
              <BookOpen size={16} aria-hidden="true" />
              <span>¿Qué es y qué permite analizar?</span>
            </h3>
            <p className="obs-modal-prose">{guia?.que_es || item.descripcion}</p>
            {item.metricas && item.metricas.length > 0 && (
              <div className="badge-group" style={{ marginTop: "0.5rem" }}>
                {item.metricas.map((m) => (
                  <span key={m} className="badge">
                    {m}
                  </span>
                ))}
              </div>
            )}
          </section>

          {guia?.leyenda_secciones && guia.leyenda_secciones.length > 0 && (
            <section className="obs-modal-section">
              <h3 className="obs-modal-sec-title">
                <Layers size={16} aria-hidden="true" />
                <span>Leyenda de componentes y datos que contiene</span>
              </h3>
              <dl className="obs-legend-list">
                {guia.leyenda_secciones.map((sec, idx) => (
                  <div key={`${sec.elemento}-${idx}`} className="obs-legend-row">
                    <dt className="obs-legend-term">{sec.elemento}</dt>
                    <dd className="obs-legend-desc">{sec.descripcion}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {guia?.como_usar && guia.como_usar.length > 0 && (
            <section className="obs-modal-section">
              <h3 className="obs-modal-sec-title">
                <ListChecks size={16} aria-hidden="true" />
                <span>Cómo usarlo paso a paso</span>
              </h3>
              <ol className="obs-steps-list">
                {guia.como_usar.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </section>
          )}

          {(guia?.cobertura_frecuencia || guia?.llaves_cruce || item.frecuencia) && (
            <section className="obs-modal-meta-grid" aria-label="Metadatos técnicos">
              {(guia?.cobertura_frecuencia || item.frecuencia) && (
                <div className="obs-modal-meta-card">
                  <div className="obs-modal-meta-label">
                    <CalendarClock size={14} aria-hidden="true" />
                    <span>Cobertura y frecuencia</span>
                  </div>
                  <p className="obs-modal-meta-val">
                    {guia?.cobertura_frecuencia || item.frecuencia}
                  </p>
                </div>
              )}
              {guia?.llaves_cruce && (
                <div className="obs-modal-meta-card">
                  <div className="obs-modal-meta-label">
                    <KeyRound size={14} aria-hidden="true" />
                    <span>Llaves de cruce recomendadas</span>
                  </div>
                  <p className="obs-modal-meta-val obs-modal-meta-mono">{guia.llaves_cruce}</p>
                </div>
              )}
            </section>
          )}

          {guia?.precauciones && guia.precauciones.length > 0 && (
            <section className="obs-modal-caution">
              <h3 className="obs-modal-sec-title">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>Precauciones metodológicas</span>
              </h3>
              <ul className="obs-caution-list">
                {guia.precauciones.map((prec, idx) => (
                  <li key={idx}>{prec}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="obs-modal-footer">
          <div className="action-row">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              {item.btnLabel || "Abrir plataforma oficial"}
              <ExternalLink size={14} aria-hidden="true" />
            </a>

            {item.fichaRefId && (
              <Link
                to={`/ficha/${item.fichaRefId}?origen=${observatorioSlug}`}
                className="btn-secondary"
                onClick={onClose}
              >
                <FileText size={14} aria-hidden="true" />
                Ver ficha metodológica
              </Link>
            )}

            <BookmarkButton
              item={{
                itemId: `obs_${observatorioSlug}_${item.id}`,
                itemType: bookmarkType,
                title: item.titulo,
                url: item.url,
              }}
            />

            {(item.enlaces_secundarios || []).map((sec) => (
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

          <button type="button" className="btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
