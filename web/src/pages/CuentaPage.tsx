import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  GraduationCap,
  LogOut,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCircle2,
  Waves,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  GRD_DEMO_PRESET,
  GRD_SISTEMAS_LOPE_CATALOG,
  GRD_SUBFOCOS_CATALOG,
} from "../types/user";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AP";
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
    startDemoSession,
    updateIntereses,
    setViewMode,
    signOutUser,
    deleteAccountData,
  } = useAuth();

  const [sectores, setSectores] = useState<string[]>([]);
  const [sistemasLope, setSistemasLope] = useState<string[]>([]);
  const [alertasFen, setAlertasFen] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);

  useEffect(() => {
    if (!profile) return;
    setSectores([...profile.intereses.sectores]);
    setSistemasLope([...profile.intereses.sistemas_lope]);
    setAlertasFen(Boolean(profile.intereses.alertas_fen));
  }, [profile]);

  const toggleSubfoco = (sectorValue: string, activatesFenAlerts?: boolean) => {
    setSaveMessage(null);
    setSectores((prev) => {
      const exists = prev.includes(sectorValue);
      const next = exists
        ? prev.filter((item) => item !== sectorValue)
        : [...prev, sectorValue];
      if (activatesFenAlerts) {
        setAlertasFen(!exists);
      }
      return next;
    });
  };

  const toggleLope = (lopeId: string) => {
    setSaveMessage(null);
    setSistemasLope((prev) =>
      prev.includes(lopeId)
        ? prev.filter((item) => item !== lopeId)
        : [...prev, lopeId]
    );
  };

  const handleSaveIntereses = async () => {
    if (!profile) return;
    setErrorMessage(null);
    setSaveMessage(null);
    if (sectores.length === 0) {
      setErrorMessage("Mantén al menos un foco temático GRD seleccionado.");
      return;
    }

    setSaving(true);
    try {
      await updateIntereses({
        ejes: profile.intereses.ejes.length
          ? profile.intereses.ejes
          : [...GRD_DEMO_PRESET.intereses.ejes],
        sectores,
        politicas_ceplan_ids: profile.intereses.politicas_ceplan_ids.length
          ? profile.intereses.politicas_ceplan_ids
          : [...GRD_DEMO_PRESET.intereses.politicas_ceplan_ids],
        sistemas_lope:
          sistemasLope.length > 0
            ? sistemasLope
            : [...GRD_DEMO_PRESET.intereses.sistemas_lope],
        alertas_fen: alertasFen,
      });
      setSaveMessage("Tus sub-intereses GRD se guardaron correctamente.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron actualizar tus intereses."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setErrorMessage(null);
    setDeleting(true);
    try {
      await deleteAccountData();
      setConfirmDelete(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron eliminar los datos de tu cuenta."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="panel panel-framed">
          <div className="panel-body">
            <p className="page-lead">Verificando estado de tu cuenta…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="page-container">
        <header className="page-header">
          <div className="page-header-row">
            <div>
              <span className="badge badge-neutral">Modo Base activo · Acceso abierto</span>
              <h1 className="page-title">Mi Cuenta y Personalización</h1>
              <p className="page-lead">
                Actualmente navegas Apocuna Hub en <strong>Modo Base</strong> (100%
                abierto sin cuenta). Activa un perfil opcional para ordenar el Hub en torno
                a <strong>Riesgo de Desastres, Clima y Territorio</strong>.
              </p>
            </div>
          </div>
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
              <UserCircle2 size={28} aria-hidden="true" />
              <div>
                <h2 className="card-title">
                  {user && !profile
                    ? "Completa tu configuración inicial"
                    : "Activa tu experiencia personalizada GRD"}
                </h2>
                <p className="card-desc">
                  Inicia sesión con Google para guardar tu perfil en la nube, o prueba la
                  demostración interactiva local sin cuenta.
                </p>
              </div>
            </div>

            <div className="action-row">
              {user ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openOnboardingModal}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  Completar asistente de personalización
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openLoginModal}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    Iniciar sesión con Google
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => startDemoSession()}
                  >
                    Probar demostración interactiva (sin Google)
                  </button>
                </>
              )}
              <Link to="/" className="btn-quiet">
                <ArrowLeft size={15} aria-hidden="true" />
                Volver al Inicio
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <header className="page-header">
        <div className="page-header-row">
          <div>
            <div className="badge-group">
              <span className="badge badge-blue">
                <GraduationCap size={13} aria-hidden="true" />
                Estudiante · {profile.subEnfoqueLabel || GRD_DEMO_PRESET.subEnfoqueLabel}
              </span>
              <span className={`badge ${user.isDemo ? "badge-gold" : "badge-green"}`}>
                {user.isDemo ? "Sesión Demo local" : "Sincronizado con Google / Firestore"}
              </span>
            </div>
            <h1 className="page-title">Mi Cuenta</h1>
            <p className="page-lead">
              Controla tu modo de visualización, tus focos de estudio GRD y la privacidad
              de tus datos (Ley N° 29733).
            </p>
          </div>
          <Link to="/" className="btn-secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            Ir al Inicio
          </Link>
        </div>
      </header>

      <div className="auth-account-grid">
        {/* Resumen de perfil y cambio de modo */}
        <section className="panel panel-framed auth-account-card">
          <div className="kene-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="panel-body">
            <div className="auth-profile-row">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="auth-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="auth-avatar-fallback" aria-hidden="true">
                  {getInitials(profile.displayName)}
                </div>
              )}
              <div className="auth-profile-meta">
                <h2 className="card-title">{profile.displayName}</h2>
                <p className="card-inst">{profile.email}</p>
                <p className="card-footnote">
                  Tema: <strong>{profile.tema}</strong> · Resumen:{" "}
                  <strong>{profile.frecuencia_resumen}</strong>
                </p>
              </div>
            </div>

            <div className="auth-mode-box">
              <div>
                <span className="onb-label">Modo de navegación actual</span>
                <p className="card-desc">
                  {isPersonalizedActive
                    ? "Modo Personalizado (GRD, Clima y Territorio): la barra lateral y el Inicio priorizan ENFEN, PP 0068, normas de emergencia y sistemas LOPE."
                    : "Modo Base: ves el catálogo completo estándar de Apocuna Hub sin filtros personalizados."}
                </p>
              </div>
              <div className="onb-segmented" role="group" aria-label="Cambiar modo de vista">
                <button
                  type="button"
                  className={`onb-seg-btn ${viewMode === "personalized" ? "is-active" : ""}`}
                  aria-pressed={viewMode === "personalized"}
                  onClick={() => setViewMode("personalized")}
                >
                  <Waves size={14} aria-hidden="true" />
                  <span>Personalizado (GRD)</span>
                </button>
                <button
                  type="button"
                  className={`onb-seg-btn ${viewMode === "base" ? "is-active" : ""}`}
                  aria-pressed={viewMode === "base"}
                  onClick={() => setViewMode("base")}
                >
                  <span>Modo Base</span>
                </button>
              </div>
            </div>

            <div className="action-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={openOnboardingModal}
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                Reabrir asistente guiado
              </button>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  void signOutUser();
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </section>

        {/* Edición de sub-intereses GRD */}
        <section className="panel auth-account-card">
          <div className="panel-body">
            <h2 className="card-title">Sub-intereses GRD y Sistemas LOPE</h2>
            <p className="card-desc">
              Ajusta qué focos y sistemas administrativos priorizar en tu Briefing GRD.
            </p>

            {errorMessage && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {saveMessage && (
              <div className="auth-success-box" role="status">
                <Check size={16} aria-hidden="true" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div className="onb-chips-section">
              <span className="onb-label">Focos temáticos</span>
              <div className="onb-chips-wrap">
                {GRD_SUBFOCOS_CATALOG.map((chip) => {
                  const active = sectores.includes(chip.sectorValue);
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      className={`filter-chip ${active ? "selected" : ""}`}
                      aria-pressed={active}
                      onClick={() =>
                        toggleSubfoco(chip.sectorValue, chip.activatesFenAlerts)
                      }
                    >
                      {active && <Check size={13} aria-hidden="true" />}
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="onb-lope-section">
              <span className="onb-label">Sistemas LOPE en tu ruta</span>
              <div className="onb-lope-grid">
                {GRD_SISTEMAS_LOPE_CATALOG.map((sys) => {
                  const active = sistemasLope.includes(sys.id);
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      className={`onb-lope-item ${active ? "is-selected" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggleLope(sys.id)}
                    >
                      <span className="onb-lope-check" aria-hidden="true">
                        {active ? <Check size={13} /> : null}
                      </span>
                      <span className="onb-lope-text">
                        <strong>{sys.nombre}</strong>
                        <span>{sys.relevanciaGrd}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="onb-consent-box">
              <input
                type="checkbox"
                checked={alertasFen}
                onChange={(e) => {
                  setSaveMessage(null);
                  setAlertasFen(e.target.checked);
                }}
              />
              <span>
                Destacar alertas del Fenómeno El Niño (ENFEN / SENAMHI) en mi Briefing.
              </span>
            </label>

            <div className="action-row">
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveIntereses}
                disabled={saving}
              >
                <Save size={15} aria-hidden="true" />
                {saving ? "Guardando cambios…" : "Guardar sub-intereses"}
              </button>
            </div>
          </div>
        </section>

        {/* Privacidad y Derechos ARCO (Ley N° 29733) */}
        <section className="panel auth-account-card auth-danger-panel">
          <div className="panel-body">
            <div className="auth-danger-head">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <h2 className="card-title">
                  Privacidad y eliminación de datos (Ley N° 29733)
                </h2>
                <p className="card-desc">
                  En ejercicio de tus derechos ARCO (Cancelación), puedes eliminar de
                  inmediato tu documento de perfil{" "}
                  {user.isDemo
                    ? "almacenado localmente en este navegador"
                    : "en Cloud Firestore"}{" "}
                  y cerrar sesión. El Hub seguirá funcionando en Modo Base.
                </p>
              </div>
            </div>

            {!confirmDelete ? (
              <div className="action-row">
                <button
                  type="button"
                  className="btn-secondary auth-danger-btn"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Eliminar datos de mi perfil
                </button>
              </div>
            ) : (
              <div className="auth-confirm-box" role="alert">
                <p>
                  <strong>¿Confirmas la eliminación permanente de tu perfil?</strong> Se
                  borrarán tus preferencias guardadas y regresarás al Modo Base.
                </p>
                <div className="action-row">
                  <button
                    type="button"
                    className="btn-primary auth-danger-confirm"
                    onClick={handleDeleteAccount}
                    disabled={deleting}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    {deleting ? "Eliminando datos…" : "Sí, eliminar definitivamente"}
                  </button>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
