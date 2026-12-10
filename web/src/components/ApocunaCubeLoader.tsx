import React from "react";
import "./apocuna-loader.css";

interface ApocunaCubeLoaderProps {
  message?: string;
  compact?: boolean;
  fullScreen?: boolean;
  exiting?: boolean;
}

const LAYERS = [1, 2, 3] as const;

export const ApocunaCubeLoader: React.FC<ApocunaCubeLoaderProps> = ({
  message = "Cargando evidencia, normativa y datos públicos…",
  compact = false,
  fullScreen = false,
  exiting = false,
}) => {
  const cubeStage = (
    <div
      className={`apoc-loader-stage ${compact ? "apoc-loader-stage--compact" : ""}`}
      aria-hidden="true"
    >
      <div className="apoc-cube-container">
        {LAYERS.map((h) => (
          <div key={h}>
            {LAYERS.map((w) =>
              LAYERS.map((l) => (
                <div
                  key={`${h}-${w}-${l}`}
                  className={`apoc-cube apoc-cube-h${h}w${w}l${l}`}
                >
                  <div className="apoc-cube-face apoc-cube-top" />
                  <div className="apoc-cube-face apoc-cube-left" />
                  <div className="apoc-cube-face apoc-cube-right" />
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );

  if (!fullScreen) {
    return (
      <div className="apoc-loader-inline" role="status" aria-live="polite">
        {cubeStage}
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
      {cubeStage}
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
