import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { Layout } from "./components/Layout";
import { ApocunaCubeLoader } from "./components/ApocunaCubeLoader";
import { AuthOnboardingModal } from "./components/AuthOnboardingModal";
import { AuthProvider } from "./context/AuthContext";
import { BookmarksProvider } from "./context/BookmarksContext";
import { loadApocunaBundle } from "./lib/dataService";
import type { ApocunaBundle, ThemeMode } from "./types/apocuna";
import { HomePage } from "./pages/HomePage";

const NormasPage = lazy(() =>
  import("./pages/NormasPage").then((m) => ({ default: m.NormasPage }))
);
const NormaDetailPage = lazy(() =>
  import("./pages/NormaDetailPage").then((m) => ({ default: m.NormaDetailPage }))
);
const DatosPage = lazy(() =>
  import("./pages/DatosPage").then((m) => ({ default: m.DatosPage }))
);
const FichaDetailPage = lazy(() =>
  import("./pages/FichaDetailPage").then((m) => ({ default: m.FichaDetailPage }))
);
const FenPage = lazy(() =>
  import("./pages/FenPage").then((m) => ({ default: m.FenPage }))
);
const ObservatoriosHubPage = lazy(() =>
  import("./pages/ObservatoriosHubPage").then((m) => ({ default: m.ObservatoriosHubPage }))
);
const ObservatorioPage = lazy(() =>
  import("./pages/ObservatorioPage").then((m) => ({ default: m.ObservatorioPage }))
);
const BibliotecaPage = lazy(() =>
  import("./pages/BibliotecaPage").then((m) => ({ default: m.BibliotecaPage }))
);
const NotaDetailPage = lazy(() =>
  import("./pages/NotaDetailPage").then((m) => ({ default: m.NotaDetailPage }))
);
const EscuelaPage = lazy(() =>
  import("./pages/EscuelaPage").then((m) => ({ default: m.EscuelaPage }))
);
const SistemaDetailPage = lazy(() =>
  import("./pages/SistemaDetailPage").then((m) => ({ default: m.SistemaDetailPage }))
);
const SobrePage = lazy(() =>
  import("./pages/SobrePage").then((m) => ({ default: m.SobrePage }))
);
const CuentaPage = lazy(() =>
  import("./pages/CuentaPage").then((m) => ({ default: m.CuentaPage }))
);
const AsistentePage = lazy(() =>
  import("./pages/AsistentePage").then((m) => ({ default: m.AsistentePage }))
);
const GuardadosPage = lazy(() =>
  import("./pages/GuardadosPage").then((m) => ({ default: m.GuardadosPage }))
);

const THEME_STORAGE_KEY = "apocuna_theme_mode";

function resolveEffectiveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "dark" || mode === "light") return mode;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

const RouteFallback: React.FC = () => (
  <ApocunaCubeLoader compact message="Cargando módulo…" />
);

type SplashPhase = "loading" | "exiting" | "done";

export const App: React.FC = () => {
  const [bundle, setBundle] = useState<ApocunaBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [minDelayDone, setMinDelayDone] = useState<boolean>(() => prefersReducedMotion());
  const [splashPhase, setSplashPhase] = useState<SplashPhase>("loading");
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" || saved === "auto" ? saved : "auto";
  });

  useEffect(() => {
    const apply = () => {
      const resolved = resolveEffectiveTheme(theme);
      document.documentElement.setAttribute("data-theme", theme);
      document.documentElement.setAttribute("data-resolved-theme", resolved);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", resolved === "dark" ? "#121614" : "#FAF7E9");
    };

    apply();
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    if (theme !== "auto" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => apply();
    mql.addEventListener("change", listener);
    return () => mql.removeEventListener("change", listener);
  }, [theme]);

  useEffect(() => {
    if (minDelayDone) return;
    const timer = window.setTimeout(() => setMinDelayDone(true), 1050);
    return () => window.clearTimeout(timer);
  }, [minDelayDone]);

  useEffect(() => {
    if (bundle && minDelayDone && splashPhase === "loading") {
      setSplashPhase("exiting");
    }
  }, [bundle, minDelayDone, splashPhase]);

  useEffect(() => {
    if (splashPhase !== "exiting") return;
    const exitMs = prefersReducedMotion() ? 160 : 300;
    const timer = window.setTimeout(() => setSplashPhase("done"), exitMs);
    return () => window.clearTimeout(timer);
  }, [splashPhase]);

  const fetchData = useCallback(() => {
    setError(null);
    loadApocunaBundle((liveBundle) => setBundle(liveBundle))
      .then((data) => setBundle(data))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo conectar con el catálogo de Apocuna Hub."
        )
      );
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (error) {
    return (
      <div className="page-container state-screen">
        <div className="panel panel-framed">
          <div className="kene-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="panel-body">
            <h1 className="page-title">No se pudo cargar Apocuna Hub</h1>
            <p className="page-lead">
              Ocurrió un problema al descargar el catálogo verificado ({error}). Verifica tu
              conexión e inténtalo nuevamente.
            </p>
            <div className="action-row">
              <button type="button" className="btn-primary" onClick={fetchData}>
                <RotateCcw size={15} aria-hidden="true" />
                Reintentar carga
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {bundle && (
        <BrowserRouter>
          <AuthProvider>
            <BookmarksProvider>
              <Layout
                bundle={bundle}
                theme={theme}
                onChangeTheme={setTheme}
                revealing={splashPhase !== "loading"}
              >
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage bundle={bundle} />} />
                    <Route path="/normas" element={<NormasPage bundle={bundle} />} />
                    <Route path="/norma/:id" element={<NormaDetailPage bundle={bundle} />} />
                    <Route path="/datos" element={<DatosPage bundle={bundle} />} />
                    <Route path="/ficha/:id" element={<FichaDetailPage bundle={bundle} />} />
                    <Route path="/fen" element={<FenPage bundle={bundle} />} />
                    <Route path="/observatorios" element={<ObservatoriosHubPage bundle={bundle} />} />
                    <Route path="/observatorio/:slug" element={<ObservatorioPage bundle={bundle} />} />
                    <Route path="/biblioteca" element={<BibliotecaPage bundle={bundle} />} />
                    <Route path="/nota/:id" element={<NotaDetailPage bundle={bundle} />} />
                    <Route path="/escuela" element={<EscuelaPage bundle={bundle} />} />
                    <Route path="/sistema/:id" element={<SistemaDetailPage bundle={bundle} />} />
                    <Route path="/sobre" element={<SobrePage />} />
                    <Route path="/cuenta" element={<CuentaPage />} />
                    <Route path="/guardados" element={<GuardadosPage bundle={bundle} />} />
                    <Route path="/asistente" element={<AsistentePage bundle={bundle} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </Layout>
              <AuthOnboardingModal />
            </BookmarksProvider>
          </AuthProvider>
        </BrowserRouter>
      )}

      {splashPhase !== "done" && (
        <div aria-hidden={splashPhase === "exiting"}>
          <ApocunaCubeLoader
            fullScreen
            exiting={splashPhase === "exiting"}
            message="Cargando evidencia, normativa y datos públicos…"
          />
        </div>
      )}
    </>
  );
};

export default App;
