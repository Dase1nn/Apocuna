import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  LogOut,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";
import {
  ALL_LOPE_OPTIONS,
  THEMATIC_AREAS_CATALOG,
  THEMATIC_AREA_GROUPS,
  USER_ROLES_CATALOG,
  buildInteresesForAreas,
  detectAreasFromIntereses,
  getAreaSummaryLabel,
  getRoleLabel,
  type PerfilRol,
  type ThematicAreaId,
} from "../types/user";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const CuentaPage: React.FC = () => {
  const {
    user,
    profile,
    loading,
    viewMode,
    isPersonalizedActive,
    openLoginModal,
    openOnboardingModal,
    saveOnboardingProfile,
    setViewMode,
    signOutUser,
    deleteAccountData,
  } = useAuth();
  const { bookmarks } = useBookmarks();

  const [roleDraft, setRoleDraft] = useState<PerfilRol>("estudiante");
  const [areasDraft, setAreasDraft] = useState<ThematicAreaId[]>(["grd"]);
  const [lopeDraft, setLopeDraft] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setRoleDraft(profile.perfil || "estudiante");
    setAreasDraft(detectAreasFromIntereses(profile.intereses));
    setLopeDraft(profile.intereses?.sistemas_lope || []);
  }, [profile]);

  if (loading) {
    return (
      <div className="panel panel-body">
        <p className="page-lead">Verificando estado de tu cuenta…</p>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div>
        <header className="page-header">
          <div className="badge-group" style={{ marginBottom: "0.45rem" }}>
            <span className="badge badge-neutral">Modo Base activo · Acceso abierto</span>
          </div>
          <h1 className="page-title">Mi Cuenta</h1>
          <p className="page-lead">
            Gestiona tu perfil personalizado y tus preferencias de apariencia.
          </p>
        </header>

        <section className="panel panel-framed auth-account-empty">
          <div className="kene-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="panel-body">
            <div className="auth-account-empty-head">
              <Sparkles size={20} aria-hidden="true" />
              <h2>Activa tu experiencia personalizada</h2>
            </div>
            <p className="card-desc" style={{ marginBottom: "1rem" }}>
              Elige tu rol (Estudiante, Investigador, Gestor Público, Periodista o Ciudadano), tus
              áreas temáticas y guarda normas, fichas y sistemas LOPE para revisarlos después.
            </p>
            <div className="action-row">
              {user ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openOnboardingModal}
                >
                  Completar configuración
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={openLoginModal}>
                  Acceder con Google o Demo
                </button>
              )}
              <Link to="/" className="btn-secondary">
                Volver al Inicio
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const toggleArea = (areaId: ThematicAreaId) => {
    setSavedNotice(false);
    setAreasDraft((prev) =>
      prev.includes(areaId)
        ? prev.length > 1
          ? prev.filter((id) => id !== areaId)
          : prev
        : [...prev, areaId]
    );
  };

  const toggleLope = (lopeId: string) => {
    setSavedNotice(false);
    setLopeDraft((prev) =>
      prev.includes(lopeId) ? prev.filter((id) => id !== lopeId) : [...prev, lopeId]
    );
  };

  const handleSavePrefs = async () => {
    setActionError(null);
    setSavedNotice(false);
    setSaving(true);
    try {
      const nextIntereses = buildInteresesForAreas(roleDraft, areasDraft, lopeDraft);
      await saveOnboardingProfile({
        displayName: profile.displayName,
        perfil: roleDraft,
        subEnfoqueLabel: getAreaSummaryLabel(nextIntereses),
        intereses: nextIntereses,
        tema: profile.tema || "auto",
        frecuencia_resumen: profile.frecuencia_resumen || "diario",
        privacidad_aceptada: true,
      });
      setSavedNotice(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudieron guardar los cambios."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setActionError(null);
    try {
      await deleteAccountData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar tu información."
      );
      setDeleting(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div className="page-header-row">
          <div>
            <div className="badge-group" style={{ marginBottom: "0.45rem" }}>
              <span className="badge badge-blue">
                {getRoleLabel(profile.perfil)} ·{" "}
                {profile.subEnfoqueLabel || getAreaSummaryLabel(profile.intereses)}
              </span>
              <span className={`badge ${user.isDemo ? "badge-gold" : "badge-green"}`}>
                {user.isDemo ? "Sesión Demo local" : "Sincronizado con Google / Firestore"}
              </span>
            </div>
            <h1 className="page-title">Mi Cuenta</h1>
            <p className="page-lead">
              Gestiona tu perfil personalizado y tus preferencias de apariencia.
            </p>
          </div>
          <div className="action-row">
            <Link to="/guardados" className="btn-secondary">
              <Bookmark size={15} aria-hidden="true" />
              Guardados ({bookmarks.length})
            </Link>
            <Link to="/" className="btn-secondary">
              <ArrowLeft size={15} aria-hidden="true" />
              Ir al Inicio
            </Link>
          </div>
        </div>
      </header>

      <div className="auth-account-grid">
        <section className="panel panel-framed auth-account-card">
          <div className="panel-body">
            <div className="auth-profile-row">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  width={48}
                  height={48}
                  className="auth-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="auth-avatar-fallback" aria-hidden="true">
                  {getInitials(profile.displayName || user.displayName)}
                </div>
              )}
              <div className="auth-profile-meta">
                <strong>{profile.displayName}</strong>
                <span>{user.email}</span>
              </div>
            </div>

            <div className="auth-mode-box">
              <div>
                <strong>Vista actual: {isPersonalizedActive ? "Personalizada" : "Modo Base"}</strong>
                <p className="card-desc" style={{ margin: "0.2rem 0 0 0" }}>
                  Alterna cuando quieras sin perder tus preferencias ni tus guardados.
                </p>
              </div>
              <div className="action-row">
                <button
                  type="button"
                  className={viewMode === "personalized" ? "btn-primary" : "btn-secondary"}
                  onClick={() => setViewMode("personalized")}
                >
                  Personalizado
                </button>
                <button
                  type="button"
                  className={viewMode === "base" ? "btn-primary" : "btn-secondary"}
                  onClick={() => setViewMode("base")}
                >
                  Modo Base
                </button>
              </div>
            </div>

            <div className="action-row" style={{ marginTop: "1rem" }}>
              <button type="button" className="btn-secondary" onClick={openOnboardingModal}>
                <RotateCcw size={14} aria-hidden="true" />
                Reabrir asistente guiado
              </button>
              <button type="button" className="btn-quiet" onClick={() => void signOutUser()}>
                <LogOut size={14} aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </section>

        <section className="panel panel-framed auth-account-card">
          <div className="panel-body">
            <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <SlidersHorizontal size={17} aria-hidden="true" />
              <span>Editar rol, áreas y sistemas LOPE</span>
            </h2>

            <div className="field-group" style={{ marginTop: "0.75rem" }}>
              <label htmlFor="cuenta-role" className="field-label">
                Rol principal
              </label>
              <select
                id="cuenta-role"
                className="select-field"
                value={roleDraft}
                onChange={(e) => {
                  setRoleDraft(e.target.value as PerfilRol);
                  setSavedNotice(false);
                }}
              >
                {USER_ROLES_CATALOG.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginTop: "0.85rem" }}>
              <span className="onb-label">
                Áreas temáticas activas ({areasDraft.length} de {THEMATIC_AREAS_CATALOG.length})
              </span>
              <p className="card-footnote" style={{ margin: "0.2rem 0 0.45rem 0" }}>
                Las 12 áreas con observatorio dedicado se promueven directamente en tu barra lateral
                y en tu Inicio personalizado.
              </p>
              <div className="onb-areas-scroll onb-areas-scroll--compact">
                {THEMATIC_AREA_GROUPS.map((group) => {
                  const groupAreas = THEMATIC_AREAS_CATALOG.filter(
                    (area) => area.axisGroup === group.id
                  );
                  if (groupAreas.length === 0) return null;
                  return (
                    <div key={group.id} className="onb-area-group">
                      <span className="onb-area-group-title">{group.label}</span>
                      <div className="onb-chips-wrap">
                        {groupAreas.map((area) => {
                          const active = areasDraft.includes(area.id);
                          return (
                            <button
                              key={area.id}
                              type="button"
                              className={`chip-btn ${active ? "active" : ""}`}
                              aria-pressed={active}
                              title={area.shortDesc}
                              onClick={() => toggleArea(area.id)}
                            >
                              {active && (
                                <Check
                                  size={12}
                                  aria-hidden="true"
                                  style={{ marginRight: "0.25rem" }}
                                />
                              )}
                              {area.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: "0.85rem" }}>
              <span className="onb-label">Sistemas Administrativos (LOPE)</span>
              <div className="onb-chips-wrap" style={{ marginTop: "0.4rem" }}>
                {ALL_LOPE_OPTIONS.map((sis) => {
                  const active = lopeDraft.includes(sis.id);
                  return (
                    <button
                      key={sis.id}
                      type="button"
                      className={`chip-btn ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggleLope(sis.id)}
                    >
                      {sis.nombre.split(" (")[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {actionError && (
              <div className="auth-error-box" role="alert" style={{ marginTop: "0.8rem" }}>
                <AlertTriangle size={15} aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}

            {savedNotice && (
              <div className="auth-success-box" role="status" style={{ marginTop: "0.8rem" }}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>Preferencias actualizadas correctamente.</span>
              </div>
            )}

            <div className="action-row" style={{ marginTop: "1rem" }}>
              <button
                type="button"
                className="btn-primary"
                disabled={saving}
                onClick={() => void handleSavePrefs()}
              >
                {saving ? "Guardando…" : "Guardar preferencias"}
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="panel auth-danger-panel" style={{ marginTop: "1.2rem" }}>
        <div className="panel-body">
          <div className="auth-danger-head">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <strong>Privacidad y eliminación de datos (Ley N° 29733 — ARCO)</strong>
              <p className="card-desc" style={{ margin: "0.2rem 0 0 0" }}>
                Puedes borrar permanentemente tu perfil personalizado de Apocuna Hub en cualquier
                momento.
              </p>
            </div>
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              className="btn-secondary auth-danger-btn"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14} aria-hidden="true" />
              Eliminar mis datos de perfil
            </button>
          ) : (
            <div className="auth-confirm-box">
              <span>¿Confirmas que deseas eliminar tu perfil y volver al Modo Base?</span>
              <div className="action-row">
                <button
                  type="button"
                  className="btn-primary auth-danger-confirm"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  {deleting ? "Eliminando…" : "Sí, eliminar mi perfil"}
                </button>
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
