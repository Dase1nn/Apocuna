import React, { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useBookmarks } from "../context/BookmarksContext";
import type { BookmarkInput } from "../types/bookmark";

interface BookmarkButtonProps {
  item: BookmarkInput;
  /** Compact icon-only mode for dense table rows and cards */
  compact?: boolean;
  label?: string;
  savedLabel?: string;
  className?: string;
}

export const BookmarkButton: React.FC<BookmarkButtonProps> = ({
  item,
  compact = false,
  label = "Guardar",
  savedLabel = "Guardado",
  className = "",
}) => {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const [busy, setBusy] = useState(false);

  const saved = isBookmarked(item.itemType, item.itemId);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      await toggleBookmark(item);
    } catch (err) {
      console.warn("[Apocuna] No se pudo actualizar guardado:", err);
    } finally {
      setBusy(false);
    }
  };

  const titleText = saved
    ? `Quitar de Guardados: ${item.title}`
    : `Guardar para ver más tarde: ${item.title}`;

  return (
    <button
      type="button"
      className={`bookmark-btn ${saved ? "is-saved" : ""} ${compact ? "is-compact" : ""} ${className}`}
      aria-pressed={saved}
      aria-label={titleText}
      title={titleText}
      disabled={busy}
      onClick={handleClick}
    >
      {saved ? (
        <BookmarkCheck size={15} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Bookmark size={15} strokeWidth={1.8} aria-hidden="true" />
      )}
      {!compact && <span>{saved ? savedLabel : label}</span>}
    </button>
  );
};
