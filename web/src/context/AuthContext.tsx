import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type UpdateData,
  type WithFieldValue,
} from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  getGoogleProvider,
  isFirebaseConfigured,
} from "../lib/firebase";
import {
  GRD_DEMO_PRESET,
  getAreaSummaryLabel,
  type FrecuenciaResumen,
  type PerfilRol,
  type TemaPreferido,
  type UserIntereses,
  type UserProfile,
  type ViewMode,
} from "../types/user";

const DEMO_PROFILE_STORAGE_KEY = "apocuna_demo_profile_v1";
const VIEW_MODE_STORAGE_KEY = "apocuna_view_mode";
const THEME_PREF_STORAGE_KEY = "apocuna_theme";
const APP_THEME_MODE_STORAGE_KEY = "apocuna_theme_mode";

const ALLOWED_EJES = new Set<"policy" | "polity" | "politics">([
  "policy",
  "polity",
  "politics",
]);
const ALLOWED_PERFILES = new Set<PerfilRol>([
  "estudiante",
  "investigador",
  "gestor_publico",
  "periodista",
  "ciudadano",
  "otro",
]);
const ALLOWED_TEMAS = new Set<TemaPreferido>(["auto", "oscuro", "claro"]);
const ALLOWED_FRECUENCIAS = new Set<FrecuenciaResumen>([
  "diario",
  "semanal",
  "ninguno",
]);

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isDemo?: boolean;
}

export interface AuthContextValue {
  user: AuthUserSummary | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  viewMode: ViewMode;
  /** true solo cuando existe profile completado Y viewMode === "personalized" */
  isPersonalizedActive: boolean;
  /** true cuando se debe mostrar el modal de Login o de Onboarding */
  modalMode: "closed" | "login" | "onboarding";
  openLoginModal: () => void;
  openOnboardingModal: () => void;
  closeModal: () => void;
  signInWithGoogle: () => Promise<void>;
  startDemoSession: (name?: string) => void;
  saveOnboardingProfile: (draft: {
    displayName: string;
    perfil?: PerfilRol;
    subEnfoqueLabel?: string;
    intereses: UserIntereses;
    tema: TemaPreferido;
    frecuencia_resumen: FrecuenciaResumen;
    privacidad_aceptada: boolean;
  }) => Promise<void>;
  updateIntereses: (intereses: UserIntereses) => Promise<void>;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  getIdToken: () => Promise<string | null>;
  signOutUser: () => Promise<void>;
  deleteAccountData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeHttpUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (
    trimmed.length >= 8 &&
    trimmed.length <= 500 &&
    /^https?:\/\/.+/.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function sanitizeDisplayName(name: string, fallbackEmail?: string): string {
  const cleaned = name.trim().slice(0, 100);
  if (cleaned.length >= 1) return cleaned;
  if (fallbackEmail) {
    const localPart = fallbackEmail.split("@")[0]?.trim().slice(0, 100);
    if (localPart) return localPart;
  }
  return "Estudiante Apocuna";
}

function sanitizeStringList(
  items: unknown,
  maxItems: number,
  maxTotalChars: number
): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  let joinedLength = 0;

  for (const raw of items) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    const nextLength = result.length === 0 ? trimmed.length : joinedLength + 1 + trimmed.length;
    if (result.length >= maxItems || nextLength > maxTotalChars) break;
    seen.add(trimmed);
    result.push(trimmed);
    joinedLength = nextLength;
  }

  return result;
}

function sanitizeIntereses(raw: UserIntereses): UserIntereses {
  const ejes: ("policy" | "polity" | "politics")[] = [];
  if (Array.isArray(raw.ejes)) {
    for (const eje of raw.ejes) {
      if (ALLOWED_EJES.has(eje) && !ejes.includes(eje) && ejes.length < 3) {
        ejes.push(eje);
      }
    }
  }

  return {
    ejes: ejes.length > 0 ? ejes : [...GRD_DEMO_PRESET.intereses.ejes],
    sectores: sanitizeStringList(raw.sectores, 20, 600),
    politicas_ceplan_ids: sanitizeStringList(raw.politicas_ceplan_ids, 25, 1000),
    sistemas_lope: sanitizeStringList(raw.sistemas_lope, 15, 600),
    alertas_fen: Boolean(raw.alertas_fen),
  };
}

function syncThemeToDomAndStorage(tema: TemaPreferido): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const safeTema: TemaPreferido = ALLOWED_TEMAS.has(tema) ? tema : "auto";
  const mappedMode: "auto" | "dark" | "light" =
    safeTema === "oscuro" ? "dark" : safeTema === "claro" ? "light" : "auto";

  const resolved: "dark" | "light" =
    mappedMode === "dark" || mappedMode === "light"
      ? mappedMode
      : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";

  try {
    localStorage.setItem(THEME_PREF_STORAGE_KEY, safeTema);
    localStorage.setItem(APP_THEME_MODE_STORAGE_KEY, mappedMode);
  } catch {
    // Ignore storage quota errors in private browsing
  }

  document.documentElement.setAttribute("data-theme", mappedMode);
  document.documentElement.setAttribute("data-resolved-theme", resolved);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", resolved === "dark" ? "#121614" : "#FAF7E9");
  }
}

function readStoredViewMode(): ViewMode {
  try {
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === "base" || saved === "personalized") return saved;
  } catch {
    // Ignore storage access issues
  }
  return "personalized";
}

function persistViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access issues
  }
}

function readDemoProfileFromStorage(): UserProfile | null {
  try {
    const raw = localStorage.getItem(DEMO_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed || typeof parsed !== "object" || !parsed.uid || !parsed.privacidad_aceptada) {
      return null;
    }
    const perfil: PerfilRol =
      parsed.perfil && ALLOWED_PERFILES.has(parsed.perfil)
        ? parsed.perfil
        : GRD_DEMO_PRESET.perfil;
    const tema: TemaPreferido =
      parsed.tema && ALLOWED_TEMAS.has(parsed.tema) ? parsed.tema : "auto";
    const frecuencia: FrecuenciaResumen =
      parsed.frecuencia_resumen && ALLOWED_FRECUENCIAS.has(parsed.frecuencia_resumen)
        ? parsed.frecuencia_resumen
        : "semanal";

    return {
      uid: String(parsed.uid),
      displayName: sanitizeDisplayName(String(parsed.displayName || "Usuario Demo")),
      email: String(parsed.email || "demo.estudiante@apocuna.pe"),
      photoURL: sanitizeHttpUrl(parsed.photoURL),
      perfil,
      intereses: sanitizeIntereses(
        parsed.intereses ?? GRD_DEMO_PRESET.intereses
      ),
      tema,
      frecuencia_resumen: frecuencia,
      privacidad_aceptada: true,
      isDemo: true,
      subEnfoqueLabel: parsed.subEnfoqueLabel || GRD_DEMO_PRESET.subEnfoqueLabel,
      createdAt: parsed.createdAt,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

function writeDemoProfileToStorage(profile: UserProfile): void {
  try {
    localStorage.setItem(DEMO_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

function clearDemoProfileFromStorage(): void {
  try {
    localStorage.removeItem(DEMO_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/operation-not-allowed":
      return "El acceso con Google aún no está habilitado en este proyecto de Firebase. Puedes probar la experiencia completa ahora mismo usando «Entrar en modo Demostración (sin Google)».";
    case "auth/unauthorized-domain":
      return "Este dominio no está autorizado para Google Sign-In en Firebase Auth. Usa «Entrar en modo Demostración (sin Google)» para explorar el flujo completo.";
    case "auth/popup-blocked":
      return "El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes o elige «Entrar en modo Demostración (sin Google)».";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Se cerró la ventana de acceso antes de completar el inicio de sesión. Puedes intentarlo nuevamente o usar el modo Demostración.";
    case "auth/network-request-failed":
      return "No se pudo conectar con Google por un problema de red. Verifica tu conexión o prueba el modo Demostración local.";
    default:
      return code
        ? `No se pudo iniciar sesión con Google (${code}). Puedes continuar inmediatamente con el modo Demostración (sin Google).`
        : "No se pudo iniciar sesión con Google. Puedes continuar inmediatamente con el modo Demostración (sin Google).";
  }
}

function hydrateFirestoreProfile(
  uid: string,
  data: Record<string, unknown>,
  fallbackUser: AuthUserSummary
): UserProfile {
  const rawIntereses = (data.intereses ?? {}) as Partial<UserIntereses>;
  const perfil: PerfilRol =
    typeof data.perfil === "string" && ALLOWED_PERFILES.has(data.perfil as PerfilRol)
      ? (data.perfil as PerfilRol)
      : GRD_DEMO_PRESET.perfil;
  const tema: TemaPreferido =
    typeof data.tema === "string" && ALLOWED_TEMAS.has(data.tema as TemaPreferido)
      ? (data.tema as TemaPreferido)
      : "auto";
  const frecuencia: FrecuenciaResumen =
    typeof data.frecuencia_resumen === "string" &&
    ALLOWED_FRECUENCIAS.has(data.frecuencia_resumen as FrecuenciaResumen)
      ? (data.frecuencia_resumen as FrecuenciaResumen)
      : "semanal";

  return {
    uid,
    displayName: sanitizeDisplayName(
      typeof data.displayName === "string" ? data.displayName : fallbackUser.displayName,
      fallbackUser.email
    ),
    email: typeof data.email === "string" ? data.email : fallbackUser.email,
    photoURL: sanitizeHttpUrl(
      typeof data.photoURL === "string" ? data.photoURL : fallbackUser.photoURL
    ),
    perfil,
    intereses: sanitizeIntereses({
      ejes: Array.isArray(rawIntereses.ejes)
        ? (rawIntereses.ejes as ("policy" | "polity" | "politics")[])
        : GRD_DEMO_PRESET.intereses.ejes,
      sectores: Array.isArray(rawIntereses.sectores)
        ? rawIntereses.sectores.map(String)
        : GRD_DEMO_PRESET.intereses.sectores,
      politicas_ceplan_ids: Array.isArray(rawIntereses.politicas_ceplan_ids)
        ? rawIntereses.politicas_ceplan_ids.map(String)
        : GRD_DEMO_PRESET.intereses.politicas_ceplan_ids,
      sistemas_lope: Array.isArray(rawIntereses.sistemas_lope)
        ? rawIntereses.sistemas_lope.map(String)
        : GRD_DEMO_PRESET.intereses.sistemas_lope,
      alertas_fen:
        typeof rawIntereses.alertas_fen === "boolean"
          ? rawIntereses.alertas_fen
          : GRD_DEMO_PRESET.intereses.alertas_fen,
    }),
    tema,
    frecuencia_resumen: frecuencia,
    privacidad_aceptada: Boolean(data.privacidad_aceptada),
    isDemo: false,
    subEnfoqueLabel: GRD_DEMO_PRESET.subEnfoqueLabel,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [viewMode, setViewModeState] = useState<ViewMode>(() => readStoredViewMode());
  const [modalMode, setModalMode] = useState<"closed" | "login" | "onboarding">("closed");

  useEffect(() => {
    let active = true;

    const hydrateDemoIfPresent = () => {
      const demoProfile = readDemoProfileFromStorage();
      if (!active) return;
      if (demoProfile) {
        setUser({
          uid: demoProfile.uid,
          displayName: demoProfile.displayName,
          email: demoProfile.email,
          photoURL: demoProfile.photoURL,
          isDemo: true,
        });
        setProfile(demoProfile);
        setViewModeState(readStoredViewMode());
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    };

    if (!isFirebaseConfigured) {
      hydrateDemoIfPresent();
      return () => {
        active = false;
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      hydrateDemoIfPresent();
      return () => {
        active = false;
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        hydrateDemoIfPresent();
        return;
      }

      const summary: AuthUserSummary = {
        uid: firebaseUser.uid,
        displayName: sanitizeDisplayName(
          firebaseUser.displayName || "",
          firebaseUser.email || undefined
        ),
        email: firebaseUser.email || "",
        photoURL: sanitizeHttpUrl(firebaseUser.photoURL),
        isDemo: false,
      };

      setUser(summary);
      setAuthError(null);

      const db = getFirebaseDb();
      if (!db) {
        setProfile(null);
        setModalMode("onboarding");
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db, "users", firebaseUser.uid));
        if (!active) return;

        if (snap.exists()) {
          const loaded = hydrateFirestoreProfile(
            firebaseUser.uid,
            snap.data() as Record<string, unknown>,
            summary
          );
          setProfile(loaded);
          setViewModeState(readStoredViewMode());
          setModalMode((prev) => (prev === "login" ? "closed" : prev));
        } else {
          setProfile(null);
          setModalMode("onboarding");
        }
      } catch {
        if (!active) return;
        setProfile(null);
        setAuthError(
          "Se inició sesión con Google, pero no se pudo leer tu perfil en Firestore. Puedes completar tu configuración o probar el modo Demostración."
        );
        setModalMode("onboarding");
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const openLoginModal = useCallback(() => {
    setAuthError(null);
    setModalMode("login");
  }, []);

  const openOnboardingModal = useCallback(() => {
    setAuthError(null);
    setModalMode("onboarding");
  }, []);

  const closeModal = useCallback(() => {
    setAuthError(null);
    setModalMode("closed");
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);

    if (!isFirebaseConfigured) {
      setAuthError(
        "Firebase Auth no está configurado en este entorno. Usa «Entrar en modo Demostración (sin Google)» para probar toda la experiencia personalizada."
      );
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthError(
        "No se pudo inicializar Firebase Auth. Usa «Entrar en modo Demostración (sin Google)» para continuar."
      );
      return;
    }

    try {
      await signInWithPopup(auth, getGoogleProvider());
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    }
  }, []);

  const startDemoSession = useCallback((name?: string) => {
    setAuthError(null);
    const displayName = sanitizeDisplayName(name || "Usuario Demo");
    const demoUser: AuthUserSummary = {
      uid: "demo-estudiante-grd",
      displayName,
      email: "demo.estudiante@apocuna.pe",
      isDemo: true,
    };
    setUser(demoUser);
    setModalMode("onboarding");
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    persistViewMode(mode);
  }, []);

  const toggleViewMode = useCallback(() => {
    if (profile && profile.privacidad_aceptada) {
      setViewModeState((prev) => {
        const next: ViewMode = prev === "personalized" ? "base" : "personalized";
        persistViewMode(next);
        return next;
      });
      return;
    }

    if (user) {
      setAuthError(null);
      setModalMode("onboarding");
    } else {
      setAuthError(null);
      setModalMode("login");
    }
  }, [profile, user]);

  const saveOnboardingProfile = useCallback(
    async (draft: {
      displayName: string;
      perfil?: PerfilRol;
      subEnfoqueLabel?: string;
      intereses: UserIntereses;
      tema: TemaPreferido;
      frecuencia_resumen: FrecuenciaResumen;
      privacidad_aceptada: boolean;
    }) => {
      if (!user) {
        throw new Error("Debes iniciar sesión o activar el modo Demostración primero.");
      }
      if (!draft.privacidad_aceptada) {
        throw new Error(
          "Debes aceptar el consentimiento de privacidad (Ley N° 29733) para guardar tu perfil."
        );
      }

      const cleanName = sanitizeDisplayName(draft.displayName, user.email);
      const cleanPerfil: PerfilRol =
        draft.perfil && ALLOWED_PERFILES.has(draft.perfil)
          ? draft.perfil
          : profile?.perfil || GRD_DEMO_PRESET.perfil;
      const cleanIntereses = sanitizeIntereses(draft.intereses);
      const cleanAreaLabel =
        draft.subEnfoqueLabel?.trim() || getAreaSummaryLabel(cleanIntereses);
      const cleanTema: TemaPreferido = ALLOWED_TEMAS.has(draft.tema)
        ? draft.tema
        : "auto";
      const cleanFrecuencia: FrecuenciaResumen = ALLOWED_FRECUENCIAS.has(
        draft.frecuencia_resumen
      )
        ? draft.frecuencia_resumen
        : "semanal";
      const cleanPhotoUrl = sanitizeHttpUrl(user.photoURL);

      if (user.isDemo) {
        const nowIso = new Date().toISOString();
        const nextDemoProfile: UserProfile = {
          uid: user.uid,
          displayName: cleanName,
          email: user.email,
          ...(cleanPhotoUrl ? { photoURL: cleanPhotoUrl } : {}),
          perfil: cleanPerfil,
          intereses: cleanIntereses,
          tema: cleanTema,
          frecuencia_resumen: cleanFrecuencia,
          privacidad_aceptada: true,
          isDemo: true,
          subEnfoqueLabel: cleanAreaLabel,
          createdAt: profile?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };

        writeDemoProfileToStorage(nextDemoProfile);
        setUser((prev) => (prev ? { ...prev, displayName: cleanName } : prev));
        setProfile(nextDemoProfile);
        syncThemeToDomAndStorage(cleanTema);
        setViewModeState("personalized");
        persistViewMode("personalized");
        setModalMode("closed");
        return;
      }

      const db = getFirebaseDb();
      if (!db) {
        throw new Error("Firestore no está disponible en este entorno.");
      }

      const userRef = doc(db, "users", user.uid);
      const existingSnap = await getDoc(userRef);

      if (existingSnap.exists()) {
        // Strict firestore.rules allowlist: never touch immutable uid/createdAt, never send isDemo/subEnfoqueLabel
        const updatePayload: UpdateData<DocumentData> = {
          displayName: cleanName,
          perfil: cleanPerfil,
          intereses: cleanIntereses,
          tema: cleanTema,
          frecuencia_resumen: cleanFrecuencia,
          privacidad_aceptada: true,
          updatedAt: serverTimestamp(),
        };
        if (cleanPhotoUrl) {
          updatePayload.photoURL = cleanPhotoUrl;
        }
        await updateDoc(userRef, updatePayload);
      } else {
        // Strict firestore.rules allowlist on create
        const createPayload: WithFieldValue<DocumentData> = {
          uid: user.uid,
          displayName: cleanName,
          email: user.email,
          perfil: cleanPerfil,
          intereses: cleanIntereses,
          tema: cleanTema,
          frecuencia_resumen: cleanFrecuencia,
          privacidad_aceptada: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanPhotoUrl) {
          createPayload.photoURL = cleanPhotoUrl;
        }
        await setDoc(userRef, createPayload);
      }

      const nextProfile: UserProfile = {
        uid: user.uid,
        displayName: cleanName,
        email: user.email,
        ...(cleanPhotoUrl ? { photoURL: cleanPhotoUrl } : {}),
        perfil: cleanPerfil,
        intereses: cleanIntereses,
        tema: cleanTema,
        frecuencia_resumen: cleanFrecuencia,
        privacidad_aceptada: true,
        isDemo: false,
        subEnfoqueLabel: cleanAreaLabel,
        createdAt: profile?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setUser((prev) => (prev ? { ...prev, displayName: cleanName } : prev));
      setProfile(nextProfile);
      syncThemeToDomAndStorage(cleanTema);
      setViewModeState("personalized");
      persistViewMode("personalized");
      setModalMode("closed");
    },
    [profile?.createdAt, user]
  );

  const updateIntereses = useCallback(
    async (intereses: UserIntereses) => {
      if (!user || !profile) {
        throw new Error("No existe un perfil activo para actualizar.");
      }

      const cleanIntereses = sanitizeIntereses(intereses);

      if (user.isDemo) {
        const updatedDemo: UserProfile = {
          ...profile,
          intereses: cleanIntereses,
          updatedAt: new Date().toISOString(),
        };
        writeDemoProfileToStorage(updatedDemo);
        setProfile(updatedDemo);
        return;
      }

      const db = getFirebaseDb();
      if (!db) {
        throw new Error("Firestore no está disponible en este entorno.");
      }

      await updateDoc(doc(db, "users", user.uid), {
        intereses: cleanIntereses,
        updatedAt: serverTimestamp(),
      });

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              intereses: cleanIntereses,
              updatedAt: new Date().toISOString(),
            }
          : prev
      );
    },
    [profile, user]
  );

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!user || user.isDemo || !isFirebaseConfigured) return null;
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, [user]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    if (user?.isDemo) {
      clearDemoProfileFromStorage();
    } else {
      const auth = getFirebaseAuth();
      if (auth) {
        await signOut(auth);
      }
    }
    try {
      localStorage.removeItem(VIEW_MODE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setProfile(null);
    setViewModeState("base");
    setModalMode("closed");
  }, [user?.isDemo]);

  const deleteAccountData = useCallback(async () => {
    setAuthError(null);
    if (!user) return;

    if (user.isDemo) {
      clearDemoProfileFromStorage();
    } else {
      const db = getFirebaseDb();
      if (db) {
        await deleteDoc(doc(db, "users", user.uid));
      }
      const auth = getFirebaseAuth();
      if (auth) {
        await signOut(auth);
      }
    }

    try {
      localStorage.removeItem(VIEW_MODE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setProfile(null);
    setViewModeState("base");
    setModalMode("closed");
  }, [user]);

  const isPersonalizedActive = Boolean(
    profile && profile.privacidad_aceptada && viewMode === "personalized"
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      authError,
      viewMode,
      isPersonalizedActive,
      modalMode,
      openLoginModal,
      openOnboardingModal,
      closeModal,
      signInWithGoogle,
      startDemoSession,
      saveOnboardingProfile,
      updateIntereses,
      setViewMode,
      toggleViewMode,
      getIdToken,
      signOutUser,
      deleteAccountData,
    }),
    [
      user,
      profile,
      loading,
      authError,
      viewMode,
      isPersonalizedActive,
      modalMode,
      openLoginModal,
      openOnboardingModal,
      closeModal,
      signInWithGoogle,
      startDemoSession,
      saveOnboardingProfile,
      updateIntereses,
      setViewMode,
      toggleViewMode,
      getIdToken,
      signOutUser,
      deleteAccountData,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe utilizarse dentro de <AuthProvider>.");
  }
  return ctx;
}
