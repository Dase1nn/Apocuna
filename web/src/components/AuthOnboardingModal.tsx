import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Microscope,
  Newspaper,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
  Vote,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  ALL_LOPE_OPTIONS,
  THEMATIC_AREAS_CATALOG,
  THEMATIC_AREA_GROUPS,
  USER_ROLES_CATALOG,
  buildInteresesForAreas,
  detectAreasFromIntereses,
  getAreaSummaryLabel,
  getObservatorioSlugsForIntereses,
  getRoleLabel,
  type FrecuenciaResumen,
  type ObservatorioAreaSlug,
  type PerfilRol,
  type TemaPreferido,
  type ThematicAreaId,
} from "../types/user";

const ROLE_ICONS: Record<PerfilRol, React.ReactNode> = {
  estudiante: <GraduationCap size={18} aria-hidden="true" />,
  investigador: <Microscope size={18} aria-hidden="true" />,
  gestor_publico: <Landmark size={18} aria-hidden="true" />,
  periodista: <Newspaper size={18} aria-hidden="true" />,
  ciudadano: <Users size={18} aria-hidden="true" />,
  otro: <Briefcase size={18} aria-hidden="true" />,
};

const AREA_ICONS: Record<ThematicAreaId, React.ReactNode> = {
  grd: <Globe size={18} aria-hidden="true" />,
  seguridad: <ShieldAlert size={18} aria-hidden="true" />,
  salud: <HeartPulse size={18} aria-hidden="true" />,
  conflictividad: <Flame size={18} aria-hidden="true" />,
  integridad: <Scale size={18} aria-hidden="true" />,
  infraestructura: <Building2 size={18} aria-hidden="true" />,
  educacion: <GraduationCap size={18} aria-hidden="true" />,
  capital_humano: <Microscope size={18} aria-hidden="true" />,
  electoral: <Vote size={18} aria-hidden="true" />,
  democracia: <Landmark size={18} aria-hidden="true" />,
  trabajo: <Briefcase size={18} aria-hidden="true" />,
  agro_alimentaria: <Sprout size={18} aria-hidden="true" />,
  economia: <BarChart3 size={18} aria-hidden="true" />,
  sociales: <Users size={18} aria-hidden="true" />,
  instituciones: <Landmark size={18} aria-hidden="true" />,
  metodologia: <Compass size={18} aria-hidden="true" />,
};

const OBS_PREVIEW_LABELS: Record<ObservatorioAreaSlug, string> = {
  fen: "El Niño y GRD",
  seguridad: "Seguridad",
  salud: "Salud Pública",
  conflictividad: "Conflictividad",
  integridad: "Integridad",
  infraestructura: "Infraestructura",
  educacion: "Educación",
  capital_humano: "Capital Humano e I+D",
  electoral: "Electoral",
  democracia: "Calidad Democrática",
  trabajo: "Trabajo e Informalidad",
  agro_alimentaria: "Agro y Pesca",
};

export const AuthOnboardingModal: React.FC = () => {
  const {
    user,
    profile,
    authError,
    modalMode,
    closeModal,
    signInWithGoogle,
    startDemoSession,
    saveOnboardingProfile,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedRole, setSelectedRole] = useState<PerfilRol>("estudiante");
  const [displayName, setDisplayName] = useState("");
  const [privacidadAceptada, setPrivacidadAceptada] = useState(false);
  const [selectedAreas, setSelectedAreas] = useState<ThematicAreaId[]>(["grd"]);
  const [selectedLopeIds, setSelectedLopeIds] = useState<string[]>([
    "apunte_004",
    "apunte_001",
    "apunte_003",
    "apunte_005",
  ]);
  const [tema, setTema] = useState<TemaPreferido>("auto");
  const [frecuencia, setFrecuencia] = useState<FrecuenciaResumen>("diario");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (modalMode !== "onboarding") return;
    setStep(1);
    setFormError(null);
    const role = profile?.perfil || "estudiante";
    setSelectedRole(role);
    setDisplayName(profile?.displayName || user?.displayName || "Estudiante Apocuna");
    setPrivacidadAceptada(Boolean(profile?.privacidad_aceptada));
    const areas = profile?.intereses
      ? detectAreasFromIntereses(profile.intereses)
      : [USER_ROLES_CATALOG.find((r) => r.id === role)?.defaultArea || "grd"];
    setSelectedAreas(areas);
    setSelectedLopeIds(
      profile?.intereses?.sistemas_lope?.length
        ? profile.intereses.sistemas_lope
        : THEMATIC_AREAS_CATALOG.find((a) => a.id === areas[0])?.defaultLopeIds || []
    );
    setTema(profile?.tema || "auto");
    setFrecuencia(profile?.frecuencia_resumen || "diario");
  }, [modalMode, profile, user]);

  useEffect(() => {
    if (modalMode === "closed") return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevBodyPadding;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modalMode, closeModal]);

  const previewIntereses = useMemo(
    () => buildInteresesForAreas(selectedRole, selectedAreas, selectedLopeIds),
    [selectedRole, selectedAreas, selectedLopeIds]
  );

  const previewAreaLabel = useMemo(
    () => getAreaSummaryLabel(previewIntereses),
    [previewIntereses]
  );

  const previewObsSlugs = useMemo(
    () => getObservatorioSlugsForIntereses(previewIntereses),
    [previewIntereses]
  );

  if (modalMode === "closed") return null;

  const handleSelectRole = (role: PerfilRol) => {
    setSelectedRole(role);
    if (!profile) {
      const roleOpt = USER_ROLES_CATALOG.find((r) => r.id === role);
      if (roleOpt) {
        setSelectedAreas([roleOpt.defaultArea]);
        const areaOpt = THEMATIC_AREAS_CATALOG.find((a) => a.id === roleOpt.defaultArea);
        if (areaOpt) setSelectedLopeIds(areaOpt.defaultLopeIds);
      }
    }
  };

  const toggleArea = (areaId: ThematicAreaId) => {
    setSelectedAreas((prev) => {
      const next = prev.includes(areaId)
        ? prev.length > 1
          ? prev.filter((id) => id !== areaId)
          : prev
        : [...prev, areaId];
      // Add default LOPE IDs for newly added area
      if (!prev.includes(areaId)) {
        const added = THEMATIC_AREAS_CATALOG.find((a) => a.id === areaId);
        if (added) {
          setSelectedLopeIds((curr) =>
            Array.from(new Set([...curr, ...added.defaultLopeIds])).slice(0, 11)
          );
        }
      }
      return next;
    });
  };

  const toggleLope = (lopeId: string) => {
    setSelectedLopeIds((prev) =>
      prev.includes(lopeId) ? prev.filter((id) => id !== lopeId) : [...prev, lopeId]
    );
  };

  const handleFinish = async () => {
    setFormError(null);
    if (!privacidadAceptada) {
      setFormError("Debes aceptar el consentimiento de privacidad (Ley N° 29733).");
      return;
    }
    setSubmitting(true);
    try {
      await saveOnboardingProfile({
        displayName,
        perfil: selectedRole,
        subEnfoqueLabel: previewAreaLabel,
        intereses: previewIntereses,
        tema,
        frecuencia_resumen: frecuencia,
        privacidad_aceptada: true,
      });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar tu perfil personalizado. Inténtalo nuevamente."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="auth-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        className={`auth-modal panel ${modalMode === "onboarding" ? "onb-modal" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="auth-modal-header">
          <div className="auth-modal-heading">
            <span className="badge badge-blue">
              {modalMode === "login"
                ? "Acceso opcional · Modo Personalizado"
                : `Configuración guiada · Paso ${step} de 3`}
            </span>
            <h2 id="auth-modal-title" className="auth-modal-title">
              {modalMode === "login"
                ? "Personaliza tu Apocuna Hub"
                : step === 1
                  ? "Elige tu perfil y privacidad"
                  : step === 2
                    ? "Tus áreas temáticas y sistemas LOPE"
                    : "Vista previa y preferencias"}
            </h2>
          </div>
          <button
            type="button"
            className="btn-quiet auth-close-btn"
            onClick={closeModal}
            aria-label="Cerrar ventana"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {modalMode === "login" ? (
          <div className="auth-modal-body">
            <p className="auth-modal-lead">
              Inicia sesión para adaptar Apocuna Hub a tu rol y temas de interés, y guardar normas,
              fichas, sistemas LOPE y ensayos en tu propia lista de lectura.
            </p>

            <div className="auth-open-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                <strong>Acceso 100% abierto sin cuenta:</strong> todo el catálogo oficial sigue
                disponible en Modo Base sin iniciar sesión.
              </span>
            </div>

            {authError && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <div className="auth-actions-stack">
              <button
                type="button"
                className="btn-primary auth-google-btn"
                onClick={() => void signInWithGoogle()}
              >
                <svg
                  className="auth-google-icon"
                  viewBox="0 0 24 24"
                  width={18}
                  height={18}
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 8.9 0 11.1 0 13.5s.6 4.6 1.6 6.5l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
                  />
                </svg>
                <span>Continuar con Google</span>
              </button>

              <div className="auth-divider">
                <span>o prueba la experiencia en local</span>
              </div>

              <button
                type="button"
                className="btn-secondary auth-demo-btn"
                onClick={() => startDemoSession()}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>Entrar en modo Demostración (sin Google)</span>
              </button>
            </div>

            <p className="auth-footnote">
              Tu perfil guarda únicamente preferencias de estudio y guardados (Ley N° 29733). Puedes
              volver al Modo Base o eliminar tus datos en cualquier momento.
            </p>
          </div>
        ) : (
          <div
            key={`onb-step-${step}`}
            className="auth-modal-body onb-body"
          >
            <div className="onb-stepper" role="list" aria-label="Pasos de configuración">
              {[
                { num: 1, label: "Rol y privacidad" },
                { num: 2, label: "Áreas y LOPE" },
                { num: 3, label: "Vista previa" },
              ].map((s) => (
                <div
                  key={s.num}
                  role="listitem"
                  className={`onb-step ${step === s.num ? "active" : step > s.num ? "done" : ""}`}
                >
                  <span className="onb-step-num">
                    {step > s.num ? <Check size={12} aria-hidden="true" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>

            {step === 1 && (
              <div className="onb-step-panel">
                <div className="onb-section-head">
                  <h3 className="onb-section-title">¿Cómo usas Apocuna Hub?</h3>
                  <p className="onb-section-desc">
                    Elige tu rol principal; podrás cambiarlo o editar tus áreas cuando quieras.
                  </p>
                </div>

                <div className="onb-card-grid">
                  {USER_ROLES_CATALOG.map((role) => {
                    const selected = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        className={`onb-option-card ${selected ? "is-selected" : ""}`}
                        aria-pressed={selected}
                        onClick={() => handleSelectRole(role.id)}
                      >
                        <div className="onb-option-top">
                          <span className="onb-option-icon">{ROLE_ICONS[role.id]}</span>
                          {selected && <span className="badge badge-green">Activo</span>}
                        </div>
                        <span className="onb-option-title">{role.label}</span>
                        <span className="onb-option-desc">{role.shortDesc}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="onb-field">
                  <label htmlFor="onb-display-name" className="onb-label">
                    Nombre visible
                  </label>
                  <input
                    id="onb-display-name"
                    type="text"
                    className="onb-input"
                    maxLength={100}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="¿Cómo te saludamos en tu espacio?"
                  />
                </div>

                <label className="onb-consent-box">
                  <input
                    type="checkbox"
                    checked={privacidadAceptada}
                    onChange={(e) => setPrivacidadAceptada(e.target.checked)}
                  />
                  <span>
                    Acepto el uso de mis preferencias únicamente para personalizar mi experiencia en
                    Apocuna Hub (consentimiento informado, <strong>Ley N° 29733</strong>). Puedo
                    eliminar mis datos desde Mi Cuenta en cualquier momento.
                  </span>
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="onb-step-panel">
                <div className="onb-section-head">
                  <h3 className="onb-section-title">Elige una o más áreas temáticas</h3>
                  <p className="onb-section-desc">
                    Tu Inicio y tu menú lateral priorizarán normas, alertas y datos de estas áreas.
                  </p>
                </div>

                <div className="onb-areas-scroll" aria-label="Áreas temáticas agrupadas por eje">
                  {THEMATIC_AREA_GROUPS.map((group) => {
                    const groupAreas = THEMATIC_AREAS_CATALOG.filter(
                      (area) => area.axisGroup === group.id
                    );
                    if (groupAreas.length === 0) return null;
                    return (
                      <div key={group.id} className="onb-area-group">
                        <h4 className="onb-area-group-title">{group.label}</h4>
                        <div className="onb-card-grid">
                          {groupAreas.map((area) => {
                            const selected = selectedAreas.includes(area.id);
                            return (
                              <button
                                key={area.id}
                                type="button"
                                className={`onb-option-card ${selected ? "is-selected" : ""}`}
                                aria-pressed={selected}
                                onClick={() => toggleArea(area.id)}
                              >
                                <div className="onb-option-top">
                                  <span className="onb-option-icon">{AREA_ICONS[area.id]}</span>
                                  <div className="badge-group">
                                    {area.observatorioSlug && !selected && (
                                      <span className="badge badge-gold">Observatorio</span>
                                    )}
                                    {selected && <span className="badge badge-blue">Incluida</span>}
                                  </div>
                                </div>
                                <span className="onb-option-title">{area.label}</span>
                                <span className="onb-option-desc">{area.shortDesc}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="onb-lope-section">
                  <h4 className="onb-label">Sistemas Administrativos (LOPE) destacados</h4>
                  <div className="onb-lope-grid">
                    {ALL_LOPE_OPTIONS.map((sis) => {
                      const active = selectedLopeIds.includes(sis.id);
                      return (
                        <button
                          key={sis.id}
                          type="button"
                          className={`onb-lope-item ${active ? "is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => toggleLope(sis.id)}
                        >
                          <span className="onb-lope-check" aria-hidden="true">
                            {active && <Check size={12} />}
                          </span>
                          <span className="onb-lope-text">
                            <strong>{sis.nombre}</strong>
                            <small>{sis.relevanciaGrd}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="onb-step-panel">
                <div className="onb-preview-box">
                  <div className="onb-preview-col">
                    <span className="onb-preview-kicker">Perfil configurado</span>
                    <ul className="onb-preview-list">
                      <li>
                        <strong>Rol:</strong> {getRoleLabel(selectedRole)}
                      </li>
                      <li>
                        <strong>Enfoque:</strong> {previewAreaLabel}
                      </li>
                      <li>
                        <strong>Ejes:</strong> {previewIntereses.ejes.join(", ").toUpperCase()}
                      </li>
                      <li>
                        <strong>Sistemas LOPE:</strong> {previewIntereses.sistemas_lope.length}{" "}
                        seleccionados
                      </li>
                    </ul>
                  </div>
                  <div className="onb-preview-col">
                    <span className="onb-preview-kicker">Qué cambia en tu Inicio</span>
                    <div className="onb-preview-blocks">
                      <span>Normas y noticias filtradas por tus áreas</span>
                      <span>Accesos rápidos a tus sistemas LOPE</span>
                      <span>Carpetas y Guardados en 1 clic</span>
                      {previewObsSlugs.map((slug) => (
                        <span key={slug}>
                          Observatorio de {OBS_PREVIEW_LABELS[slug]} promovido
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="onb-prefs-grid">
                  <div className="onb-pref-group">
                    <span className="onb-label">Apariencia</span>
                    <div className="onb-segmented" role="group" aria-label="Tema preferido">
                      {(
                        [
                          { id: "auto", label: "Auto" },
                          { id: "oscuro", label: "Oscuro" },
                          { id: "claro", label: "Claro" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`onb-seg-btn ${tema === opt.id ? "is-active" : ""}`}
                          aria-pressed={tema === opt.id}
                          onClick={() => setTema(opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="onb-pref-group">
                    <span className="onb-label">Frecuencia del Briefing</span>
                    <div className="onb-segmented" role="group" aria-label="Frecuencia de resumen">
                      {(
                        [
                          { id: "diario", label: "Diario" },
                          { id: "semanal", label: "Semanal" },
                          { id: "ninguno", label: "Manual" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`onb-seg-btn ${frecuencia === opt.id ? "is-active" : ""}`}
                          aria-pressed={frecuencia === opt.id}
                          onClick={() => setFrecuencia(opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {formError && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="onb-footer-actions">
              {step > 1 ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setFormError(null);
                    setStep((prev) => (prev === 3 ? 2 : 1));
                  }}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Anterior
                </button>
              ) : (
                <button type="button" className="btn-quiet" onClick={closeModal}>
                  Seguir en Modo Base
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    if (step === 1 && !privacidadAceptada) {
                      setFormError(
                        "Marca el consentimiento de privacidad (Ley N° 29733) para continuar."
                      );
                      return;
                    }
                    setFormError(null);
                    setStep((prev) => (prev === 1 ? 2 : 3));
                  }}
                >
                  Siguiente
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={submitting}
                  onClick={() => void handleFinish()}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {submitting ? "Guardando…" : "Activar mi experiencia"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
