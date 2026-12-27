import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flame,
  GraduationCap,
  HeartPulse,
  Home,
  Info,
  Landmark,
  Menu,
  MessageSquareText,
  Microscope,
  Monitor,
  Moon,
  Radar,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Sprout,
  Sun,
  User,
  Vote,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ApocunaBundle, ThemeMode } from "../types/apocuna";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";
import {
  getAreaSummaryLabel,
  getObservatorioSlugsForIntereses,
  type ObservatorioAreaSlug,
} from "../types/user";
import {
  PERU_ACRONYMS,
  getSearchModuleGroup,
  normalizeText,
  searchApocunaGlobal,
  type SearchHit,
  type SearchModuleFilter,
} from "../lib/searchEngine";
import { formatSyncTimestamp } from "../lib/formatters";
import { NovedadesModal } from "./NovedadesModal";

interface LayoutProps {
  bundle: ApocunaBundle;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  revealing?: boolean;
  children: React.ReactNode;
}

const QUICK_SEARCH_CHIPS = [
  "LOPE",
  "CEPLAN",
  "DATA-CRIM",
  "SUSALUD",
  "OEFA",
  "Lluvias FEN",
];

const SEARCH_MODULE_PILLS: { id: SearchModuleFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "normas", label: "Normas" },
  { id: "datos", label: "Datos" },
  { id: "observatorios", label: "Observatorios" },
  { id: "biblioteca", label: "Biblioteca" },
  { id: "escuela", label: "Escuela" },
];

const INITIAL_SEARCH_VISIBLE = 20;

interface NavSubItem {
  to: string;
  label: string;
  matchTab?: string;
  matchHash?: string;
  matchPath?: string;
  isDefault?: boolean;
}

interface NavSectionItem {
  id: string;
  to: string;
  label: string;
  icon: LucideIcon;
  prefixes: string[];
  badge?: string;
  subItems: NavSubItem[];
}

const NAV_OBSERVATORIO: NavSectionItem[] = [
  {
    id: "inicio",
    to: "/",
    label: "Inicio",
    icon: Home,
    prefixes: ["/"],
    subItems: [
      { to: "/#edicion-diaria", label: "Edición diaria · El Peruano", matchHash: "#edicion-diaria", isDefault: true },
      { to: "/#acceso-tarea", label: "Acceso por tarea", matchHash: "#acceso-tarea" },
      { to: "/#radar-noticias", label: "Radar de noticias", matchHash: "#radar-noticias" },
    ],
  },
  {
    id: "normas",
    to: "/normas",
    label: "Rastrea la Norma",
    icon: Scale,
    prefixes: ["/normas", "/norma/"],
    subItems: [
      { to: "/normas?tab=oficial", label: "Normas de El Peruano", matchTab: "oficial", isDefault: true },
      { to: "/normas?tab=prensa", label: "Monitoreo en Prensa", matchTab: "prensa" },
    ],
  },
  {
    id: "datos",
    to: "/datos",
    label: "Políticas y Datos",
    icon: Landmark,
    prefixes: ["/datos", "/ficha/"],
    subItems: [
      { to: "/datos?tab=datos", label: "Datos y Microdatos", matchTab: "datos", isDefault: true },
      { to: "/datos?tab=ceplan", label: "CEPLAN y Evaluaciones", matchTab: "ceplan" },
      { to: "/datos?tab=alertas", label: "Alertas e Informes", matchTab: "alertas" },
    ],
  },
  {
    id: "observatorios",
    to: "/observatorios",
    label: "Observatorios",
    icon: Radar,
    prefixes: ["/observatorios", "/observatorio/", "/fen"],
    subItems: [
      { to: "/fen", label: "El Niño y GRD", matchPath: "/fen" },
      { to: "/observatorio/seguridad", label: "Seguridad Ciudadana", matchPath: "/observatorio/seguridad" },
      { to: "/observatorio/salud", label: "Salud Pública y Sanidad", matchPath: "/observatorio/salud" },
      { to: "/observatorio/conflictividad", label: "Conflictividad y Territorio", matchPath: "/observatorio/conflictividad" },
      { to: "/observatorio/integridad", label: "Integridad y Justicia", matchPath: "/observatorio/integridad" },
      { to: "/observatorio/infraestructura", label: "Infraestructura y Transporte", matchPath: "/observatorio/infraestructura" },
    ],
  },
];

const NAV_CONOCIMIENTO: NavSectionItem[] = [
  {
    id: "biblioteca",
    to: "/biblioteca",
    label: "Biblioteca",
    icon: BookOpen,
    prefixes: ["/biblioteca", "/nota/"],
    subItems: [
      { to: "/biblioteca?tab=notas", label: "Notas y Ensayos", matchTab: "notas", isDefault: true },
      { to: "/biblioteca?tab=revistas", label: "Revistas y Papers", matchTab: "revistas" },
      { to: "/biblioteca?tab=congresos", label: "Congresos y Memorias", matchTab: "congresos" },
    ],
  },
  {
    id: "escuela",
    to: "/escuela",
    label: "Escuela y Becas",
    icon: GraduationCap,
    prefixes: ["/escuela"],
    subItems: [
      { to: "/escuela?tab=cursos", label: "Cursos y Metodología", matchTab: "cursos", isDefault: true },
      { to: "/escuela?tab=sistemas", label: "Sistemas Administrativos", matchTab: "sistemas" },
      { to: "/escuela?tab=becas", label: "Becas y Colegio", matchTab: "becas" },
    ],
  },
  {
    id: "guardados",
    to: "/guardados",
    label: "Guardados",
    icon: Bookmark,
    prefixes: ["/guardados"],
    subItems: [],
  },
  {
    id: "asistente",
    to: "/asistente",
    label: "Asistente IA",
    icon: MessageSquareText,
    prefixes: ["/asistente"],
    badge: "Google",
    subItems: [],
  },
];

const NAV_SOBRE: NavSectionItem = {
  id: "sobre",
  to: "/sobre",
  label: "Sobre Apocuna",
  icon: Info,
  prefixes: ["/sobre"],
  subItems: [
    { to: "/sobre?tab=identidad", label: "Identidad y Propósito", matchTab: "identidad", isDefault: true },
    { to: "/sobre?tab=manual", label: "Manual del Sitio", matchTab: "manual" },
    { to: "/sobre?tab=leyenda", label: "Leyenda de Etiquetas", matchTab: "leyenda" },
  ],
};

const NAV_GRD_MAIN: NavSectionItem[] = [
  {
    id: "inicio",
    to: "/",
    label: "Inicio GRD",
    icon: Home,
    prefixes: ["/"],
    subItems: [
      { to: "/#grd-radar", label: "Radar FEN & GRD en vivo", matchHash: "#grd-radar", isDefault: true },
      { to: "/#grd-normas", label: "Normas y Alertas GRD", matchHash: "#grd-normas" },
      { to: "/#grd-sistemas", label: "Sistemas LOPE clave", matchHash: "#grd-sistemas" },
      { to: "/#grd-datos", label: "Datos Territoriales y Tesis", matchHash: "#grd-datos" },
    ],
  },
  {
    id: "fen",
    to: "/fen",
    label: "El Niño",
    icon: Waves,
    prefixes: ["/fen"],
    badge: "Clave",
    subItems: [
      { to: "/fen?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/fen?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/fen?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  {
    id: "datos",
    to: "/datos",
    label: "Datos y Territorio",
    icon: Landmark,
    prefixes: ["/datos", "/ficha/"],
    subItems: [
      { to: "/datos?tab=datos", label: "Datos y Microdatos", matchTab: "datos", isDefault: true },
      { to: "/datos?tab=ceplan", label: "CEPLAN y Evaluaciones", matchTab: "ceplan" },
      { to: "/datos?tab=alertas", label: "Alertas e Informes", matchTab: "alertas" },
    ],
  },
  {
    id: "normas",
    to: "/normas",
    label: "Normas GRD",
    icon: Scale,
    prefixes: ["/normas", "/norma/"],
    subItems: [
      { to: "/normas?tab=oficial", label: "Normas de El Peruano", matchTab: "oficial", isDefault: true },
      { to: "/normas?tab=prensa", label: "Monitoreo en Prensa", matchTab: "prensa" },
    ],
  },
  {
    id: "escuela",
    to: "/escuela?tab=sistemas",
    label: "Sistemas LOPE",
    icon: GraduationCap,
    prefixes: ["/escuela", "/sistema/"],
    subItems: [
      { to: "/escuela?tab=sistemas", label: "Sistemas LOPE (Vista general)", matchTab: "sistemas", isDefault: true },
      { to: "/sistema/apunte_004", label: "Invierte.pe · Prevención", matchPath: "/sistema/apunte_004" },
      { to: "/sistema/apunte_001", label: "Presupuesto · PP 0068", matchPath: "/sistema/apunte_001" },
      { to: "/sistema/apunte_003", label: "SINAPLAN / CEPLAN", matchPath: "/sistema/apunte_003" },
      { to: "/sistema/apunte_005", label: "Control Gubernamental", matchPath: "/sistema/apunte_005" },
      { to: "/escuela?tab=cursos", label: "Cursos R / Python", matchTab: "cursos" },
    ],
  },
  {
    id: "guardados",
    to: "/guardados",
    label: "Guardados",
    icon: Bookmark,
    prefixes: ["/guardados"],
    subItems: [],
  },
  {
    id: "asistente",
    to: "/asistente",
    label: "Asistente IA",
    icon: MessageSquareText,
    prefixes: ["/asistente"],
    badge: "Google",
    subItems: [],
  },
];

const SIDEBAR_OBS_LABELS: Record<string, string> = {
  fen: "El Niño y GRD",
  seguridad: "Seguridad Ciudadana",
  salud: "Salud Pública y Sanidad",
  conflictividad: "Conflictividad y Territorio",
  integridad: "Integridad y Justicia",
  infraestructura: "Infraestructura y Transporte",
  educacion: "Educación",
  capital_humano: "Capital Humano e I+D",
  electoral: "Electoral",
  democracia: "Calidad Democrática",
  trabajo: "Trabajo e Informalidad",
  agro_alimentaria: "Agro y Alimentación",
};

const SIDEBAR_OBS_PRIORITY = [
  "fen",
  "seguridad",
  "salud",
  "conflictividad",
  "integridad",
  "infraestructura",
  "educacion",
  "capital_humano",
  "electoral",
  "democracia",
  "trabajo",
  "agro_alimentaria",
];

function buildObservatoriosSubItems(
  catalogObs: ApocunaBundle["catalog"]["observatorios"] = []
): NavSubItem[] {
  const bySlug = new Map<string, string>();
  for (const obs of catalogObs) {
    if (obs?.slug) {
      bySlug.set(obs.slug, SIDEBAR_OBS_LABELS[obs.slug] || obs.nombre_corto || obs.slug);
    }
  }

  const ordered: NavSubItem[] = [
    { to: "/fen", label: "El Niño y GRD", matchPath: "/fen" },
  ];
  const seen = new Set<string>(["fen"]);

  for (const slug of SIDEBAR_OBS_PRIORITY) {
    if (slug === "fen") continue;
    const label = bySlug.get(slug);
    if (label) {
      ordered.push({ to: `/observatorio/${slug}`, label, matchPath: `/observatorio/${slug}` });
      seen.add(slug);
    }
  }
  for (const [slug, label] of bySlug.entries()) {
    if (!seen.has(slug)) {
      ordered.push({ to: `/observatorio/${slug}`, label, matchPath: `/observatorio/${slug}` });
      seen.add(slug);
    }
  }

  return ordered;
}

const PERSONALIZED_OBS_NAV: Record<ObservatorioAreaSlug, NavSectionItem> = {
  fen: {
    id: "obs-fen",
    to: "/fen",
    label: "El Niño y GRD",
    icon: Waves,
    prefixes: ["/fen"],
    badge: "Clave",
    subItems: [
      { to: "/fen?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/fen?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/fen?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  seguridad: {
    id: "obs-seguridad",
    to: "/observatorio/seguridad",
    label: "Seguridad",
    icon: ShieldAlert,
    prefixes: ["/observatorio/seguridad"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/seguridad?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/seguridad?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/seguridad?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  salud: {
    id: "obs-salud",
    to: "/observatorio/salud",
    label: "Salud Pública",
    icon: HeartPulse,
    prefixes: ["/observatorio/salud"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/salud?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/salud?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/salud?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  conflictividad: {
    id: "obs-conflictividad",
    to: "/observatorio/conflictividad",
    label: "Conflictividad",
    icon: Flame,
    prefixes: ["/observatorio/conflictividad"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/conflictividad?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/conflictividad?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/conflictividad?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  integridad: {
    id: "obs-integridad",
    to: "/observatorio/integridad",
    label: "Integridad",
    icon: Scale,
    prefixes: ["/observatorio/integridad"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/integridad?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/integridad?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/integridad?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  infraestructura: {
    id: "obs-infraestructura",
    to: "/observatorio/infraestructura",
    label: "Infraestructura",
    icon: Building2,
    prefixes: ["/observatorio/infraestructura"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/infraestructura?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/infraestructura?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/infraestructura?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  educacion: {
    id: "obs-educacion",
    to: "/observatorio/educacion",
    label: "Educación",
    icon: GraduationCap,
    prefixes: ["/observatorio/educacion"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/educacion?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/educacion?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/educacion?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  capital_humano: {
    id: "obs-capital-humano",
    to: "/observatorio/capital_humano",
    label: "Capital Humano",
    icon: Microscope,
    prefixes: ["/observatorio/capital_humano"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/capital_humano?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/capital_humano?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/capital_humano?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  electoral: {
    id: "obs-electoral",
    to: "/observatorio/electoral",
    label: "Electoral",
    icon: Vote,
    prefixes: ["/observatorio/electoral"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/electoral?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/electoral?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/electoral?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  democracia: {
    id: "obs-democracia",
    to: "/observatorio/democracia",
    label: "Democracia",
    icon: Landmark,
    prefixes: ["/observatorio/democracia"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/democracia?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/democracia?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/democracia?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  trabajo: {
    id: "obs-trabajo",
    to: "/observatorio/trabajo",
    label: "Trabajo",
    icon: Briefcase,
    prefixes: ["/observatorio/trabajo"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/trabajo?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/trabajo?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/trabajo?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
  agro_alimentaria: {
    id: "obs-agro-alimentaria",
    to: "/observatorio/agro_alimentaria",
    label: "Agro y Pesca",
    icon: Sprout,
    prefixes: ["/observatorio/agro_alimentaria"],
    badge: "Clave",
    subItems: [
      { to: "/observatorio/agro_alimentaria?tab=visores", label: "Visores en Vivo", matchTab: "visores", isDefault: true },
      { to: "/observatorio/agro_alimentaria?tab=radar", label: "Radar Legal y Papers", matchTab: "radar" },
      { to: "/observatorio/agro_alimentaria?tab=catalogo", label: "Presupuesto y Catálogo", matchTab: "catalogo" },
    ],
  },
};

function isRouteActive(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => (p === "/" ? pathname === "/" : pathname.startsWith(p)));
}

function isSubItemActive(
  sectionActive: boolean,
  sub: NavSubItem,
  pathname: string,
  search: string,
  hash: string
): boolean {
  if (!sectionActive) return false;
  if (sub.matchPath) {
    return pathname === sub.matchPath;
  }
  if (sub.matchHash) {
    if (hash) return hash === sub.matchHash;
    return Boolean(sub.isDefault);
  }
  if (sub.matchTab) {
    if (pathname.startsWith("/sistema/")) return false;
    const params = new URLSearchParams(search);
    const currentTab = params.get("tab");
    if (currentTab) return currentTab === sub.matchTab;
    return Boolean(sub.isDefault);
  }
  return Boolean(sub.isDefault);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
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
  revealing = false,
  children,
}) => {
  const { user, profile, isPersonalizedActive, toggleViewMode, openLoginModal } = useAuth();
  const { bookmarks } = useBookmarks();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [otherSectionsOpen, setOtherSectionsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchModuleFilter, setSearchModuleFilter] = useState<SearchModuleFilter>("todos");
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_SEARCH_VISIBLE);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const novedades = bundle.catalog?.novedades || null;
  const novedadesStorageKey = novedades?.version_id
    ? `apocuna_novedades_seen_${novedades.version_id}`
    : "";
  const [novedadesOpen, setNovedadesOpen] = useState(false);
  const [novedadesSeen, setNovedadesSeen] = useState<boolean>(() => {
    if (!novedadesStorageKey) return true;
    try {
      return window.localStorage.getItem(novedadesStorageKey) === "1";
    } catch {
      return false;
    }
  });
  const [novedadesJustSeen, setNovedadesJustSeen] = useState(false);
  const pendingInkFreezeRef = useRef(false);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const glossaryTriggerRef = useRef<HTMLButtonElement>(null);
  const glossaryInputRef = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const novedadesTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!novedadesStorageKey) {
      setNovedadesSeen(true);
      return;
    }
    try {
      setNovedadesSeen(window.localStorage.getItem(novedadesStorageKey) === "1");
    } catch {
      setNovedadesSeen(false);
    }
  }, [novedadesStorageKey]);

  const handleOpenNovedades = () => {
    if (!novedades) return;
    setDrawerOpen(false);
    if (!novedadesSeen && novedadesStorageKey) {
      try {
        window.localStorage.setItem(novedadesStorageKey, "1");
      } catch {
        // Ignorar errores de almacenamiento privado
      }
      pendingInkFreezeRef.current = true;
    }
    setNovedadesOpen(true);
  };

  const handleCloseNovedades = () => {
    setNovedadesOpen(false);
    if (pendingInkFreezeRef.current) {
      pendingInkFreezeRef.current = false;
      setNovedadesJustSeen(true);
      setNovedadesSeen(true);
    }
  };

  const navigate = useNavigate();
  const location = useLocation();
  const isNoteReadingMode = location.pathname.startsWith("/nota/");
  const initialPathRef = useRef(location.pathname);
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (location.pathname !== initialPathRef.current) {
      setHasNavigated(true);
    }
  }, [location.pathname]);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of [...NAV_OBSERVATORIO, ...NAV_CONOCIMIENTO, NAV_SOBRE]) {
      if (isRouteActive(location.pathname, item.prefixes)) {
        initial[item.id] = true;
      }
    }
    return initial;
  });

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search, location.hash]);

  const dynamicObservatoriosNav = useMemo<NavSectionItem>(
    () => ({
      ...NAV_OBSERVATORIO[3],
      subItems: buildObservatoriosSubItems(bundle.catalog?.observatorios),
    }),
    [bundle.catalog?.observatorios]
  );

  const navObservatorioDynamic = useMemo<NavSectionItem[]>(
    () => [NAV_OBSERVATORIO[0], NAV_OBSERVATORIO[1], NAV_OBSERVATORIO[2], dynamicObservatoriosNav],
    [dynamicObservatoriosNav]
  );

  const navGrdOtherDynamic = useMemo<NavSectionItem[]>(
    () => [dynamicObservatoriosNav, NAV_CONOCIMIENTO[0], NAV_SOBRE],
    [dynamicObservatoriosNav]
  );

  const personalizedObsSlugs = useMemo(
    () => getObservatorioSlugsForIntereses(profile?.intereses),
    [profile?.intereses]
  );

  const personalizedMainNav = useMemo<NavSectionItem[]>(() => {
    const hasFen = personalizedObsSlugs.includes("fen");
    const hasOtherObs = personalizedObsSlugs.some((s) => s !== "fen");
    const homeSubItems: NavSubItem[] = [];
    if (hasOtherObs) {
      homeSubItems.push({
        to: "/#obs-personalizados",
        label: "Tus Observatorios clave",
        matchHash: "#obs-personalizados",
        isDefault: !hasFen,
      });
    }
    if (hasFen) {
      homeSubItems.push({
        to: "/#grd-radar",
        label: "Radar FEN & GRD en vivo",
        matchHash: "#grd-radar",
        isDefault: true,
      });
    }
    homeSubItems.push(
      {
        to: "/#grd-normas",
        label: "Normas y alertas afines",
        matchHash: "#grd-normas",
        isDefault: !hasFen && !hasOtherObs,
      },
      { to: "/#grd-sistemas", label: "Sistemas LOPE clave", matchHash: "#grd-sistemas" },
      { to: "/#grd-datos", label: "Datos y Tesis", matchHash: "#grd-datos" }
    );

    const promotedObsItems = personalizedObsSlugs.map((s) => PERSONALIZED_OBS_NAV[s]);

    return [
      {
        ...NAV_GRD_MAIN[0],
        label: personalizedObsSlugs.length === 1 && hasFen ? "Inicio GRD" : "Inicio",
        subItems: homeSubItems,
      },
      ...promotedObsItems,
      { ...NAV_GRD_MAIN[3], label: hasFen && personalizedObsSlugs.length === 1 ? "Normas GRD" : "Normas" },
      { ...NAV_GRD_MAIN[2], label: hasFen ? "Datos y Territorio" : "Políticas y Datos" },
      { ...NAV_GRD_MAIN[4], label: "Sistemas LOPE" },
      NAV_GRD_MAIN[5],
      NAV_GRD_MAIN[6],
    ];
  }, [personalizedObsSlugs]);

  useEffect(() => {
    const all = isPersonalizedActive
      ? [...personalizedMainNav, ...navGrdOtherDynamic]
      : [...navObservatorioDynamic, ...NAV_CONOCIMIENTO, NAV_SOBRE];
    const activeSec = all.find((item) => isRouteActive(location.pathname, item.prefixes));
    if (activeSec) {
      setExpandedSections((prev) => (prev[activeSec.id] ? prev : { ...prev, [activeSec.id]: true }));
    }
    if (
      isPersonalizedActive &&
      !personalizedMainNav.some((item) => isRouteActive(location.pathname, item.prefixes)) &&
      navGrdOtherDynamic.some((item) => isRouteActive(location.pathname, item.prefixes))
    ) {
      setOtherSectionsOpen(true);
    }
  }, [location.pathname, isPersonalizedActive, personalizedMainNav, navGrdOtherDynamic, navObservatorioDynamic]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname, location.hash]);

  const toggleSectionExpand = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNavSection = (item: NavSectionItem) => {
    const Icon = item.icon;
    const active = isRouteActive(location.pathname, item.prefixes);
    const expanded = Boolean(expandedSections[item.id]);
    const submenuId = `nav-sub-${item.id}`;

    return (
      <div key={item.id} className="nav-section">
        <div className={`nav-item-row ${active ? "active" : ""}`}>
          <Link
            to={item.to}
            className={`nav-item ${active ? "active" : ""}`}
            title={item.label}
            aria-current={active ? "page" : undefined}
            onClick={() => setDrawerOpen(false)}
          >
            <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>{item.label}</span>
            {item.badge && <span className="nav-priority-badge">{item.badge}</span>}
          </Link>
          {item.subItems.length > 0 && (
            <button
              type="button"
              className="nav-expand-btn"
              aria-expanded={expanded}
              aria-controls={submenuId}
              aria-label={
                expanded
                  ? `Ocultar subgrupos de ${item.label}`
                  : `Mostrar subgrupos de ${item.label}`
              }
              onClick={() => toggleSectionExpand(item.id)}
            >
              {expanded ? (
                <ChevronDown size={15} aria-hidden="true" />
              ) : (
                <ChevronRight size={15} aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {item.subItems.length > 0 && expanded && (
          <ul id={submenuId} className="nav-sublist" aria-label={`Subgrupos de ${item.label}`}>
            {item.subItems.map((sub) => {
              const subActive = isSubItemActive(
                active,
                sub,
                location.pathname,
                location.search,
                location.hash
              );
              return (
                <li key={sub.to}>
                  <Link
                    to={sub.to}
                    className={`nav-subitem ${subActive ? "active" : ""}`}
                    aria-current={subActive ? "true" : undefined}
                    onClick={() => setDrawerOpen(false)}
                  >
                    {sub.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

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
      const prevBody = document.body.style.overflow;
      const prevHtml = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevBody;
        document.documentElement.style.overflow = prevHtml;
      };
    }
  }, [drawerOpen, glossaryOpen]);

  const allHits = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchApocunaGlobal(bundle, deferredQuery, Infinity);
  }, [bundle, deferredQuery]);

  const moduleCounts = useMemo(() => {
    const counts: Record<SearchModuleFilter, number> = {
      todos: allHits.length,
      normas: 0,
      datos: 0,
      observatorios: 0,
      biblioteca: 0,
      escuela: 0,
    };
    for (const h of allHits) {
      const grp = getSearchModuleGroup(h.module);
      if (grp !== "otros") {
        counts[grp] += 1;
      }
    }
    return counts;
  }, [allHits]);

  const filteredHits = useMemo(() => {
    if (searchModuleFilter === "todos") return allHits;
    return allHits.filter((h) => getSearchModuleGroup(h.module) === searchModuleFilter);
  }, [allHits, searchModuleFilter]);

  const visibleHits = useMemo(
    () => filteredHits.slice(0, visibleLimit),
    [filteredHits, visibleLimit]
  );

  const directHits = useMemo(
    () => visibleHits.filter((h) => h.matchType === "directo"),
    [visibleHits]
  );
  const associatedHits = useMemo(
    () => visibleHits.filter((h) => h.matchType === "asociado"),
    [visibleHits]
  );

  const orderedHits = useMemo(
    () => [...directHits, ...associatedHits],
    [directHits, associatedHits]
  );

  useEffect(() => {
    setActiveIndex(-1);
    setSearchModuleFilter("todos");
    setVisibleLimit(INITIAL_SEARCH_VISIBLE);
  }, [deferredQuery]);

  useEffect(() => {
    setActiveIndex(-1);
    setVisibleLimit(INITIAL_SEARCH_VISIBLE);
  }, [searchModuleFilter]);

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
    <div
      className={`app-shell ${revealing ? "app-shell--revealing" : ""} ${
        isNoteReadingMode ? "note-reading-mode" : ""
      }`}
    >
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

        <div className={`mode-switch-box ${isPersonalizedActive ? "is-active" : ""}`}>
          <button
            type="button"
            role="switch"
            aria-checked={isPersonalizedActive}
            className="mode-switch-trigger"
            onClick={toggleViewMode}
          >
            <span className="mode-switch-copy">
              <span className="mode-switch-title">
                <Sparkles size={14} aria-hidden="true" />
                <span>Modo Personalizado</span>
              </span>
              <span className="mode-switch-sub">
                {isPersonalizedActive
                  ? getAreaSummaryLabel(profile?.intereses)
                  : profile
                  ? "Modo Base activo"
                  : "Configurar mi ruta"}
              </span>
            </span>
            <span
              className={`mode-switch-track ${isPersonalizedActive ? "checked" : ""}`}
              aria-hidden="true"
            >
              <span className="mode-switch-thumb" />
            </span>
          </button>

          {user ? (
            <Link
              to="/cuenta"
              className={`mode-switch-account-chip ${location.pathname === "/cuenta" ? "active" : ""}`}
              onClick={() => setDrawerOpen(false)}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  width={22}
                  height={22}
                  className="mode-switch-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="mode-switch-avatar" aria-hidden="true">
                  {getInitials(profile?.displayName || user.displayName || "E")}
                </span>
              )}
              <span className="mode-switch-account-name">
                {profile?.displayName || user.displayName || "Mi cuenta"}
              </span>
              {user.isDemo && <span className="mode-switch-demo-tag">Demo</span>}
            </Link>
          ) : (
            <button
              type="button"
              className="mode-switch-account-btn"
              onClick={() => {
                setDrawerOpen(false);
                openLoginModal();
              }}
            >
              <User size={14} aria-hidden="true" />
              <span>Personalizar / Acceder</span>
            </button>
          )}
        </div>

        <nav
          className="sidebar-nav"
          aria-label={
            isPersonalizedActive
              ? `Navegación personalizada: ${getAreaSummaryLabel(profile?.intereses)}`
              : "Navegación principal"
          }
        >
          {isPersonalizedActive ? (
            <>
              <div className="nav-group">
                <div className="nav-group-label nav-group-label--grd">
                  Tu Ruta: {getAreaSummaryLabel(profile?.intereses)}
                </div>
                {personalizedMainNav.map((item) =>
                  item.id === "guardados" && bookmarks.length > 0
                    ? renderNavSection({ ...item, badge: String(bookmarks.length) })
                    : renderNavSection(item)
                )}
              </div>

              <div className="nav-group nav-group-collapsible">
                <button
                  type="button"
                  className="nav-collapse-toggle"
                  aria-expanded={otherSectionsOpen}
                  aria-controls="nav-grd-other-sections"
                  onClick={() => setOtherSectionsOpen((prev) => !prev)}
                >
                  <span>Más secciones</span>
                  {otherSectionsOpen ? (
                    <ChevronDown size={14} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={14} aria-hidden="true" />
                  )}
                </button>
                {otherSectionsOpen && (
                  <div id="nav-grd-other-sections" className="nav-collapse-body">
                    {navGrdOtherDynamic.map(renderNavSection)}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="nav-group">
                <div className="nav-group-label">Observatorio</div>
                {navObservatorioDynamic.map(renderNavSection)}
              </div>

              <div className="nav-group">
                <div className="nav-group-label">Conocimiento</div>
                {NAV_CONOCIMIENTO.map(renderNavSection)}
              </div>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          {novedades && novedades.slides?.length > 0 && (
            <>
              {/* Filtro SVG sutil para borde de tinta mojada en la capa decorativa */}
              <svg width="0" height="0" aria-hidden="true" className="novedades-svg-defs">
                <defs>
                  <filter id="apoc-ink-bleed" x="-12%" y="-12%" width="124%" height="124%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.035 0.055"
                      numOctaves="3"
                      seed="7"
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale="14"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                  <filter id="apoc-ink-bleed-soft" x="-8%" y="-8%" width="116%" height="116%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.045 0.08"
                      numOctaves="2"
                      seed="11"
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale="2.6"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>
              </svg>

              <button
                ref={novedadesTriggerRef}
                type="button"
                className={`novedades-trigger ${
                  novedadesSeen ? "is-seen" : "is-unseen"
                } ${novedadesJustSeen ? "just-seen" : ""}`}
                onClick={handleOpenNovedades}
                aria-haspopup="dialog"
                aria-expanded={novedadesOpen}
              >
                <span className="novedades-wash-layer" aria-hidden="true" />
                <span className="novedades-kene-ribbon" aria-hidden="true" />
                <span className="novedades-trigger-content">
                  <span className="novedades-trigger-row">
                    <span className="novedades-trigger-title">Novedades</span>
                    {(!novedadesSeen || novedadesJustSeen) && (
                      <span className="novedades-new-pill">Nuevo</span>
                    )}
                  </span>
                  <span className="novedades-trigger-sub">
                    {novedadesSeen
                      ? `${novedades.titulo_edicion || "Edición actual"} · Vista`
                      : `Qué hay de nuevo · ${novedades.titulo_edicion || novedades.version_id}`}
                  </span>
                </span>
                <span className="novedades-ink-bw" aria-hidden="true" />
                <span className="novedades-ink-front" aria-hidden="true" />
              </button>
            </>
          )}

          {!isPersonalizedActive && renderNavSection(NAV_SOBRE)}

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
              {isNoteReadingMode && <span className="note-menu-label">Menú</span>}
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
                  placeholder="Buscar normas, datos o siglas…"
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
                  ? filteredHits.length > 0
                    ? `${filteredHits.length} resultados para ${deferredQuery}`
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
                  ) : allHits.length === 0 ? (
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
                      <div
                        style={{
                          padding: "0.6rem 0.9rem",
                          borderBottom: "1px solid var(--surface-border-subtle)",
                          background: "var(--surface-tint)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.45rem",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: "0.4rem",
                            fontSize: "0.78rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          <span>
                            Mostrando <strong>{orderedHits.length}</strong> de{" "}
                            <strong>{filteredHits.length}</strong>{" "}
                            {filteredHits.length === 1 ? "resultado" : "resultados"}
                            {searchModuleFilter !== "todos" && ` (${allHits.length} en total)`}
                          </span>
                          {searchModuleFilter !== "todos" && (
                            <button
                              type="button"
                              className="btn-quiet"
                              style={{ minHeight: "26px", padding: "0.1rem 0.45rem", fontSize: "0.76rem" }}
                              onClick={() => setSearchModuleFilter("todos")}
                            >
                              Ver todos los módulos
                            </button>
                          )}
                        </div>
                        <div
                          className="filter-chips-row"
                          role="group"
                          aria-label="Filtrar resultados por módulo"
                        >
                          {SEARCH_MODULE_PILLS.map((pill) => {
                            const count = moduleCounts[pill.id];
                            const selected = searchModuleFilter === pill.id;
                            return (
                              <button
                                key={pill.id}
                                type="button"
                                className={`filter-chip ${selected ? "selected" : ""}`}
                                style={{ minHeight: "30px", padding: "0.2rem 0.55rem", fontSize: "0.76rem" }}
                                aria-pressed={selected}
                                disabled={pill.id !== "todos" && count === 0}
                                onClick={() => setSearchModuleFilter(pill.id)}
                              >
                                <span>{pill.label}</span>
                                <span style={{ opacity: 0.85 }}>({count})</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {orderedHits.length === 0 ? (
                        <div className="search-suggestions-panel">
                          <p className="search-suggestions-hint" style={{ marginBottom: 0 }}>
                            Sin coincidencias en este módulo para «{deferredQuery}». Selecciona{" "}
                            <strong>Todos</strong> para ver los {allHits.length} resultados.
                          </p>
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
                          {filteredHits.length > visibleLimit && (
                            <div
                              style={{
                                padding: "0.65rem 0.9rem",
                                borderTop: "1px solid var(--surface-border-subtle)",
                                background: "var(--surface-elevated)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.6rem",
                                flexWrap: "wrap",
                              }}
                            >
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ minHeight: "34px", padding: "0.3rem 0.75rem", fontSize: "0.82rem" }}
                                onClick={() => setVisibleLimit((prev) => prev + INITIAL_SEARCH_VISIBLE)}
                              >
                                Mostrar {Math.min(INITIAL_SEARCH_VISIBLE, filteredHits.length - visibleLimit)} más (
                                {filteredHits.length - visibleLimit} restantes)
                              </button>
                              {filteredHits.length - visibleLimit > INITIAL_SEARCH_VISIBLE && (
                                <button
                                  type="button"
                                  className="btn-quiet"
                                  style={{ minHeight: "34px", fontSize: "0.82rem" }}
                                  onClick={() => setVisibleLimit(filteredHits.length)}
                                >
                                  Ver todos ({filteredHits.length})
                                </button>
                              )}
                            </div>
                          )}
                        </>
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

            {user ? (
              <Link
                to="/cuenta"
                className={`topbar-account-chip ${isPersonalizedActive ? "is-grd" : ""}`}
                aria-label="Gestionar perfil y preferencias"
                title={
                  isPersonalizedActive
                    ? "Modo Personalizado GRD activo — Ir a Mi cuenta"
                    : "Ir a Mi cuenta"
                }
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    width={22}
                    height={22}
                    className="mode-switch-avatar-img"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="mode-switch-avatar" aria-hidden="true">
                    {getInitials(profile?.displayName || user.displayName || "E")}
                  </span>
                )}
                <span className="topbar-account-label">
                  {(profile?.displayName || user.displayName || "Cuenta").split(" ")[0]}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                className="topbar-account-btn"
                onClick={openLoginModal}
                aria-label="Personalizar vista o acceder con cuenta"
                title="Personalizar experiencia GRD o acceder"
              >
                <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                <span className="topbar-account-label">Acceder</span>
              </button>
            )}
          </div>
        </header>

        <main id="main-content" className="page-container" tabIndex={-1}>
          <div
            key={location.pathname}
            className={hasNavigated ? "apoc-route-view" : undefined}
          >
            {children}
          </div>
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
              <Link to="/observatorios">Observatorios</Link>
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

      {novedades && novedades.slides?.length > 0 && (
        <NovedadesModal
          open={novedadesOpen}
          novedades={novedades}
          onClose={handleCloseNovedades}
          returnFocusRef={novedadesTriggerRef}
        />
      )}
    </div>
  );
};
