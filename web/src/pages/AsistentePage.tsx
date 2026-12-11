import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Compass,
  Database,
  FileText,
  Landmark,
  Loader2,
  Lock,
  MessageSquareText,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ApocunaBundle } from "../types/apocuna";
import { useAuth } from "../context/AuthContext";
import {
  buildAssistantRagContext,
  callAssistantApi,
  fetchAssistantQuota,
  getAssistantApiBaseUrl,
  type AssistantApiResponse,
  type AssistantCitationLink,
  type AssistantQuota,
  type RagContextItem,
} from "../lib/assistantRag";

interface Props {
  bundle: ApocunaBundle;
}

const EXAMPLE_QUERIES = [
  "¿Cómo se articulan el PP 0068, Invierte.pe y CEPLAN para reducir riesgos de lluvias e inundaciones en gobiernos regionales?",
  "Quiero investigar la brecha de ejecución del gasto público y obras paralizadas en municipalidades del Perú: ¿qué microdatos, normas y sistemas LOPE debo revisar?",
  "¿Qué normativa y fichas de ENAHO o ESCALE sirven para analizar desigualdad educativa rural y políticas sectoriales?",
  "¿Cómo funciona el control concurrente de la Contraloría frente a contrataciones directas en estado de emergencia?",
];

const CitationCardList: React.FC<{
  title: string;
  icon: React.ReactNode;
  items: AssistantCitationLink[];
  emptyText: string;
}> = ({ title, icon, items, emptyText }) => (
  <section className="panel panel-framed asist-card">
    <div className="panel-body">
      <h2 className="asist-card-title">
        {icon}
        <span>{title}</span>
      </h2>
      {items.length === 0 ? (
        <p className="asist-empty-note">{emptyText}</p>
      ) : (
        <ul className="asist-link-list">
          {items.map((item, idx) => (
            <li key={`${item.ruta_interna}-${idx}`} className="asist-link-item">
              <div className="asist-link-copy">
                <strong className="asist-link-heading">{item.titulo}</strong>
                {item.detalle && <p className="asist-link-detail">{item.detalle}</p>}
              </div>
              <Link to={item.ruta_interna} className="btn-secondary asist-link-cta">
                <span>Abrir en Apocuna</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  </section>
);

export const AsistentePage: React.FC<Props> = ({ bundle }) => {
  const { user, getIdToken, signInWithGoogle, signOutUser, authError } = useAuth();
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [stageLabel, setStageLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState<AssistantQuota | null>(null);
  const [ragUsed, setRagUsed] = useState<RagContextItem[]>([]);
  const [result, setResult] = useState<AssistantApiResponse | null>(null);
  const [ragOpen, setRagOpen] = useState(false);

  const isRealGoogleAccount = Boolean(user && !user.isDemo);
  const apiBaseUrl = getAssistantApiBaseUrl();

  useEffect(() => {
    let cancelled = false;
    if (!isRealGoogleAccount || !apiBaseUrl) {
      setQuota(null);
      return;
    }
    getIdToken()
      .then((token) => (token ? fetchAssistantQuota(token) : null))
      .then((q) => {
        if (!cancelled && q) setQuota(q);
      })
      .catch(() => {
        // Ignorar fallo silencioso al pre-cargar cuota
      });
    return () => {
      cancelled = true;
    };
  }, [isRealGoogleAccount, apiBaseUrl, getIdToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!isRealGoogleAccount || submitting) return;
    if (cleaned.length < 5) {
      setError("Describe tu pregunta o problema público con al menos 5 caracteres.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      setStageLabel("Buscando normativa, sistemas LOPE y microdatos en el catálogo…");
      const contextItems = await buildAssistantRagContext(cleaned, bundle);
      setRagUsed(contextItems);

      setStageLabel("Verificando sesión y consultando ruta estructurada…");
      const token = await getIdToken();
      if (!token) {
        throw new Error(
          "No se pudo obtener tu token de Firebase. Vuelve a iniciar sesión con Google."
        );
      }

      const response = await callAssistantApi(cleaned, contextItems, token);
      setResult(response);
      setQuota(response.quota);
      setRagOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo completar la consulta con el Asistente."
      );
    } finally {
      setSubmitting(false);
      setStageLabel("");
    }
  };

  return (
    <div className="asist-page">
      <header className="page-header">
        <div className="kene-strip" aria-hidden="true" style={{ marginBottom: "0.9rem" }}>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="asist-header-top">
          <div>
            <div className="badge-group" style={{ marginBottom: "0.5rem" }}>
              <span className="badge badge-blue">Solo cuentas reales de Google</span>
              <span className="badge badge-green">RAG con catálogo Apocuna</span>
              {quota && (
                <span className="badge badge-gold badge-mono">
                  {quota.remaining}/{quota.limit} consultas disponibles hoy
                </span>
              )}
            </div>
            <h1 className="page-title">Asistente de Investigación y Políticas Públicas</h1>
            <p className="page-lead">
              Formula tu pregunta de investigación, tesis o problema público. El asistente consulta
              primero la normativa de El Peruano, los 11 sistemas LOPE, las políticas CEPLAN y las
              fichas técnicas reales de Apocuna Hub para proponerte una ruta verificada sin inventar
              enlaces.
            </p>
          </div>
        </div>
      </header>

      {!isRealGoogleAccount ? (
        <section className="panel panel-framed asist-gate" aria-label="Acceso exclusivo con cuenta Google">
          <div className="panel-body">
            <div className="asist-gate-badge">
              <Lock size={18} aria-hidden="true" />
              <span>
                {user?.isDemo
                  ? "Modo Demostración activo — acceso bloqueado"
                  : "Requiere cuenta real verificada con Google"}
              </span>
            </div>

            <h2 className="asist-gate-title">
              Inicia sesión con tu cuenta de Google para usar el Asistente
            </h2>

            <p className="asist-gate-copy">
              {user?.isDemo
                ? `Estás navegando con la sesión de demostración (${user.displayName}). Para proteger la cuota gratuita diaria y mantener el servicio a costo S/ 0, el Asistente de Investigación está bloqueado en modo Demostración y solo se habilita para cuentas reales autenticadas con Google.`
                : "Para proteger la cuota diaria gratuita de IA y garantizar un acceso justo para estudiantes e investigadores, el Asistente de Investigación requiere iniciar sesión con una cuenta real de Google (Firebase Auth)."}
            </p>

            <div className="asist-gate-notes">
              <div className="asist-gate-note-item">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Verificación segura mediante Firebase ID Token y límite diario por usuario.</span>
              </div>
              <div className="asist-gate-note-item">
                <Database size={16} aria-hidden="true" />
                <span>Respuestas ancladas exclusivamente a rutas y fuentes reales de Apocuna Hub.</span>
              </div>
            </div>

            {authError && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <div className="action-row" style={{ marginTop: "1.1rem" }}>
              <button
                type="button"
                className="btn-primary auth-google-btn asist-google-cta"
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
                <span>Iniciar sesión con Google</span>
              </button>

              {user?.isDemo && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => void signOutUser()}
                >
                  Salir del modo Demostración
                </button>
              )}

              <Link to="/datos" className="btn-secondary">
                Explorar catálogo sin cuenta
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="asist-workspace">
          {!apiBaseUrl && (
            <div className="auth-error-box" role="status">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                El proxy del asistente aún no tiene asignada la variable{" "}
                <code>VITE_ASSISTANT_API_URL</code> en este despliegue. Una vez desplegado el Worker
                en Cloudflare con tu <code>GEMINI_API_KEY</code>, podrás enviar consultas desde aquí.
              </span>
            </div>
          )}

          <section className="panel panel-framed asist-composer">
            <div className="panel-body">
              <form onSubmit={handleSubmit}>
                <label htmlFor="asistente-query" className="asist-form-label">
                  <MessageSquareText size={16} aria-hidden="true" />
                  <span>Describe tu pregunta de investigación o problema público</span>
                </label>
                <textarea
                  id="asistente-query"
                  className="asist-textarea"
                  rows={4}
                  maxLength={800}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ejemplo: ¿Qué normas, sistemas LOPE y microdatos del INEI/MEF necesito para analizar el gasto en prevención ante El Niño en gobiernos locales?"
                />

                <div className="asist-form-footer">
                  <span className="asist-char-count">
                    {query.trim().length}/800 caracteres · Sesión: {user?.email}
                  </span>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting || !apiBaseUrl || query.trim().length < 5}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={15} className="spin" aria-hidden="true" />
                        <span>Generando ruta…</span>
                      </>
                    ) : (
                      <>
                        <Send size={15} aria-hidden="true" />
                        <span>Generar ruta de investigación</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {stageLabel && (
                <p className="asist-stage-status" role="status" aria-live="polite">
                  {stageLabel}
                </p>
              )}

              {error && (
                <div className="auth-error-box" role="alert" style={{ marginTop: "0.85rem" }}>
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="asist-examples">
                <div className="asist-examples-label">Ejemplos rápidos para probar:</div>
                <div className="asist-examples-list">
                  {EXAMPLE_QUERIES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className="asist-example-chip"
                      onClick={() => setQuery(sample)}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {result && (
            <div className="asist-results" aria-live="polite">
              <section className="panel panel-framed asist-focus-panel">
                <div className="panel-body">
                  <div className="badge-group" style={{ marginBottom: "0.5rem" }}>
                    <span className="badge badge-green">
                      <Sparkles size={12} aria-hidden="true" /> Ruta verificada
                    </span>
                    <span className="badge badge-mono">{result.model}</span>
                  </div>
                  <h2 className="asist-card-title">
                    <Compass size={18} aria-hidden="true" />
                    <span>Enfoque del problema o pregunta</span>
                  </h2>
                  <p className="asist-focus-text">{result.answer.enfoque_problema}</p>

                  {result.answer.advertencia_alcance && (
                    <div className="asist-scope-note">
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>{result.answer.advertencia_alcance}</span>
                    </div>
                  )}
                </div>
              </section>

              <div className="asist-grid">
                <CitationCardList
                  title="Normativa y políticas a revisar"
                  icon={<Scale size={17} aria-hidden="true" />}
                  items={result.answer.normativa_revisar}
                  emptyText="No se identificaron normas directas en la muestra actual; revisa Rastrea la Norma para ampliar la ventana de fechas."
                />

                <CitationCardList
                  title="Sistemas Administrativos (LOPE)"
                  icon={<Landmark size={17} aria-hidden="true" />}
                  items={result.answer.sistemas_lope_involucrados}
                  emptyText="Sin sistemas LOPE específicos priorizados para esta consulta."
                />

                <CitationCardList
                  title="Microdatos, fichas y recursos Apocuna"
                  icon={<Database size={17} aria-hidden="true" />}
                  items={result.answer.microdatos_fichas}
                  emptyText="Explora el catálogo completo en Políticas y Datos para seleccionar fuentes complementarias."
                />

                <section className="panel panel-framed asist-card">
                  <div className="panel-body">
                    <h2 className="asist-card-title">
                      <BookOpen size={17} aria-hidden="true" />
                      <span>Siguientes pasos metodológicos</span>
                    </h2>
                    {result.answer.siguientes_pasos.length === 0 ? (
                      <p className="asist-empty-note">Sin pasos adicionales sugeridos.</p>
                    ) : (
                      <ol className="asist-steps-list">
                        {result.answer.siguientes_pasos.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    )}
                  </div>
                </section>
              </div>

              {ragUsed.length > 0 && (
                <section className="panel asist-rag-panel">
                  <div className="panel-body">
                    <button
                      type="button"
                      className="asist-rag-toggle"
                      aria-expanded={ragOpen}
                      onClick={() => setRagOpen((prev) => !prev)}
                    >
                      <FileText size={15} aria-hidden="true" />
                      <span>
                        Fuentes reales del catálogo usadas como contexto ({ragUsed.length})
                      </span>
                    </button>
                    {ragOpen && (
                      <ul className="asist-rag-list">
                        {ragUsed.map((item) => (
                          <li key={`${item.tipo}-${item.id}-${item.ruta_interna}`}>
                            <span className="badge">{item.tipo}</span>{" "}
                            <Link to={item.ruta_interna}>{item.titulo}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
