import React from "react";
import { RotateCcw, SearchX } from "lucide-react";

interface EmptyFilterStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onReset?: () => void;
}

export const EmptyFilterState: React.FC<EmptyFilterStateProps> = ({
  title = "No encontramos coincidencias con estos filtros",
  description = "Prueba retirar una categoría o escribir un término más amplio para explorar el catálogo completo.",
  actionLabel = "Restablecer filtros",
  onReset,
}) => (
  <div className="empty-state" role="status" aria-live="polite">
    <div className="empty-state-icon" aria-hidden="true">
      <SearchX size={24} strokeWidth={1.75} />
    </div>
    <h3 className="empty-state-title">{title}</h3>
    <p className="empty-state-desc">{description}</p>
    {onReset && (
      <button type="button" className="btn-secondary" onClick={onReset}>
        <RotateCcw size={15} aria-hidden="true" />
        {actionLabel}
      </button>
    )}
  </div>
);
