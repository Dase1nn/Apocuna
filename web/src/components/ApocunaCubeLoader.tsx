import React from "react";
import "./apocuna-loader.css";

interface ApocunaCubeLoaderProps {
  message?: string;
  compact?: boolean;
  fullScreen?: boolean;
  exiting?: boolean;
}

interface ApocunaBlockSpec {
  id: string;
  slotClass: string;
  fillMain: string;
  fillShade: string;
  visionFill: string;
}

// Disposición exacta del logo de Apocuna:
// arriba-izquierda Azul Ucayali, arriba-derecha Rosa Kené,
// abajo-derecha y abajo-izquierda Verde Amazónico (×2).
const APOCUNA_BLOCKS: readonly ApocunaBlockSpec[] = [
  {
    id: "azul",
    slotClass: "apoc-tetromino--1",
    fillMain: "#2775AA",
    fillShade: "#1C5985",
    visionFill: "#FAF7E9",
  },
  {
    id: "rosa",
    slotClass: "apoc-tetromino--2",
    fillMain: "#DF6A90",
    fillShade: "#B64D70",
    visionFill: "#FAF7E9",
  },
  {
    id: "verde-1",
    slotClass: "apoc-tetromino--3",
    fillMain: "#1B8668",
    fillShade: "#12614B",
    visionFill: "#F0BB38",
  },
  {
    id: "verde-2",
    slotClass: "apoc-tetromino--4",
    fillMain: "#1B8668",
    fillShade: "#12614B",
    visionFill: "#F0BB38",
  },
] as const;

const ApocunaTileSvg: React.FC<{
  fillMain: string;
  fillShade: string;
  visionFill: string;
}> = ({ fillMain, fillShade, visionFill }) => (
  <svg
    viewBox="0 0 612 684"
    width="96"
    height="112"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="apoc-tetromino-svg"
    aria-hidden="true"
  >
    {/* Contorno exterior grueso estilo Kené / Ndebele (#171B18) */}
    <path
      d="M306 4L6 172V512L306 680L606 512V172L306 4Z"
      fill="#171B18"
    />

    {/* Cara izquierda — color de cuadrante del logo */}
    <polygon
      points="36,190 291,333 291,636 36,493"
      fill={fillMain}
      stroke="#171B18"
      strokeWidth="12"
      strokeLinejoin="miter"
    />
    {/* Marco interno sutil crema en cara izquierda */}
    <polygon
      points="76,256 250,354 250,570 76,472"
      fill="none"
      stroke="#FAF7E9"
      strokeWidth="14"
      strokeLinejoin="miter"
    />

    {/* Cara derecha — tono profundo del cuadrante */}
    <polygon
      points="576,190 321,333 321,636 576,493"
      fill={fillShade}
      stroke="#171B18"
      strokeWidth="12"
      strokeLinejoin="miter"
    />
    {/* Acento interior en cara derecha */}
    <polygon
      points="536,256 362,354 362,570 536,472"
      fill="none"
      stroke={visionFill}
      strokeWidth="14"
      strokeLinejoin="miter"
      opacity="0.92"
    />

    {/* Cara superior — marco papel crema #FAF7E9 + campo de color + punto de visión (Shinan) */}
    <polygon
      points="306,36 560,178 306,320 52,178"
      fill="#FAF7E9"
      stroke="#171B18"
      strokeWidth="14"
      strokeLinejoin="miter"
    />
    <polygon
      points="306,76 492,178 306,280 120,178"
      fill={fillMain}
      stroke="#171B18"
      strokeWidth="14"
      strokeLinejoin="miter"
    />
    <polygon
      points="306,136 382,178 306,220 230,178"
      fill={visionFill}
      stroke="#171B18"
      strokeWidth="14"
      strokeLinejoin="miter"
    />
  </svg>
);

export const ApocunaCubeLoader: React.FC<ApocunaCubeLoaderProps> = ({
  message = "Cargando evidencia, normativa y datos públicos…",
  compact = false,
  fullScreen = false,
  exiting = false,
}) => {
  const loaderStage = (
    <div
      className={`apoc-loader-stage ${compact ? "apoc-loader-stage--compact" : ""}`}
      aria-hidden="true"
    >
      <div className="apoc-tetrominos">
        {APOCUNA_BLOCKS.map((block) => (
          <div
            key={block.id}
            className={`apoc-tetromino ${block.slotClass}`}
          >
            <ApocunaTileSvg
              fillMain={block.fillMain}
              fillShade={block.fillShade}
              visionFill={block.visionFill}
            />
          </div>
        ))}
      </div>
    </div>
  );

  if (!fullScreen) {
    return (
      <div className="apoc-loader-inline" role="status" aria-live="polite">
        {loaderStage}
        <p className="apoc-splash-status">{message}</p>
      </div>
    );
  }

  return (
    <div
      className={`apoc-splash ${exiting ? "apoc-splash--exiting" : ""}`}
      role="status"
      aria-live="polite"
    >
      {loaderStage}
      <div className="apoc-splash-brand">
        <div className="apoc-splash-title">Apocuna Hub</div>
        <div className="kene-strip apoc-splash-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <p className="apoc-splash-status">{message}</p>
      </div>
    </div>
  );
};
