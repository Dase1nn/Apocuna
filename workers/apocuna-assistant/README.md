# Apocuna Assistant Worker (Cloudflare Workers + Gemini Free Tier)

Proxy seguro sin servidor y de costo S/ 0 para el **Asistente de Investigación y Políticas Públicas** de Apocuna Hub.

## Funciones de seguridad
- Verifica el **Firebase ID Token** (`RS256` contra JWKS oficiales de Google) para el proyecto `apocuna-hub`. Rechaza tokens expirados o cuentas anónimas.
- Aplica **rate limit diario por UID** (`DAILY_LIMIT = 15`) usando `caches.default`.
- Mantiene `GEMINI_API_KEY` oculta en un secret de Cloudflare Worker.
- Valida y restringe las rutas citadas en la respuesta al conjunto real enviado por el RAG del catálogo (`apocuna_bundle.json` + `sistemas_administrativos.json`).

## Despliegue rápido (plan gratuito)
```bash
cd workers/apocuna-assistant
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npm run deploy
```

Luego configura la URL devuelta (`https://apocuna-assistant.<tu-subdominio>.workers.dev`) en `web/.env.production`:
```env
VITE_ASSISTANT_API_URL=https://apocuna-assistant.<tu-subdominio>.workers.dev
```
