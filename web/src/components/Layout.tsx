import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  Home,
  Search,
  Landmark,
  Waves,
  BookOpen,
  GraduationCap,
  Info,
  Menu,
  X,
  BookMarked,
  ExternalLink,
} from "lucide-react";
import type { ApocunaBundle, ThemeMode } from "../types/apocuna";
import { PERU_ACRONYMS, searchApocunaGlobal, type SearchHit } from "../lib/searchEngine";

interface LayoutProps {
  bundle: ApocunaBundle;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  children: React.ReactNode;
}

const QUICK_SEARCH_CHIPS = [
  "LOPE",
  "CEPLAN",
  "Lluvias FEN",
  "Brecha educativa",
  "Gasto público",
  "Pobreza",
];

const NAV_ITEMS = [
  { to: "/", label: "Inicio", icon: Home },
  { to: "/normas", label: "Rastrea la Norma", icon: Search },
  { to: "/datos", label: "Políticas y Datos", icon: Landmark },
  { to: "/fen", label: "Monitoreo El Niño", icon: Waves },
  { to: "/biblioteca", label: "Biblioteca y Revistas", icon: BookOpen },
  { to: "/escuela", label: "Escuela y Becas", icon: GraduationCap },
  { to: "/sobre", label: "Sobre Apocuna", icon: Info },
];

export const Layout: React.FC<LayoutProps> = ({
  bundle,
  theme,
  onChangeTheme,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hits = useMemo(() => {
    if (!query.trim()) return [];
    return searchApocunaGlobal(bundle, query, 24);
  }, [bundle, query]);

  const directHits = useMemo(
    () => hits.filter((h) => h.matchType === "directo"),
    [hits]
  );
  const associatedHits = useMemo(
    () => hits.filter((h) => h.matchType === "asociado"),
    [hits]
  );

  const counts = bundle.meta?.counts || {};
  const oportunidadesTotal =
    (counts.cursos || 0) + (counts.becas || 0) + (counts.eventos || 0);

  const handleClearSearch = () => {
    setQuery("");
    setSearchOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(true);
  };

  const handlePickSuggestion = (chip: string) => {
    setQuery(chip);
    setSearchOpen(true);
    searchInputRef.current?.focus();
  };

  const handleSelectHit = (to: string) => {
    setQuery("");
    setSearchOpen(false);
    navigate(to);
  };

  const renderHitRow = (hit: SearchHit) => (
    <div
      key={hit.id}
      className="search-hit-row"
      onClick={() => handleSelectHit(hit.to)}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.24rem" }}>
          <span className="badge badge-blue">{hit.module}</span>
          <span className="badge">{hit.badge}</span>
          <span
            className={`badge ${
              hit.matchType === "directo" ? "badge-directo" : "badge-asociado"
            }`}
          >
            {hit.matchType === "directo" ? "Directo" : "Asociado"}
          </span>
        </div>
        <strong style={{ color: "var(--text-title)", display: "block" }}>
          {hit.title}
        </strong>
        <span style={{ fontSize: "0.82rem", color: "var(--text-muted)", display: "block" }}>
          {hit.subtitle}
        </span>
        {hit.matchReason && (
          <div className="search-match-reason">{hit.matchReason}</div>
        )}
      </div>
      {hit.externalUrl && (
        <a
          href={hit.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="btn-secondary"
          style={{ padding: "0.28rem 0.5rem", fontSize: "0.75rem", flexShrink: 0 }}
        >
          <ExternalLink size={13} />
        </a>
      )}
    </div>
  );

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop ${drawerOpen ? "open" : ""}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`app-sidebar ${drawerOpen ? "open" : ""}`}>
        <div className="sidebar-brand-box">
          <div className="sidebar-brand-row">
            <img
              src="/assets/apocuna_logo.svg"
              alt="Logo Apocuna Hub"
              className="sidebar-logo"
            />
            <div>
              <div className="sidebar-brand-title">APOCUNA HUB.</div>
              <div className="sidebar-brand-sub">EVIDENCIA, DATOS &amp; GOBERNANZA</div>
            </div>
          </div>
          <div className="kene-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>

        <div>
          <div className="theme-label">🎨 MODO DE APARIENCIA</div>
          <div className="theme-segmented" role="group" aria-label="Modo de apariencia">
            <button
              type="button"
              className={`theme-btn ${theme === "auto" ? "active" : ""}`}
              onClick={() => onChangeTheme("auto")}
            >
              💻 Auto
            </button>
            <button
              type="button"
              className={`theme-btn ${theme === "dark" ? "active" : ""}`}
              onClick={() => onChangeTheme("dark")}
            >
              🌙 Oscuro
            </button>
            <button
              type="button"
              className={`theme-btn ${theme === "light" ? "active" : ""}`}
              onClick={() => onChangeTheme("light")}
            >
              ☀️ Claro
            </button>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-telemetry">
          <div className="telemetry-head">
            <span className="dot-live" />
            <span>RADAR AUTOMATIZADO</span>
          </div>
          <div className="telemetry-grid">
            <div>
              <strong>{counts.fuentes || 0}</strong>
              <span>Fuentes</span>
            </div>
            <div>
              <strong>{counts.noticias || 0}</strong>
              <span>Noticias</span>
            </div>
            <div>
              <strong>{oportunidadesTotal}</strong>
              <span>Recursos</span>
            </div>
          </div>
          <div className="telemetry-foot">
            <span>Sync: {bundle.meta?.last_sync || "Al día"}</span>
            <span>{bundle._source === "firestore" ? "🔥 Firestore" : "📦 Local"}</span>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar-sticky">
          <div className="topbar-inner">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Abrir menú"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <Menu size={19} />
            </button>

            <div className="search-box-wrap" ref={searchWrapRef}>
              <form className="search-input-row" onSubmit={handleSearchSubmit}>
                <Search size={17} style={{ marginLeft: "0.7rem", opacity: 0.7, flexShrink: 0 }} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchOpen(false);
                  }}
                  placeholder="Buscar por tema, problema público o sigla (ej. LOPE, CEPLAN, lluvias, pobreza)..."
                  aria-label="Buscador global de Apocuna Hub"
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={handleClearSearch}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={14} /> Limpiar
                  </button>
                )}
                <button
                  type="submit"
                  className="search-submit-btn"
                  aria-label="Buscar"
                >
                  Buscar
                </button>
              </form>

              {searchOpen && (
                <div className="search-results-dropdown" role="region" aria-label="Resultados">
                  {!query.trim() ? (
                    <div className="search-suggestions-panel">
                      <div className="search-suggestions-title">
                        Consultas rápidas y búsquedas asociativas
                      </div>
                      <p className="search-suggestions-hint">
                        Busca siglas, problemas públicos o conceptos (soporta plurales y errores tipográficos).
                      </p>
                      <div className="search-chips-row">
                        {QUICK_SEARCH_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className="search-suggestion-chip"
                            onClick={() => handlePickSuggestion(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : hits.length === 0 ? (
                    <div className="search-suggestions-panel">
                      <div style={{ color: "var(--text-muted)", marginBottom: "0.65rem" }}>
                        No se encontraron coincidencias directas ni asociadas para «{query}». Prueba con:
                      </div>
                      <div className="search-chips-row">
                        {QUICK_SEARCH_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className="search-suggestion-chip"
                            onClick={() => handlePickSuggestion(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      {directHits.length > 0 && (
                        <div className="search-group-section">
                          <div className="search-group-header">
                            <span>Coincidencias directas</span>
                            <span>{directHits.length}</span>
                          </div>
                          {directHits.map(renderHitRow)}
                        </div>
                      )}
                      {associatedHits.length > 0 && (
                        <div className="search-group-section">
                          <div className="search-group-header search-group-header--asociado">
                            <span>Recursos temáticamente asociados</span>
                            <span>{associatedHits.length}</span>
                          </div>
                          {associatedHits.map(renderHitRow)}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="glossary-toggle-btn"
              onClick={() => setGlossaryOpen((v) => !v)}
              title="Glosario de Siglas (CEPLAN, LOPE, SIAF, FEN)"
            >
              <BookMarked size={15} style={{ verticalAlign: "-2px", marginRight: "4px" }} />
              Siglas
            </button>
          </div>

          {glossaryOpen && (
            <div className="glossary-drawer">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "var(--text-title)" }}>
                  📖 Diccionario Rápido de Siglas del Estado y Datos Públicos
                </strong>
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => setGlossaryOpen(false)}
                >
                  Cerrar ✕
                </button>
              </div>
              <div className="glossary-grid">
                {PERU_ACRONYMS.map((item) => (
                  <Link
                    key={item.sigla}
                    to={item.ruta}
                    className="glossary-chip-card"
                    onClick={() => setGlossaryOpen(false)}
                  >
                    <span className="badge badge-gold">{item.sigla}</span>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", marginTop: "0.3rem" }}>
                      {item.nombre}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.18rem" }}>
                      {item.definicion}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </header>

        <main className="page-container">{children}</main>
      </div>
    </div>
  );
};
