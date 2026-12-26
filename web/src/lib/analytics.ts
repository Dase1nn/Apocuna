/**
 * Registra Cloudflare Web Analytics (sin cookies, Ley N° 29733) solo si existe
 * VITE_CF_WEB_ANALYTICS_TOKEN en tiempo de compilación.
 * El beacon de Cloudflare rastrea automáticamente cambios de ruta en SPAs (History API).
 */
export function initCloudflareAnalytics(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const token = (import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN || "").trim();
  if (!token) return;
  if (document.querySelector('script[data-cf-beacon]')) return;

  const script = document.createElement("script");
  script.defer = true;
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
  document.head.appendChild(script);
}
