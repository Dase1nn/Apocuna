import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  GraduationCap,
  Landmark,
  Layers,
  Lock,
  Monitor,
  Moon,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
  Waves,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  GRD_DEMO_PRESET,
  GRD_SISTEMAS_LOPE_CATALOG,
  GRD_SUBFOCOS_CATALOG,
  type FrecuenciaResumen,
  type TemaPreferido,
} from "../types/user";

const DISABLED_ROLES = [
  { id: "investigador", label: "Investigador", desc: "Series, microdatos y citas académicas" },
  { id: "gestor_publico", label: "Gestor Público", desc: "Sistemas administrativos y normas" },
  { id: "periodista", label: "Periodista", desc: "Alertas rápidas y verificación oficial" },
  { id: "ciudadano", label: "Ciudadano", desc: "Seguimiento cívico y transparencia" },
];

const DISABLED_AREAS = [
  { id: "economia", label: "Economía y Presupuesto", desc: "MEF, gasto público y macroeconomía" },
  { id: "sociales", label: "Políticas Sociales", desc: "Educación, salud y protección social" },
  { id: "instituciones", label: "Instituciones y Control", desc: "Gobernanza, elecciones y control" },
];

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
  const [displayName, setDisplayName] = useState<string>("");
  const [privacidadAceptada, setPrivacidadAceptada] = useState<boolean>(false);
  const [selectedSectores, setSelectedSectores] = useState<string[]>([
    ...GRD_DEMO_PRESET.intereses.sectores,
  ]);
  const [selectedLope, setSelectedLope] = useState<string[]>([
    ...GRD_DEMO_PRESET.intereses.sistemas_lope,
  ]);
  const [alertasFen, setAlertasFen] = useState<boolean>(true);
  const [tema, setTema] = useState<TemaPreferido>("auto");
  const [frecuencia, setFrecuencia] = useState<FrecuenciaResumen>("semanal");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [googleBusy, setGoogleBusy] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Sync draft state whenever modal opens
  useEffect(() => {
    if (modalMode === "closed") return;
    setStep(1);
    setLocalError(null);
    setDisplayName(profile?.displayName || user?.displayName || "Estudiante GRD");
    setPrivacidadAceptada(Boolean(profile?.privacidad_aceptada));
    setSelectedSectores(
      profile?.intereses.sectores.length
        ? [...profile.intereses.sectores]
        : [...GRD_DEMO_PRESET.intereses.sectores]
    );
    setSelectedLope(
      profile?.intereses.sistemas_lope.length
        ? [...profile.intereses.sistemas_lope]
        : [...GRD_DEMO_PRESET.intereses.sistemas_lope]
    );
    setAlertasFen(profile?.intereses.alertas_fen ?? true);
    setTema(profile?.tema ?? "auto");
    setFrecuencia(profile?.frecuencia_resumen ?? "semanal");
  }, [modalMode, profile, user?.displayName]);

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (modalMode === "closed") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalMode, closeModal]);

  if (modalMode === "closed") return null;

  const toggleSubfoco = (sectorValue: string, activatesFenAlerts?: boolean) => {
    setSelectedSectores((prev) => {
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
    setSelectedLope((prev) =>
      prev.includes(lopeId)
        ? prev.filter((item) => item !== lopeId)
        : [...prev, lopeId]
    );
  };

  const handleGoogleClick = async () => {
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleNextFromStep1 = () => {
    setLocalError(null);
    if (!displayName.trim()) {
      setLocalError("Ingresa un nombre para personalizar tu saludo en Apocuna Hub.");
      return;
    }
    if (!privacidadAceptada) {
      setLocalError(
        "Debes aceptar el consentimiento informado (Ley N° 29733) para continuar."
      );
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setLocalError(null);
    if (selectedSectores.length === 0) {
      setLocalError("Selecciona al menos un foco dentro de Riesgo de Desastres, Clima y Territorio.");
      return;
    }
    setStep(3);
  };

  const handleActivateGrd = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await saveOnboardingProfile({
        displayName: displayName.trim(),
        intereses: {
          ejes: [...GRD_DEMO_PRESET.intereses.ejes],
          sectores:
            selectedSectores.length > 0
              ? selectedSectores
              : [...GRD_DEMO_PRESET.intereses.sectores],
          politicas_ceplan_ids: [...GRD_DEMO_PRESET.intereses.politicas_ceplan_ids],
          sistemas_lope:
            selectedLope.length > 0
              ? selectedLope
              : [...GRD_DEMO_PRESET.intereses.sistemas_lope],
          alertas_fen: alertasFen,
        },
        tema,
        frecuencia_resumen: frecuencia,
        privacidad_aceptada: privacidadAceptada,
      });
    } catch (err) {
      setLocalError(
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
                  ? "Rol académico y privacidad"
                  : step === 2
                    ? "Área temática: GRD, Clima y Territorio"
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
              Activa una vista curada para tu estudio en{" "}
              <strong>Riesgo de Desastres, Clima y Territorio</strong> con radar
              ENFEN/SENAMHI, normas de emergencia, PP 0068 y sistemas LOPE prioritarios.
            </p>

            <div className="auth-open-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                <strong>Acceso 100% abierto sin cuenta:</strong> puedes seguir usando todo
                el catálogo oficial en Modo Base sin iniciar sesión.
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
                onClick={handleGoogleClick}
                disabled={googleBusy}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="auth-google-icon"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.16 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.27z"
                  />
                </svg>
                {googleBusy ? "Conectando con Google…" : "Continuar con Google"}
              </button>

              <div className="auth-divider" aria-hidden="true">
                <span>o explora el flujo completo ahora</span>
              </div>

              <button
                type="button"
                className="btn-secondary auth-demo-btn"
                onClick={() => startDemoSession()}
              >
                <Sparkles size={16} aria-hidden="true" />
                {authError
                  ? "Entrar en modo Demostración (sin Google)"
                  : "Probar demostración interactiva (sin cuenta Google)"}
              </button>
            </div>

            <p className="auth-footnote">
              Tu perfil guarda únicamente tus preferencias de estudio (Ley N° 29733).
              Puedes alternar a Modo Base o eliminar tus datos en cualquier momento.
            </p>
          </div>
        ) : (
          <div className="auth-modal-body onb-body">
            <ol className="onb-stepper" aria-label="Pasos de configuración">
              <li className={`onb-step ${step === 1 ? "is-current" : step > 1 ? "is-done" : ""}`}>
                <span className="onb-step-num">{step > 1 ? <Check size={12} /> : "1"}</span>
                <span>Rol y privacidad</span>
              </li>
              <li className={`onb-step ${step === 2 ? "is-current" : step > 2 ? "is-done" : ""}`}>
                <span className="onb-step-num">{step > 2 ? <Check size={12} /> : "2"}</span>
                <span>Enfoque GRD</span>
              </li>
              <li className={`onb-step ${step === 3 ? "is-current" : ""}`}>
                <span className="onb-step-num">3</span>
                <span>Vista previa</span>
              </li>
            </ol>

            {localError && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{localError}</span>
              </div>
            )}

            {step === 1 && (
              <div className="onb-step-panel">
                <div className="onb-section-head">
                  <h3 className="onb-section-title">1. Selecciona tu perfil</h3>
                  <p className="onb-section-desc">
                    En esta demostración interactiva está habilitada la experiencia completa
                    para <strong>Estudiante</strong>.
                  </p>
                </div>

                <div className="onb-card-grid">
                  <button
                    type="button"
                    className="onb-option-card is-selected"
                    aria-pressed="true"
                  >
                    <div className="onb-option-top">
                      <span className="onb-option-icon">
                        <GraduationCap size={18} aria-hidden="true" />
                      </span>
                      <span className="badge badge-green">Activo en Demo</span>
                    </div>
                    <strong className="onb-option-title">Estudiante</strong>
                    <span className="onb-option-desc">
                      Briefing de estudio, sistemas LOPE, fichas metodológicas y radar GRD.
                    </span>
                  </button>

                  {DISABLED_ROLES.map((role) => (
                    <div
                      key={role.id}
                      className="onb-option-card is-disabled"
                      aria-disabled="true"
                    >
                      <div className="onb-option-top">
                        <span className="onb-option-icon">
                          <Lock size={15} aria-hidden="true" />
                        </span>
                        <span className="badge badge-neutral">Próximamente</span>
                      </div>
                      <strong className="onb-option-title">{role.label}</strong>
                      <span className="onb-option-desc">{role.desc}</span>
                    </div>
                  ))}
                </div>

                <div className="onb-field">
                  <label htmlFor="onb-display-name" className="onb-label">
                    Nombre visible en tu Briefing
                  </label>
                  <input
                    id="onb-display-name"
                    type="text"
                    className="onb-input"
                    value={displayName}
                    maxLength={100}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. María Fernanda"
                  />
                </div>

                <label className="onb-consent-box">
                  <input
                    type="checkbox"
                    checked={privacidadAceptada}
                    onChange={(e) => setPrivacidadAceptada(e.target.checked)}
                  />
                  <span>
                    Acepto el almacenamiento de mis preferencias de estudio conforme a la{" "}
                    <strong>Ley N° 29733</strong> (Protección de Datos Personales) y el{" "}
                    <strong>D.S. N° 016-2024-JUS</strong>. Puedo editar o eliminar mi
                    perfil en cualquier momento desde <em>Mi Cuenta</em> (derechos ARCO).
                  </span>
                </label>

                <div className="onb-footer-actions">
                  <button type="button" className="btn-quiet" onClick={closeModal}>
                    Seguir en Modo Base
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleNextFromStep1}
                  >
                    Continuar al enfoque
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="onb-step-panel">
                <div className="onb-section-head">
                  <h3 className="onb-section-title">2. Área temática y sub-focos GRD</h3>
                  <p className="onb-section-desc">
                    Ajusta los focos prioritarios que alimentarán tu Inicio personalizado y
                    tu ruta de estudio.
                  </p>
                </div>

                <div className="onb-card-grid">
                  <button
                    type="button"
                    className="onb-option-card is-selected"
                    aria-pressed="true"
                  >
                    <div className="onb-option-top">
                      <span className="onb-option-icon">
                        <Waves size={18} aria-hidden="true" />
                      </span>
                      <span className="badge badge-green">Activo en Demo</span>
                    </div>
                    <strong className="onb-option-title">
                      Riesgo de Desastres, Clima y Territorio
                    </strong>
                    <span className="onb-option-desc">
                      ENFEN, SENAMHI, SIGRID, PP 0068, PNGRD al 2050 y normas de emergencia.
                    </span>
                  </button>

                  {DISABLED_AREAS.map((area) => (
                    <div
                      key={area.id}
                      className="onb-option-card is-disabled"
                      aria-disabled="true"
                    >
                      <div className="onb-option-top">
                        <span className="onb-option-icon">
                          <Lock size={15} aria-hidden="true" />
                        </span>
                        <span className="badge badge-neutral">Próximamente</span>
                      </div>
                      <strong className="onb-option-title">{area.label}</strong>
                      <span className="onb-option-desc">{area.desc}</span>
                    </div>
                  ))}
                </div>

                <div className="onb-chips-section">
                  <span className="onb-label">Focos prioritarios dentro de GRD</span>
                  <div className="onb-chips-wrap">
                    {GRD_SUBFOCOS_CATALOG.map((chip) => {
                      const active = selectedSectores.includes(chip.sectorValue);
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
                  <span className="onb-label">
                    Sistemas administrativos LOPE clave para tu ruta
                  </span>
                  <div className="onb-lope-grid">
                    {GRD_SISTEMAS_LOPE_CATALOG.map((sys) => {
                      const active = selectedLope.includes(sys.id);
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

                <div className="onb-footer-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    Atrás
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleNextFromStep2}
                  >
                    Ver vista previa
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="onb-step-panel">
                <div className="onb-section-head">
                  <h3 className="onb-section-title">
                    3. Así se adaptará tu Apocuna Hub
                  </h3>
                  <p className="onb-section-desc">
                    Revisa tu ruta personalizada para{" "}
                    <strong>{displayName.trim() || "Estudiante GRD"}</strong>. Siempre
                    podrás volver al Modo Base con el switch de la barra lateral.
                  </p>
                </div>

                <div className="onb-preview-box">
                  <div className="onb-preview-col">
                    <span className="onb-preview-kicker">
                      <Compass size={14} aria-hidden="true" />
                      Barra lateral · Tu Ruta GRD
                    </span>
                    <ol className="onb-preview-list">
                      <li>
                        <strong>1. Inicio · Briefing GRD</strong>
                        <span className="badge badge-blue">Personalizado</span>
                      </li>
                      <li>
                        <strong>2. Monitoreo El Niño y GRD</strong>
                        <span className="badge badge-gold">Prioritario</span>
                      </li>
                      <li>
                        <strong>3. Datos Territoriales y Microdatos</strong>
                      </li>
                      <li>
                        <strong>4. Rastrea la Norma (GRD)</strong>
                      </li>
                      <li>
                        <strong>5. Escuela y Sistemas LOPE</strong>
                        <span className="badge badge-neutral">
                          {selectedLope.length} sistemas
                        </span>
                      </li>
                    </ol>
                  </div>

                  <div className="onb-preview-col">
                    <span className="onb-preview-kicker">
                      <Layers size={14} aria-hidden="true" />
                      Bloques del Inicio personalizado
                    </span>
                    <ul className="onb-preview-blocks">
                      <li>
                        <Waves size={14} aria-hidden="true" />
                        Radar FEN &amp; GRD en vivo (ENFEN, SENAMHI, SIGRID, COEN)
                      </li>
                      <li>
                        <Scale size={14} aria-hidden="true" />
                        Normas de emergencia y clima filtradas de El Peruano
                      </li>
                      <li>
                        <Landmark size={14} aria-hidden="true" />
                        Ruta de estudio: Invierte.pe, PP 0068, SINAPLAN y Control
                      </li>
                      <li>
                        <BookOpen size={14} aria-hidden="true" />
                        Datos territoriales y cursos R/Python ({selectedSectores.length} focos)
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="onb-prefs-grid">
                  <div className="onb-pref-group">
                    <span className="onb-label">Apariencia preferida</span>
                    <div className="onb-segmented" role="radiogroup" aria-label="Tema preferido">
                      {(
                        [
                          { id: "auto", label: "Auto", icon: Monitor },
                          { id: "claro", label: "Claro", icon: Sun },
                          { id: "oscuro", label: "Oscuro", icon: Moon },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={tema === opt.id}
                            className={`onb-seg-btn ${tema === opt.id ? "is-active" : ""}`}
                            onClick={() => setTema(opt.id)}
                          >
                            <Icon size={14} aria-hidden="true" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="onb-pref-group">
                    <span className="onb-label">Resumen de alertas GRD</span>
                    <div
                      className="onb-segmented"
                      role="radiogroup"
                      aria-label="Frecuencia de resumen"
                    >
                      {(
                        [
                          { id: "diario", label: "Diario" },
                          { id: "semanal", label: "Semanal" },
                          { id: "ninguno", label: "Ninguno" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={frecuencia === opt.id}
                          className={`onb-seg-btn ${frecuencia === opt.id ? "is-active" : ""}`}
                          onClick={() => setFrecuencia(opt.id)}
                        >
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="onb-footer-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setStep(2)}
                    disabled={submitting}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    Atrás
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleActivateGrd}
                    disabled={submitting}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    {submitting ? "Guardando experiencia…" : "Activar mi experiencia GRD"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
