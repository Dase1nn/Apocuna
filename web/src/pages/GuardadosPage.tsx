import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Pencil,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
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
import {
  DEFAULT_EXPORT_OPTIONS,
  buildApaOnlyText,
  enrichBookmarks,
  exportBookmarksDocument,
  type ExportFormat,
  type ExportGroupBy,
  type ExportOptions,
} from "../lib/exportBookmarks";
import { EmptyFilterState } from "../components/EmptyFilterState";

interface Props {
  bundle?: ApocunaBundle | null;
}

export const GuardadosPage: React.FC<Props> = ({ bundle }) => {
  const { user, openLoginModal } = useAuth();
  const { bookmarks, loading, error, updateBookmarkMeta, removeBookmark } = useBookmarks();

  const [typeFilter, setTypeFilter] = useState<BookmarkItemType | "todos">("todos");
  const [folderFilter, setFolderFilter] = useState<string>("todas");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftFolder, setDraftFolder] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportOpts, setExportOpts] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [exportScope, setExportScope] = useState<"filtrados" | "todos" | string>("todos");
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedApa, setCopiedApa] = useState(false);
  const exportBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExportOpen(false);
        exportBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
      window.removeEventListener("keydown", onKey);
    };
  }, [exportOpen]);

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

  const exportItems = useMemo(() => {
    if (exportScope === "todos") return bookmarks;
    if (exportScope === "filtrados") return filteredBookmarks;
    if (exportScope === "__sin_carpeta__") return bookmarks.filter((b) => !b.folder);
    return bookmarks.filter((b) => b.folder === exportScope);
  }, [bookmarks, filteredBookmarks, exportScope]);

  const openExportModal = () => {
    const hasFilter = typeFilter !== "todos" || folderFilter !== "todas" || query.trim().length > 0;
    setExportScope(hasFilter ? "filtrados" : "todos");
    setExportFeedback(null);
    setExportError(null);
    setCopiedApa(false);
    setExportOpen(true);
  };

  const applySoloApaPreset = () => {
    setExportOpts((prev) => ({
      ...prev,
      includeApa: true,
      includeLinks: true,
      includeNotas: false,
      includeFicha: false,
      includeResumen: false,
      includeChecklist: false,
      includeBibtex: false,
      groupBy: "ninguno",
    }));
  };

  const applyFullPreset = () => {
    setExportOpts((prev) => ({
      ...prev,
      includeApa: true,
      includeLinks: true,
      includeNotas: true,
      includeFicha: true,
      includeResumen: true,
      includeChecklist: false,
    }));
  };

  const handleRunExport = () => {
    setExportError(null);
    setExportFeedback(null);
    if (exportItems.length === 0) {
      setExportError("No hay elementos para exportar con el alcance seleccionado.");
      return;
    }
    const res = exportBookmarksDocument(exportItems, bundle, exportOpts);
    if (!res.ok) {
      setExportError(res.error || "No se pudo completar la exportación.");
      return;
    }
    const fmtLabel = exportOpts.format === "md" ? "Markdown (.md)" : exportOpts.format === "txt" ? "Texto (.txt)" : "PDF (impresión)";
    setExportFeedback(`Listo: ${exportItems.length} elemento(s) exportado(s) como ${fmtLabel}.`);
  };

  const handleCopyApa = async () => {
    setExportError(null);
    if (exportItems.length === 0) return;
    const enriched = enrichBookmarks(exportItems, bundle);
    const text = buildApaOnlyText(enriched);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedApa(true);
      setExportFeedback(`Copiadas ${exportItems.length} referencia(s) APA 7 al portapapeles.`);
      window.setTimeout(() => setCopiedApa(false), 2200);
    } catch {
      setExportError("No se pudo acceder al portapapeles. Usa Exportar (.txt o .md).");
    }
  };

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
          <div className="action-row">
            {bookmarks.length > 0 && (
              <button
                ref={exportBtnRef}
                type="button"
                className="btn-primary"
                onClick={openExportModal}
              >
                <Download size={15} aria-hidden="true" />
                Exportar (MD / TXT / PDF)
              </button>
            )}
            <Link to="/cuenta" className="btn-secondary">
              Ir a Mi Cuenta
            </Link>
          </div>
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

      {exportOpen && (
        <div
          className="glossary-backdrop"
          role="presentation"
          onClick={() => {
            setExportOpen(false);
            exportBtnRef.current?.focus();
          }}
        >
          <div
            className="glossary-modal export-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glossary-modal-head">
              <div>
                <h2 id="export-modal-title" className="glossary-modal-title">
                  Exportar mis guardados
                </h2>
                <p className="export-modal-sub">
                  {exportItems.length} elemento(s) seleccionado(s) · Sin librerías externas pesadas
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setExportOpen(false);
                  exportBtnRef.current?.focus();
                }}
              >
                <X size={15} aria-hidden="true" />
                Cerrar
              </button>
            </div>

            <div className="export-modal-body">
              <div className="export-presets-row">
                <span className="field-label" style={{ margin: 0 }}>Atajos rápidos:</span>
                <button type="button" className="btn-secondary" onClick={applySoloApaPreset}>
                  Solo fuentes APA 7 + enlaces
                </button>
                <button type="button" className="btn-secondary" onClick={applyFullPreset}>
                  Paquete completo (APA + nota + ficha)
                </button>
              </div>

              <div className="export-grid-2">
                <div className="field-group">
                  <label htmlFor="export-format" className="field-label">
                    Formato de archivo
                  </label>
                  <select
                    id="export-format"
                    className="select-field"
                    value={exportOpts.format}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, format: e.target.value as ExportFormat }))
                    }
                  >
                    <option value="md">Markdown (.md) — Obsidian, Notion, GitHub</option>
                    <option value="txt">Texto plano (.txt) — Word, Docs, correo</option>
                    <option value="pdf">PDF (vista de impresión con enlaces clicables)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="export-scope" className="field-label">
                    Qué elementos incluir
                  </label>
                  <select
                    id="export-scope"
                    className="select-field"
                    value={exportScope}
                    onChange={(e) => setExportScope(e.target.value)}
                  >
                    <option value="todos">Todos mis guardados ({bookmarks.length})</option>
                    <option value="filtrados">Solo los filtrados actuales ({filteredBookmarks.length})</option>
                    {availableFolders.map((f) => (
                      <option key={f} value={f}>
                        Carpeta: {f} ({bookmarks.filter((b) => b.folder === f).length})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="export-grid-2">
                <div className="field-group">
                  <label htmlFor="export-group" className="field-label">
                    Organización
                  </label>
                  <select
                    id="export-group"
                    className="select-field"
                    value={exportOpts.groupBy}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, groupBy: e.target.value as ExportGroupBy }))
                    }
                  >
                    <option value="carpeta">Agrupar por carpeta</option>
                    <option value="tipo">Agrupar por tipo de recurso</option>
                    <option value="ninguno">Sin agrupar (orden alfabético APA 7)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="export-title" className="field-label">
                    Título del documento
                  </label>
                  <input
                    id="export-title"
                    type="text"
                    className="input-field"
                    value={exportOpts.docTitle || ""}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, docTitle: e.target.value }))
                    }
                    placeholder="Mis guardados — Apocuna Hub"
                  />
                </div>
              </div>

              <fieldset className="export-checklist">
                <legend className="field-label">Contenido a exportar</legend>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeApa}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeApa: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Citas en formato APA 7.ª edición</strong> con sus respectivos enlaces
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeLinks}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeLinks: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Enlaces oficiales y permalink de Apocuna</strong> clicables
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeNotas}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeNotas: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Nota personal y carpeta</strong> de cada elemento guardado
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeFicha}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeFicha: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Ficha técnica / metadatos completos</strong> (resumen, cobertura, acceso, precauciones o disposiciones)
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeResumen}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeResumen: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Encabezado con fecha y conteo por tipo</strong>
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeChecklist}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeChecklist: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Casillas de seguimiento de lectura</strong> (<code>[ ]</code> en Markdown/TXT, <code>☐</code> en PDF)
                  </span>
                </label>
                <label className="export-check-item">
                  <input
                    type="checkbox"
                    checked={exportOpts.includeBibtex}
                    onChange={(e) =>
                      setExportOpts((prev) => ({ ...prev, includeBibtex: e.target.checked }))
                    }
                  />
                  <span>
                    <strong>Bloque BibTeX al final</strong> (solo en .md / .txt, para Overleaf o Zotero)
                  </span>
                </label>
              </fieldset>

              {exportError && (
                <div className="auth-error-box" role="alert">
                  <span>{exportError}</span>
                </div>
              )}
              {exportFeedback && (
                <div className="export-feedback-ok" role="status">
                  <Check size={15} aria-hidden="true" />
                  <span>{exportFeedback}</span>
                </div>
              )}

              <div className="export-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={exportItems.length === 0}
                  onClick={() => void handleCopyApa()}
                >
                  {copiedApa ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  <span>{copiedApa ? "APA 7 copiado" : "Copiar solo APA 7"}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={exportItems.length === 0}
                  onClick={handleRunExport}
                >
                  {exportOpts.format === "pdf" ? (
                    <Printer size={15} aria-hidden="true" />
                  ) : (
                    <FileText size={15} aria-hidden="true" />
                  )}
                  <span>
                    {exportOpts.format === "md"
                      ? "Descargar .md"
                      : exportOpts.format === "txt"
                        ? "Descargar .txt"
                        : "Abrir vista PDF"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
