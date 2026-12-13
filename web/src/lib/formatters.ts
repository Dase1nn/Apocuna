const MONTHS_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/**
 * Formats ISO dates/timestamps (e.g. "2026-12-08T20:15:40-05:00" or "2026-12-09")
 * into concise, human-readable Spanish dates ("8 dic 2026").
 */
export function formatHumanDate(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${day} ${MONTHS_ES[month - 1]} ${year}`;
    }
  }

  const ymMatch = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    if (month >= 1 && month <= 12) {
      return `${MONTHS_ES[month - 1]} ${year}`;
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const d = parsed.getDate();
    const m = MONTHS_ES[parsed.getMonth()];
    const y = parsed.getFullYear();
    return `${d} ${m} ${y}`;
  }

  return trimmed;
}

/**
 * Formats sync timestamps into readable Peru local date + time ("9 dic · 15:06").
 */
export function formatSyncTimestamp(raw?: string | null): string {
  if (!raw) return "Al día";
  const trimmed = raw.trim();
  if (!trimmed) return "Al día";

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return formatHumanDate(trimmed) || "Al día";
  }

  try {
    const dateFmt = new Intl.DateTimeFormat("es-PE", {
      timeZone: "America/Lima",
      day: "numeric",
      month: "short",
    }).format(parsed);
    const timeFmt = new Intl.DateTimeFormat("es-PE", {
      timeZone: "America/Lima",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(parsed);
    return `${dateFmt.replace(".", "")} · ${timeFmt}`;
  } catch {
    return formatHumanDate(trimmed);
  }
}

/**
 * Strips raw Markdown syntax from excerpts before displaying them in cards.
 */
export function stripMarkdown(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^>\s?/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Truncates text cleanly on word boundaries without producing double ellipses.
 */
export function truncateWords(raw: string, maxChars: number): string {
  const clean = raw.trim().replace(/[…\.]+$/g, (m) => (m === "…" ? "" : m));
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxChars * 0.65 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-—\s]+$/, "")}…`;
}

/**
 * Removes redundant RSS descriptions that merely echo the news headline.
 */
export function cleanNewsSummary(title?: string, summary?: string): string {
  const s = stripMarkdown(summary);
  if (!s) return "";
  const norm = (v: string) =>
    v
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const tNorm = norm(title || "");
  const sNorm = norm(s);
  if (!sNorm) return "";
  if (tNorm && (sNorm === tNorm || sNorm.startsWith(tNorm) || tNorm.startsWith(sNorm))) {
    const remainder = sNorm.replace(tNorm, "").trim();
    if (remainder.length < 28) return "";
  }
  return truncateWords(s, 165);
}

/**
 * Formats ALL-CAPS institutional names from El Peruano into readable sentence/title case
 * while preserving official Peruvian acronyms.
 */
const PRESERVE_UPPER = new Set([
  "PCM",
  "MEF",
  "MINEDU",
  "MINSA",
  "MIDIS",
  "MINAM",
  "MIDAGRI",
  "MINEM",
  "MTC",
  "MININTER",
  "MINJUSDH",
  "MIMP",
  "MINCETUR",
  "MTPE",
  "PRODUCE",
  "MVCS",
  "MINCUL",
  "MINDEF",
  "RREE",
  "INEI",
  "CEPLAN",
  "SERVIR",
  "SUNAT",
  "SUNASS",
  "SUNEDU",
  "SBS",
  "BCRP",
  "OSINERGMIN",
  "OSIPTEL",
  "OSITRAN",
  "OEFA",
  "INDECI",
  "CENEPRED",
  "SENAMHI",
  "ENFEN",
  "IMARPE",
  "ANA",
  "ANIN",
  "JNE",
  "ONPE",
  "RENIEC",
  "TC",
  "PJ",
  "MPFN",
  "CGR",
  "PNP",
  "FFAA",
  "EPS",
  "OSCE",
  "OECE",
  "ESSALUD",
  "SIS",
  "PRONABEC",
  "DEVIDA",
  "SERNANP",
  "SERFOR",
  "INDECOPI",
  "SMV",
  "SUTRAN",
  "ATU",
  "DIGESA",
  "INS",
  "IPD",
  "IGP",
  "CONCYTEC",
  "SINEACE",
  "FAP",
  "MGP",
  "EP",
  "LOPE",
  "SIAF",
  "SIGA",
  "FEN",
]);

const LOWER_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "en", "para", "por", "al", "a"]);

export function formatEntityName(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const letters = trimmed.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
  const isMostlyUpper = letters.length > 5 && letters === letters.toUpperCase();
  if (!isMostlyUpper) return trimmed;

  return trimmed
    .split(/\s+/)
    .map((word, idx) => {
      const clean = word.replace(/[^A-Za-zÁÉÍÓÚÑ]/g, "");
      if (PRESERVE_UPPER.has(clean)) return word;
      const lower = word.toLowerCase();
      if (idx > 0 && LOWER_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

/**
 * Checks if a course cost string indicates pending verification rather than confirmed free access.
 */
export function isUnverifiedStatus(val?: string | null): boolean {
  const s = (val || "").toLowerCase();
  return s.includes("verificar") || s.includes("pendiente") || s.includes("revisar");
}

/**
 * Checks whether an ISO date string is implausibly far in the future (e.g. broken OpenAlex 2027 metadata).
 */
export function isImplausibleFutureDate(raw?: string | null): boolean {
  if (!raw) return false;
  const match = raw.match(/^(\d{4})-/);
  if (!match) return false;
  const year = Number(match[1]);
  const currentYear = new Date().getFullYear();
  return year > currentYear + 1;
}

/**
 * Validates that a dynamic URL uses a safe http/https scheme.
 */
export function safeExternalUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function isSafeHtmlUrlAttribute(rawVal: string, attrName: string): boolean {
  // Strip control characters and whitespace tricks used to obfuscate javascript:/data: schemes
  const normalized = rawVal.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
  if (!normalized) return true;
  if (
    normalized.startsWith("https://") ||
    normalized.startsWith("http://") ||
    normalized.startsWith("/") ||
    normalized.startsWith("#") ||
    normalized.startsWith("./")
  ) {
    return !normalized.startsWith("//");
  }
  if (attrName === "href" && normalized.startsWith("mailto:")) {
    return true;
  }
  return false;
}

/**
 * Hardened client-side HTML sanitizer for Markdown output from `marked.parse()`.
 * Strips executable/active tags, inline event handlers, srcdoc, and unsafe URL schemes.
 */
export function sanitizeMarkdownHtml(html: string): string {
  if (!html) return "";
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return html.replace(/<[^>]+>/g, "");
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  const blocked = doc.querySelectorAll(
    "script, style, iframe, frame, frameset, object, embed, applet, form, input, button, textarea, select, meta, link, base, svg, math, template"
  );
  blocked.forEach((el) => el.remove());

  const urlAttrs = new Set(["href", "src", "xlink:href", "action", "formaction", "poster"]);
  const all = doc.body.querySelectorAll("*");
  all.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on") || name === "srcdoc" || name === "style") {
        el.removeAttribute(attr.name);
      } else if (urlAttrs.has(name) && !isSafeHtmlUrlAttribute(attr.value, name)) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === "A") {
      const href = el.getAttribute("href") || "";
      if (/^https?:\/\//i.test(href)) {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    }
  });
  return doc.body.innerHTML;
}
