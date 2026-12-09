import React, { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { loadApocunaBundle } from "./lib/dataService";
import type { ApocunaBundle, ThemeMode } from "./types/apocuna";
import { HomePage } from "./pages/HomePage";
import { NormasPage } from "./pages/NormasPage";
import { NormaDetailPage } from "./pages/NormaDetailPage";
import { DatosPage } from "./pages/DatosPage";
import { FichaDetailPage } from "./pages/FichaDetailPage";
import { FenPage } from "./pages/FenPage";
import { BibliotecaPage } from "./pages/BibliotecaPage";
import { NotaDetailPage } from "./pages/NotaDetailPage";
import { EscuelaPage } from "./pages/EscuelaPage";
import { SobrePage } from "./pages/SobrePage";

const THEME_STORAGE_KEY = "apocuna_theme_mode";

export const App: React.FC = () => {
  const [bundle, setBundle] = useState<ApocunaBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" || saved === "auto" ? saved : "auto";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    loadApocunaBundle((liveBundle) => setBundle(liveBundle))
      .then((data) => setBundle(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Error cargando datos."));
  }, []);

  if (error) {
    return (
      <div className="page-container">
        <div className="apoc-card">
          <h2 className="card-title">No se pudo cargar Apocuna Hub</h2>
          <p className="card-desc">{error}</p>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="page-container" style={{ paddingTop: "3rem" }}>
        <div className="apoc-card card-accent-blue">
          <div className="kene-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <h2 className="card-title" style={{ marginTop: "0.75rem" }}>
            Cargando Apocuna Hub...
          </h2>
          <p className="card-desc">Conectando catálogo verificado y feeds institucionales.</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Layout bundle={bundle} theme={theme} onChangeTheme={setTheme}>
        <Routes>
          <Route path="/" element={<HomePage bundle={bundle} />} />
          <Route path="/normas" element={<NormasPage bundle={bundle} />} />
          <Route path="/norma/:id" element={<NormaDetailPage bundle={bundle} />} />
          <Route path="/datos" element={<DatosPage bundle={bundle} />} />
          <Route path="/ficha/:id" element={<FichaDetailPage bundle={bundle} />} />
          <Route path="/fen" element={<FenPage bundle={bundle} />} />
          <Route path="/biblioteca" element={<BibliotecaPage bundle={bundle} />} />
          <Route path="/nota/:id" element={<NotaDetailPage bundle={bundle} />} />
          <Route path="/escuela" element={<EscuelaPage bundle={bundle} />} />
          <Route path="/sobre" element={<SobrePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
};

export default App;
