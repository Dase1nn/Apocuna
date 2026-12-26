import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  FolderOpen,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";
import {
  BOOKMARK_TYPE_LABELS,
  SUGGESTED_FOLDERS,
  resolveBookmarkRoute,
  type BookmarkItemType,
  type BookmarkRecord,
} from "../types/bookmark";
import { normalizeText } from "../lib/searchEngine";
import { EmptyFilterState } from "../components/EmptyFilterState";

export const GuardadosPage: React.FC = () => {
  const { user, openLoginModal } = useAuth();
  const { bookmarks, loading, error, updateBookmarkMeta, removeBookmark } = useBookmarks();

  const [typeFilter, setTypeFilter] = useState<BookmarkItemType | "todos">("todos");
  const [folderFilter, setFolderFilter] = useState<string>("todas");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftFolder, setDraftFolder] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const availableTypes = useMemo(() => {
    const counts = new Map<BookmarkItemType, number>();
    for (const b of bookmarks) {
      counts.set(b.itemType, (counts.get(b.itemType) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [bookmarks]);

  const availableFolders = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookmarks) {
      if (b.folder) set.add(b.folder);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    const qNorm = normalizeText(query);
    return bookmarks.filter((b) => {
      if (typeFilter !== "todos" && b.itemType !== typeFilter) return false;
      if (folderFilter !== "todas") {
        if (folderFilter === "__sin_carpeta__" && b.folder) return false;
        if (folderFilter !== "__sin_carpeta__" && b.folder !== folderFilter) return false;
      }
      if (qNorm) {
        const blob = normalizeText(`${b.title} ${b.folder || ""} ${b.notes || ""} ${BOOKMARK_TYPE_LABELS[b.itemType] || ""}`);
        if (!blob.includes(qNorm)) return false;
      }
      return true;
    });
  }, [bookmarks, typeFilter, folderFilter, query]);

  const startEdit = (item: BookmarkRecord) => {
    setEditingId(item.id);
    setDraftFolder(item.folder || "");
    setDraftNotes(item.notes || "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftFolder("");
    setDraftNotes("");
  };

  const saveEdit = async (bookmarkId: string) => {
    setSavingId(bookmarkId);
    try {
      await updateBookmarkMeta(bookmarkId, {
        folder: draftFolder,
        notes: draftNotes,
      });
      cancelEdit();
    } finally {
      setSavingId(null);
    }
  };

  if (!user) {
    return (
      <div>
        <header className="page-header">
          <h1 className="page-title">Guardados</h1>
          <p className="page-lead">
            Reúne normas, fichas, sistemas LOPE y ensayos para revisarlos más tarde.
          </p>
        </header>

        <section className="panel panel-framed" style={{ maxWidth: "680px" }}>
          <div className="panel-body">
            <div className="badge-group" style={{ marginBottom: "0.65rem" }}>
              <span className="badge badge-blue">Sincronización gratuita</span>
            </div>
            <h2 className="card-title" style={{ marginBottom: "0.45rem" }}>
              Inicia sesión para guardar tus elementos
            </h2>
            <p className="card-desc" style={{ marginBottom: "1rem" }}>
              Con una cuenta gratuita de Google tus guardados, carpetas y notas se sincronizan
              entre dispositivos. También puedes probarlo al instante en modo Demostración.
            </p>
            <div className="action-row">
              <button type="button" className="btn-primary" onClick={openLoginModal}>
                <Bookmark size={15} aria-hidden="true" />
                Acceder o probar Demo
              </button>
              <Link to="/datos" className="btn-secondary">
                Explorar catálogo abierto
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-row">
          <div>
            <div className="badge-group" style={{ marginBottom: "0.45rem" }}>
              <span className={`badge ${user.isDemo ? "badge-gold" : "badge-green"}`}>
                {user.isDemo ? "Guardado local (Demo)" : "Sincronizado en Firestore"}
              </span>
              <span className="badge badge-mono">{bookmarks.length} elementos</span>
            </div>
            <h1 className="page-title">Guardados</h1>
            <p className="page-lead">
              Tu biblioteca personal de lectura con carpetas y notas breves.
            </p>
          </div>
          <Link to="/cuenta" className="btn-secondary">
            Ir a Mi Cuenta
          </Link>
        </div>
      </header>

      {error && (
        <div className="auth-error-box" role="alert" style={{ marginBottom: "1rem" }}>
          <span>{error}</span>
        </div>
      )}

      {bookmarks.length > 0 && (
        <div className="filters-panel">
          <div className="filter-controls-row">
            <div className="field-group">
              <label htmlFor="guardados-search" className="field-label">
                Buscar en tus guardados
              </label>
              <input
                id="guardados-search"
                type="search"
                className="input-field"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Título, carpeta o nota personal…"
              />
            </div>

            <div className="field-group">
              <label htmlFor="guardados-type" className="field-label">
                Tipo de elemento
              </label>
              <select
                id="guardados-type"
                className="select-field"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as BookmarkItemType | "todos")}
              >
                <option value="todos">Todos ({bookmarks.length})</option>
                {availableTypes.map(([t, count]) => (
                  <option key={t} value={t}>
                    {BOOKMARK_TYPE_LABELS[t] || t} ({count})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="guardados-folder" className="field-label">
                Carpeta
              </label>
              <select
                id="guardados-folder"
                className="select-field"
                value={folderFilter}
                onChange={(e) => setFolderFilter(e.target.value)}
              >
                <option value="todas">Todas las carpetas</option>
                {availableFolders.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
                <option value="__sin_carpeta__">Sin carpeta asignada</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="panel panel-body">
          <p className="card-desc">Cargando tus elementos guardados…</p>
        </div>
      ) : bookmarks.length === 0 ? (
        <section className="panel panel-framed">
          <div className="panel-body">
            <h2 className="card-title" style={{ marginBottom: "0.4rem" }}>
              Todavía no tienes elementos guardados
            </h2>
            <p className="card-desc" style={{ marginBottom: "1rem" }}>
              Pulsa el botón <strong>Guardar</strong> en cualquier norma, ficha técnica, sistema
              LOPE, ensayo, curso, beca o visor FEN para armar tu lista de lectura.
            </p>
            <div className="action-row">
              <Link to="/normas" className="btn-primary">
                Ir a Rastrea la Norma
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/datos" className="btn-secondary">
                Explorar Políticas y Datos
              </Link>
              <Link to="/escuela?tab=sistemas" className="btn-secondary">
                Ver Sistemas LOPE
              </Link>
            </div>
          </div>
        </section>
      ) : filteredBookmarks.length === 0 ? (
        <EmptyFilterState
          title="No hay guardados con esos filtros"
          description="Prueba limpiando el texto o cambiando el tipo y carpeta seleccionados."
          onReset={() => {
            setQuery("");
            setTypeFilter("todos");
            setFolderFilter("todas");
          }}
        />
      ) : (
        <div className="grid-cards">
          {filteredBookmarks.map((item) => {
            const { internalPath, externalUrl } = resolveBookmarkRoute(item);
            const isEditing = editingId === item.id;
            return (
              <article key={item.id} className="apoc-card accent-blue">
                <div className="card-meta-row">
                  <span className="badge badge-blue">
                    {BOOKMARK_TYPE_LABELS[item.itemType] || item.itemType}
                  </span>
                  {item.folder && (
                    <span className="badge badge-gold">
                      <FolderOpen size={12} aria-hidden="true" style={{ marginRight: "0.25rem" }} />
                      {item.folder}
                    </span>
                  )}
                </div>

                <h2 className="card-title">{item.title}</h2>

                {isEditing ? (
                  <div className="bookmark-edit-box">
                    <div className="field-group">
                      <label htmlFor={`folder-${item.id}`} className="field-label">
                        Carpeta (opcional)
                      </label>
                      <input
                        id={`folder-${item.id}`}
                        type="text"
                        className="input-field"
                        maxLength={80}
                        list={`folders-list-${item.id}`}
                        value={draftFolder}
                        onChange={(e) => setDraftFolder(e.target.value)}
                        placeholder="Ej. Tesis / Investigación"
                      />
                      <datalist id={`folders-list-${item.id}`}>
                        {Array.from(new Set([...SUGGESTED_FOLDERS, ...availableFolders])).map(
                          (f) => (
                            <option key={f} value={f} />
                          )
                        )}
                      </datalist>
                    </div>

                    <div className="field-group">
                      <label htmlFor={`notes-${item.id}`} className="field-label">
                        Nota personal
                      </label>
                      <textarea
                        id={`notes-${item.id}`}
                        className="asist-textarea"
                        rows={3}
                        maxLength={2000}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="¿Por qué te sirve este recurso?"
                      />
                    </div>

                    <div className="action-row">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={savingId === item.id}
                        onClick={() => void saveEdit(item.id)}
                      >
                        <Check size={14} aria-hidden="true" />
                        Guardar cambios
                      </button>
                      <button type="button" className="btn-quiet" onClick={cancelEdit}>
                        <X size={14} aria-hidden="true" />
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {item.notes && <p className="card-desc">{item.notes}</p>}
                    <div className="card-actions bookmark-card-actions">
                      {internalPath ? (
                        <Link to={internalPath} className="btn-primary">
                          Abrir recurso
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      ) : externalUrl ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary"
                        >
                          Abrir enlace
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : null}

                      <div className="bookmark-inline-tools">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => startEdit(item)}
                          title="Editar carpeta o nota"
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Nota / Carpeta</span>
                        </button>
                        <button
                          type="button"
                          className="btn-quiet bookmark-remove-btn"
                          onClick={() => void removeBookmark(item.id)}
                          aria-label={`Quitar ${item.title} de Guardados`}
                          title="Quitar de Guardados"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
