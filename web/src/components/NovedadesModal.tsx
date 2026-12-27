import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { createTimeline, stagger, svg, utils } from "animejs";
import type {
  NovedadMotivoKene,
  NovedadPaletaAcento,
  NovedadesCatalogo,
} from "../types/apocuna";

interface NovedadesModalProps {
  open: boolean;
  novedades: NovedadesCatalogo;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

function useResolvedThemeMode(): "light" | "dark" {
  const [mode, setMode] = useState<"light" | "dark">(() =>
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-resolved-theme") === "dark"
      ? "dark"
      : "light"
  );

  useEffect(() => {
    const sync = () => {
      setMode(
        document.documentElement.getAttribute("data-resolved-theme") === "dark"
          ? "dark"
          : "light"
      );
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-resolved-theme"],
    });
    return () => obs.disconnect();
  }, []);

  return mode;
}

const ACCENT_HEX: Record<NovedadPaletaAcento, { light: string; dark: string }> = {
  green: { light: "#1B8668", dark: "#4CD4AA" },
  blue: { light: "#1D6494", dark: "#63B8EE" },
  pink: { light: "#C94D77", dark: "#F08CB0" },
  gold: { light: "#B88414", dark: "#F0BB38" },
};

const KeneMotifArt: React.FC<{
  motivo: NovedadMotivoKene;
  accent: NovedadPaletaAcento;
}> = ({ motivo, accent }) => {
  return (
    <svg
      key={motivo}
      viewBox="0 0 240 240"
      className={`novedades-kene-svg novedades-accent--${accent}`}
      role="img"
      aria-hidden="true"
    >
      {/* Marco geométrico sutil de papel */}
      <rect
        x="14"
        y="14"
        width="212"
        height="212"
        fill="none"
        className="novedades-kene-frame"
        strokeWidth="1.25"
      />
      <rect
        x="24"
        y="24"
        width="192"
        height="192"
        fill="none"
        className="novedades-kene-frame-inner"
        strokeWidth="1"
      />

      {motivo === "caminos" && (
        <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
          {/* Caminos escalonados Kano concéntricos */}
          <path
            className="novedades-kene-path"
            d="M42 120 H64 V88 H88 V64 H120 V42"
            strokeWidth="2.4"
          />
          <path
            className="novedades-kene-path"
            d="M198 120 H176 V88 H152 V64 H120"
            strokeWidth="2.4"
          />
          <path
            className="novedades-kene-path"
            d="M42 120 H64 V152 H88 V176 H120 V198"
            strokeWidth="2.4"
          />
          <path
            className="novedades-kene-path"
            d="M198 120 H176 V152 H152 V176 H120"
            strokeWidth="2.4"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M84 120 L120 84 L156 120 L120 156 Z"
            strokeWidth="2"
          />
          <path
            className="novedades-kene-path"
            d="M106 120 L120 106 L134 120 L120 134 Z"
            strokeWidth="2.2"
          />
          {/* Espolones en T shipibo */}
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M64 88 H52 M52 82 V94 M176 88 H188 M188 82 V94 M64 152 H52 M52 146 V158 M176 152 H188 M188 146 V158"
            strokeWidth="1.6"
          />
          <rect
            className="novedades-kene-node"
            x="116"
            y="116"
            width="8"
            height="8"
          />
        </g>
      )}

      {motivo === "estrella" && (
        <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
          {/* Cruz escalonada Vero Yushin y órbitas */}
          <path
            className="novedades-kene-path"
            d="M104 44 H136 V76 H168 V104 H196 V136 H168 V168 H136 V196 H104 V168 H72 V136 H44 V104 H72 V76 H104 Z"
            strokeWidth="2.2"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M120 62 L178 120 L120 178 L62 120 Z"
            strokeWidth="1.8"
          />
          <path
            className="novedades-kene-path"
            d="M120 84 L156 120 L120 156 L84 120 Z"
            strokeWidth="2.2"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M120 36 V54 M120 186 V204 M36 120 H54 M186 120 H204"
            strokeWidth="1.8"
          />
          <rect
            className="novedades-kene-node"
            x="115"
            y="115"
            width="10"
            height="10"
            transform="rotate(45 120 120)"
          />
        </g>
      )}

      {motivo === "tejido" && (
        <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
          {/* Trama de tejido geométrico con marcador central */}
          <path
            className="novedades-kene-path"
            d="M44 64 H196 M44 176 H196"
            strokeWidth="1.8"
          />
          <path
            className="novedades-kene-path"
            d="M52 84 H92 L120 112 L148 84 H188"
            strokeWidth="2.3"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M52 156 H92 L120 128 L148 156 H188"
            strokeWidth="2.3"
          />
          <path
            className="novedades-kene-path"
            d="M84 48 V88 L120 124 L156 88 V48"
            strokeWidth="1.9"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M84 192 V152 L120 116 L156 152 V192"
            strokeWidth="1.9"
          />
          <path
            className="novedades-kene-path"
            d="M104 94 H136 V152 L120 138 L104 152 Z"
            strokeWidth="2.2"
          />
          <rect
            className="novedades-kene-node"
            x="116"
            y="108"
            width="8"
            height="8"
          />
        </g>
      )}

      {motivo === "rio" && (
        <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
          {/* Meandros angulares del río Ucayali convergiendo */}
          <path
            className="novedades-kene-path"
            d="M36 74 H74 V54 H116 V74 H158 V54 H204"
            strokeWidth="2.3"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M36 120 H66 V98 H108 V142 H150 V120 H204"
            strokeWidth="2.4"
          />
          <path
            className="novedades-kene-path"
            d="M36 166 H74 V186 H116 V166 H158 V186 H204"
            strokeWidth="2.3"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M92 74 V86 M142 166 V154 M120 98 V142"
            strokeWidth="1.6"
          />
          <rect
            className="novedades-kene-node"
            x="115"
            y="115"
            width="10"
            height="10"
            transform="rotate(45 120 120)"
          />
        </g>
      )}

      {motivo === "semilla" && (
        <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
          {/* Semilla central que despliega ramas simétricas */}
          <path
            className="novedades-kene-path"
            d="M120 194 V46"
            strokeWidth="2.2"
          />
          <path
            className="novedades-kene-path"
            d="M120 144 L86 110 V76 H66 M120 144 L154 110 V76 H174"
            strokeWidth="2.2"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M120 170 L68 170 V142 H52 M120 170 L172 170 V142 H188"
            strokeWidth="1.9"
          />
          <path
            className="novedades-kene-path"
            d="M120 94 L142 72 L120 50 L98 72 Z"
            strokeWidth="2.2"
          />
          <path
            className="novedades-kene-path novedades-kene-secondary"
            d="M66 68 V84 M174 68 V84 M44 142 H60 M180 142 H196"
            strokeWidth="1.8"
          />
          <rect
            className="novedades-kene-node"
            x="116"
            y="68"
            width="8"
            height="8"
            transform="rotate(45 120 72)"
          />
        </g>
      )}
    </svg>
  );
};

export const NovedadesModal: React.FC<NovedadesModalProps> = ({
  open,
  novedades,
  onClose,
  returnFocusRef,
}) => {
  const navigate = useNavigate();
  const resolvedTheme = useResolvedThemeMode();
  const slides = novedades.slides || [];
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const timelineRef = useRef<ReturnType<typeof createTimeline> | null>(null);

  const safeIndex = slides.length > 0 ? Math.min(index, slides.length - 1) : 0;
  const activeSlide = slides[safeIndex];

  const goTo = useCallback(
    (nextIdx: number) => {
      if (slides.length === 0) return;
      const wrapped = (nextIdx + slides.length) % slides.length;
      setDirection(nextIdx >= safeIndex ? 1 : -1);
      setIndex(wrapped);
    },
    [slides.length, safeIndex]
  );

  // Reiniciar al primer slide y bloquear scroll del fondo mientras esté abierto
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setDirection(1);

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevBodyPadding;
      returnFocusRef?.current?.focus();
    };
  }, [open, returnFocusRef]);

  // Navegación por teclado (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(safeIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(safeIndex - 1);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, goTo, safeIndex]);

  // Coreografía Anime.js v5: trazo SVG kené + transición de lámina
  useEffect(() => {
    if (!open || !stageRef.current || !activeSlide) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (timelineRef.current) {
      timelineRef.current.cancel();
      timelineRef.current = null;
    }

    const root = stageRef.current;
    const paths = Array.from(root.querySelectorAll<SVGGeometryElement>(".novedades-kene-path"));
    const nodes = Array.from(root.querySelectorAll<SVGElement>(".novedades-kene-node"));
    const copyEl = root.querySelector<HTMLElement>(".novedades-copy-inner");

    if (prefersReduced) {
      utils.remove([...paths, ...nodes, ...(copyEl ? [copyEl] : [])]);
      return;
    }

    const drawables = paths.length > 0 ? svg.createDrawable(paths) : [];

    const tl = createTimeline({
      defaults: { ease: "outQuart" },
    });

    if (copyEl) {
      tl.add(
        copyEl,
        {
          translateX: [direction * 18, 0],
          opacity: [0, 1],
          duration: 320,
          ease: "outExpo",
        },
        0
      );
    }

    if (drawables.length > 0) {
      tl.add(
        drawables,
        {
          draw: ["0 0", "0 1"],
          duration: 680,
          delay: stagger(50, { from: "first", ease: "outQuad" }),
        },
        40
      );
    }

    if (nodes.length > 0) {
      tl.add(
        nodes,
        {
          opacity: [0, 1],
          scale: [0.6, 1],
          duration: 280,
          ease: "outBack",
        },
        360
      );
    }

    timelineRef.current = tl;
    return () => {
      tl.cancel();
    };
  }, [open, safeIndex, direction, activeSlide]);

  if (!open || !activeSlide) return null;

  const accentHex = ACCENT_HEX[activeSlide.paleta_acento] || ACCENT_HEX.green;
  const activeShot =
    resolvedTheme === "dark"
      ? activeSlide.imagen_dark || activeSlide.imagen_light
      : activeSlide.imagen_light || activeSlide.imagen_dark;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) >= 45) {
      goTo(delta < 0 ? safeIndex + 1 : safeIndex - 1);
    }
  };

  const handleCta = () => {
    onClose();
    navigate(activeSlide.cta_ruta);
  };

  return (
    <div
      className="novedades-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`novedades-modal novedades-accent--${activeSlide.paleta_acento}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="novedades-modal-title"
        style={
          {
            "--novedad-accent-light": accentHex.light,
            "--novedad-accent-dark": accentHex.dark,
          } as React.CSSProperties
        }
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Símbolos geométricos kené de fondo con movimiento lento */}
        <svg
          className="novedades-bg-symbols"
          viewBox="0 0 1040 560"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            {/* Cruz escalonada superior derecha */}
            <path d="M870 42 H902 V74 H934 V106 H902 V138 H870 V106 H838 V74 H870 Z" />
            <path d="M886 64 L912 90 L886 116 L860 90 Z" />
            {/* Rombo kené inferior izquierdo */}
            <path d="M95 390 L165 460 L95 530 L25 460 Z" />
            <path d="M95 418 L137 460 L95 502 L53 460 Z" />
            {/* Meandro angular superior izquierdo */}
            <path d="M-10 85 H65 V55 H130 V85 H195 V55 H240" />
            {/* Meandro angular inferior derecho */}
            <path d="M740 495 H810 V460 H890 V495 H965 V460 H1060" />
            {/* Pequeñas semillas (shinan) */}
            <rect x="470" y="54" width="12" height="12" transform="rotate(45 476 60)" />
            <rect x="615" y="458" width="14" height="14" transform="rotate(45 622 465)" />
            <rect x="330" y="425" width="9" height="9" transform="rotate(45 334.5 429.5)" />
          </g>
        </svg>

        {/* Franja kené acento superior */}
        <div className="novedades-modal-ribbon" aria-hidden="true">
          <span className="novedades-ribbon-seg novedades-ribbon-seg--green" />
          <span className="novedades-ribbon-seg novedades-ribbon-seg--green2" />
          <span className="novedades-ribbon-seg novedades-ribbon-seg--blue" />
          <span className="novedades-ribbon-seg novedades-ribbon-seg--pink" />
          <span className="novedades-ribbon-seg novedades-ribbon-seg--gold" />
        </div>

        <div className="novedades-modal-topbar">
          <span className="novedades-edition-label">
            Qué hay de nuevo · {novedades.titulo_edicion || novedades.version_id}
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            className="auth-close-btn"
            aria-label="Cerrar novedades"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div ref={stageRef} className="novedades-stage">
          <div className={`novedades-art-pane ${activeShot ? "has-shot" : ""}`}>
            {activeShot ? (
              <div className="novedades-shot-frame">
                <img
                  key={`${activeSlide.id}-${resolvedTheme}`}
                  src={activeShot}
                  alt={activeSlide.imagen_alt || activeSlide.titulo}
                  className="novedades-shot-img"
                  decoding="async"
                />
              </div>
            ) : (
              <KeneMotifArt
                motivo={activeSlide.motivo_kene}
                accent={activeSlide.paleta_acento}
              />
            )}
          </div>

          <div className="novedades-copy-pane">
            <div key={activeSlide.id} className="novedades-copy-inner">
              <div className="novedades-meta-row">
                <span className="novedades-slide-tag">{activeSlide.etiqueta}</span>
                <time className="novedades-slide-date">{activeSlide.fecha}</time>
              </div>

              <h2 id="novedades-modal-title" className="novedades-slide-title">
                {activeSlide.titulo}
              </h2>

              <p className="novedades-slide-desc">{activeSlide.descripcion}</p>

              <div className="novedades-cta-wrap">
                <button
                  type="button"
                  className="btn-primary novedades-cta-btn"
                  onClick={handleCta}
                >
                  <span>{activeSlide.cta_label}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {activeShot && (
            <span className="novedades-kene-corner" aria-hidden="true">
              <KeneMotifArt
                motivo={activeSlide.motivo_kene}
                accent={activeSlide.paleta_acento}
              />
            </span>
          )}
        </div>

        <div className="novedades-controls">
          <div className="novedades-nav-group">
            <button
              type="button"
              className="novedades-arrow-btn"
              aria-label="Novedad anterior"
              onClick={() => goTo(safeIndex - 1)}
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="novedades-arrow-btn"
              aria-label="Siguiente novedad"
              onClick={() => goTo(safeIndex + 1)}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="novedades-dots" role="tablist" aria-label="Seleccionar novedad">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Lámina ${idx + 1}: ${s.titulo}`}
                className={`novedades-dot ${idx === safeIndex ? "active" : ""}`}
                onClick={() => goTo(idx)}
              />
            ))}
          </div>

          <span className="novedades-counter" aria-live="polite">
            {safeIndex + 1} / {slides.length}
          </span>
        </div>
      </div>
    </div>
  );
};
