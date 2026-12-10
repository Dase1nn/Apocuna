import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  ExternalLink,
  GraduationCap,
  Home,
  Info,
  Landmark,
  Menu,
  Monitor,
  Moon,
  Scale,
  Search,
  Sun,
  Waves,
  X,
} from "lucide-react";
import type { ApocunaBundle, ThemeMode } from "../types/apocuna";
import {
  PERU_ACRONYMS,
  normalizeText,
  searchApocunaGlobal,
  type SearchHit,
} from "../lib/searchEngine";
import { formatSyncTimestamp } from "../lib/formatters";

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

const NAV_OBSERVATORIO = [
  { to: "/", label: "Inicio", icon: Home, prefixes: ["/"] },
  { to: "/normas", label: "Rastrea la Norma", icon: Scale, prefixes: ["/normas", "/norma/"] },
  { to: "/datos", label: "Políticas y Datos", icon: Landmark, prefixes: ["/datos", "/ficha/"] },
  { to: "/fen", label: "Monitoreo El Niño", icon: Waves, prefixes: ["/fen"] },
];

const NAV_CONOCIMIENTO = [
  {
    to: "/biblioteca",
    label: "Biblioteca y Ensayos",
    icon: BookOpen,
    prefixes: ["/biblioteca", "/nota/"],
  },
  { to: "/escuela", label: "Escuela y Becas", icon: GraduationCap, prefixes: ["/escuela"] },
];

function isRouteActive(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => (p === "/" ? pathname === "/" : pathname.startsWith(p)));
}

function shouldShowSecondaryBadge(hit: SearchHit): boolean {
  const m = normalizeText(hit.module);
  const b = normalizeText(hit.badge);
  if (!b) return false;
  if (m === b || m.includes(b) || b.includes(m)) return false;
  return true;
}

export const Layout: React.FC<LayoutProps> = ({
  bundle,
  theme,
  onChangeTheme,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryQuery, setGlossaryQuery] = useState("");

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const glossaryTriggerRef = useRef<HTMLButtonElement>(null);
  const glossaryInputRef = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlossaryOpen(false);
        setSearchOpen(true);
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (!inEditable && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setGlossaryOpen(false);
        setSearchOpen(true);
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === "Escape") {
        if (glossaryOpen) {
          setGlossaryOpen(false);
          glossaryTriggerRef.current?.focus();
        } else if (drawerOpen) {
          setDrawerOpen(false);
          menuTriggerRef.current?.focus();
        } else if (searchOpen) {
          setSearchOpen(false);
        }
      }
    };
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, [glossaryOpen, drawerOpen, searchOpen]);

  useEffect(() => {
    if (glossaryOpen) {
      window.setTimeout(() => glossaryInputRef.current?.focus(), 20);
    }
  }, [glossaryOpen]);

  useEffect(() => {
    if (drawerOpen || glossaryOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [drawerOpen, glossaryOpen]);

  const hits = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchApocunaGlobal(bundle, deferredQuery, 20);
  }, [bundle, deferredQuery]);

  const directHits = useMemo(
    () => hits.filter((h) => h.matchType === "directo"),
    [hits]
  );
  const associatedHits = useMemo(
    () => hits.filter((h) => h.matchType === "asociado"),
    [hits]
  );

  const orderedHits = useMemo(
    () => [...directHits, ...associatedHits],
    [directHits, associatedHits]
  );

  useEffect(() => {
    setActiveIndex(-1);
  }, [deferredQuery]);

  const filteredAcronyms = useMemo(() => {
    const qNorm = normalizeText(glossaryQuery);
    if (!qNorm) return PERU_ACRONYMS;
    return PERU_ACRONYMS.filter((item) =>
      normalizeText(`${item.sigla} ${item.nombre} ${item.definicion}`).includes(qNorm)
    );
  }, [glossaryQuery]);

  const syncLabel = formatSyncTimestamp(bundle.meta?.last_sync);

  const handleClearSearch = () => {
    setQuery("");
    setActiveIndex(-1);
    searchInputRef.current?.focus();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && orderedHits[activeIndex]) {
      handleSelectHit(orderedHits[activeIndex].to);
      return;
    }
    if (orderedHits.length === 1) {
      handleSelectHit(orderedHits[0].to);
      return;
    }
    setSearchOpen(true);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchOpen) {
      if (e.key === "ArrowDown") {
        setSearchOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      if (orderedHits.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % orderedHits.length);
      }
    } else if (e.key === "ArrowUp") {
      if (orderedHits.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? orderedHits.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter" && activeIndex >= 0 && orderedHits[activeIndex]) {
      e.preventDefault();
      handleSelectHit(orderedHits[activeIndex].to);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      setSearchOpen(false);
    }
  };

  const handlePickSuggestion = (chip: string) => {
    setQuery(chip);
    setSearchOpen(true);
    setActiveIndex(-1);
    searchInputRef.current?.focus();
  };

  const handleSelectHit = (to: string) => {
    setSearchOpen(false);
    setActiveIndex(-1);
    navigate(to);
  };

  const renderHitRow = (hit: SearchHit, flatIdx: number) => {
    const isHighlighted = flatIdx === activeIndex;
    const showBadge = shouldShowSecondaryBadge(hit);
    return (
      <div
        key={hit.id}
        id={`search-hit-${flatIdx}`}
        role="option"
        aria-selected={isHighlighted}
        className={`search-hit-item ${isHighlighted ? "highlighted" : ""}`}
        onMouseEnter={() => setActiveIndex(flatIdx)}
      >
        <button
          type="button"
          className="search-hit-main"
          onClick={() => handleSelectHit(hit.to)}
        >
          <div className="search-hit-meta">
            <span className="badge badge-blue">{hit.module}</span>
            {showBadge && <span className="badge">{hit.badge}</span>}
            {hit.matchType === "asociado" && (
              <span className="badge badge-gold">Asociado</span>
            )}
          </div>
          <span className="search-hit-title">{hit.title}</span>
          {hit.subtitle && <span className="search-hit-sub">{hit.subtitle}</span>}
          {hit.matchReason && <div className="search-match-reason">{hit.matchReason}</div>}
        </button>

        {hit.externalUrl && (
          <a
            href={hit.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="search-hit-ext"
            aria-label={`Abrir ${hit.title} en nueva pestaña`}
            title="Abrir fuente oficial en nueva pestaña"
          >
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <div
        className={`mobile-backdrop ${drawerOpen ? "open" : ""}`}
        onClick={() => {
          setDrawerOpen(false);
          menuTriggerRef.current?.focus();
        }}
        aria-hidden="true"
      />

      <aside
        id="primary-sidebar"
        className={`app-sidebar ${drawerOpen ? "open" : ""}`}
        aria-label="Navegación lateral"
      >
        <div className="sidebar-head-row">
          <Link to="/" className="sidebar-brand-link" onClick={() => setDrawerOpen(false)}>
            <img
              src="/assets/apocuna_logo.svg"
              alt="Logo Apocuna Hub"
              width={40}
              height={40}
              className="sidebar-logo"
            />
            <div>
              <div className="sidebar-brand-title">Apocuna Hub</div>
              <div className="sidebar-brand-sub">Evidencia y datos del Perú</div>
            </div>
          </Link>

          <button
            type="button"
            className="drawer-close-btn"
            aria-label="Cerrar menú de navegación"
            onClick={() => {
              setDrawerOpen(false);
              menuTriggerRef.current?.focus();
            }}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="kene-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <div className="nav-group">
            <div className="nav-group-label">Observatorio</div>
            {NAV_OBSERVATORIO.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(location.pathname, item.prefixes);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`nav-item ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="nav-group">
            <div className="nav-group-label">Conocimiento</div>
            {NAV_CONOCIMIENTO.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(location.pathname, item.prefixes);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`nav-item ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/sobre"
            className={`nav-item ${location.pathname.startsWith("/sobre") ? "active" : ""}`}
            aria-current={location.pathname.startsWith("/sobre") ? "page" : undefined}
            onClick={() => setDrawerOpen(false)}
          >
            <Info size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Sobre Apocuna</span>
          </Link>

          <div className="theme-control-wrap">
            <div className="theme-label" id="theme-group-label">
              Apariencia
            </div>
            <div className="theme-segmented" role="group" aria-labelledby="theme-group-label">
              <button
                type="button"
                className={`theme-btn ${theme === "auto" ? "active" : ""}`}
                aria-pressed={theme === "auto"}
                onClick={() => onChangeTheme("auto")}
              >
                <Monitor size={14} aria-hidden="true" />
                <span>Auto</span>
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === "dark" ? "active" : ""}`}
                aria-pressed={theme === "dark"}
                onClick={() => onChangeTheme("dark")}
              >
                <Moon size={14} aria-hidden="true" />
                <span>Oscuro</span>
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === "light" ? "active" : ""}`}
                aria-pressed={theme === "light"}
                onClick={() => onChangeTheme("light")}
              >
                <Sun size={14} aria-hidden="true" />
                <span>Claro</span>
              </button>
            </div>
          </div>

          <div className="sidebar-sync-line">
            <span className="dot-live" aria-hidden="true" />
            <span>Actualizado: {syncLabel}</span>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar-sticky">
          <div className="topbar-inner">
            <button
              ref={menuTriggerRef}
              type="button"
              className="mobile-menu-btn"
              aria-label="Abrir menú de navegación"
              aria-expanded={drawerOpen}
              aria-controls="primary-sidebar"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <Link to="/" className="mobile-brand-mark" aria-label="Apocuna Hub — Inicio">
              <img
                src="/assets/apocuna_logo.svg"
                alt=""
                width={32}
                height={32}
              />
            </Link>

            <div className="search-box-wrap" ref={searchWrapRef}>
              <form className="search-input-row" role="search" onSubmit={handleSearchSubmit}>
                <label htmlFor="global-search-input" className="sr-only">
                  Buscar por tema, norma, microdato o sigla
                </label>
                <span className="search-lead-icon" aria-hidden="true">
                  <Search size={17} strokeWidth={1.75} />
                </span>
                <input
                  id="global-search-input"
                  ref={searchInputRef}
                  type="search"
                  role="combobox"
                  aria-expanded={searchOpen}
                  aria-controls="global-search-listbox"
                  aria-activedescendant={
                    activeIndex >= 0 ? `search-hit-${activeIndex}` : undefined
                  }
                  aria-autocomplete="list"
                  value={query}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Buscar norma, microdato o sigla (LOPE, CEPLAN, pobreza)…"
                />
                {!query && (
                  <kbd className="search-kbd-hint" aria-hidden="true">
                    Ctrl K
                  </kbd>
                )}
                {query && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={handleClearSearch}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={15} aria-hidden="true" />
                    <span className="search-clear-label">Limpiar</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="search-submit-btn"
                  aria-label="Ejecutar búsqueda"
                >
                  <Search size={15} aria-hidden="true" />
                  <span className="search-submit-label">Buscar</span>
                </button>
              </form>

              <div className="sr-only" aria-live="polite">
                {searchOpen && deferredQuery.trim()
                  ? orderedHits.length > 0
                    ? `${orderedHits.length} resultados para ${deferredQuery}`
                    : `Sin resultados para ${deferredQuery}`
                  : ""}
              </div>

              {searchOpen && (
                <div
                  id="global-search-listbox"
                  className="search-results-dropdown"
                  role="listbox"
                  aria-label="Resultados de búsqueda global"
                >
                  {!deferredQuery.trim() ? (
                    <div className="search-suggestions-panel">
                      <div className="search-suggestions-title">
                        Consultas rápidas y búsquedas asociativas
                      </div>
                      <p className="search-suggestions-hint">
                        Busca siglas, problemas públicos o conceptos; reconoce plurales y errores
                        tipográficos.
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
                  ) : orderedHits.length === 0 ? (
                    <div className="search-suggestions-panel">
                      <p className="search-suggestions-hint">
                        No encontramos coincidencias directas ni asociadas para «{deferredQuery}».
                        Prueba con uno de estos temas:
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
                  ) : (
                    <>
                      {directHits.length > 0 && (
                        <div>
                          <div className="search-group-header">
                            <span>Coincidencias directas</span>
                            <span>{directHits.length}</span>
                          </div>
                          {directHits.map((hit, idx) => renderHitRow(hit, idx))}
                        </div>
                      )}
                      {associatedHits.length > 0 && (
                        <div>
                          <div className="search-group-header search-group-header--asociado">
                            <span>Recursos temáticamente asociados</span>
                            <span>{associatedHits.length}</span>
                          </div>
                          {associatedHits.map((hit, idx) =>
                            renderHitRow(hit, directHits.length + idx)
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              ref={glossaryTriggerRef}
              type="button"
              className="glossary-toggle-btn"
              onClick={() => setGlossaryOpen((v) => !v)}
              aria-expanded={glossaryOpen}
              aria-haspopup="dialog"
              aria-label="Abrir diccionario de siglas del Estado"
              title="Diccionario de siglas (CEPLAN, LOPE, SIAF, FEN)"
            >
              <BookMarked size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="glossary-btn-label">Siglas</span>
            </button>
          </div>
        </header>

        <main id="main-content" className="page-container" tabIndex={-1}>
          {children}
        </main>

        <footer className="app-footer">
          <div className="app-footer-inner">
            <span>
              <strong>Apocuna Hub</strong> · Apocunoso v3 · Observatorio abierto de políticas
              públicas y datos del Perú · Actualizado: {syncLabel}
            </span>
            <div className="footer-links">
              <Link to="/normas">Rastrea la Norma</Link>
              <Link to="/datos">Políticas y Datos</Link>
              <Link to="/biblioteca">Biblioteca</Link>
              <Link to="/sobre">Sobre Apocuna</Link>
            </div>
          </div>
        </footer>
      </div>

      {glossaryOpen && (
        <div
          className="glossary-backdrop"
          onClick={() => {
            setGlossaryOpen(false);
            glossaryTriggerRef.current?.focus();
          }}
        >
          <div
            className="glossary-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="glossary-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glossary-modal-head">
              <h2 id="glossary-modal-title" className="glossary-modal-title">
                Diccionario de siglas del Estado y datos públicos
              </h2>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setGlossaryOpen(false);
                  glossaryTriggerRef.current?.focus();
                }}
              >
                <X size={15} aria-hidden="true" />
                Cerrar
              </button>
            </div>

            <div className="glossary-filter-bar">
              <label htmlFor="glossary-search-input" className="sr-only">
                Filtrar siglas del Estado
              </label>
              <input
                id="glossary-search-input"
                ref={glossaryInputRef}
                type="search"
                className="input-field"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Filtrar sigla o entidad (ej. CEPLAN, LOPE, SIAF, PP 0068, ENAHO)…"
              />
            </div>

            <div className="glossary-scroll">
              {filteredAcronyms.length === 0 ? (
                <p className="section-sub">
                  No encontramos siglas que coincidan con «{glossaryQuery}».
                </p>
              ) : (
                <div className="glossary-grid">
                  {filteredAcronyms.map((item) => (
                    <Link
                      key={item.sigla}
                      to={item.ruta}
                      className="glossary-chip-card"
                      onClick={() => setGlossaryOpen(false)}
                    >
                      <span className="badge badge-gold badge-mono">{item.sigla}</span>
                      <div className="glossary-chip-name">{item.nombre}</div>
                      <div className="glossary-chip-def">{item.definicion}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
