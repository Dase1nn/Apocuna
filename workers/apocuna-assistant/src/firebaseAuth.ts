const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

interface JwkCache {
  keysByKid: Map<string, CryptoKey>;
  expiresAt: number;
}

let jwksCache: JwkCache | null = null;

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  signInProvider: string;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  firebase?: {
    sign_in_provider?: string;
  };
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as T;
}

function parseCacheMaxAge(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  return Math.max(60, Number.parseInt(match[1], 10));
}

async function loadFirebasePublicKeys(forceRefresh = false): Promise<Map<string, CryptoKey>> {
  const now = Date.now();
  if (!forceRefresh && jwksCache && jwksCache.expiresAt > now) {
    return jwksCache.keysByKid;
  }

  const response = await fetch(FIREBASE_JWKS_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!response.ok) {
    throw new Error(`No se pudo obtener JWKS de Firebase (HTTP ${response.status}).`);
  }

  const body = (await response.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const keys = body.keys || [];
  const keysByKid = new Map<string, CryptoKey>();

  for (const jwk of keys) {
    if (!jwk.kid) continue;
    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    keysByKid.set(jwk.kid, cryptoKey);
  }

  const ttlSeconds = parseCacheMaxAge(response.headers.get("cache-control"));
  jwksCache = {
    keysByKid,
    expiresAt: now + ttlSeconds * 1000,
  };

  return keysByKid;
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string
): Promise<VerifiedFirebaseUser> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Token JWT malformado.");
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  const header = decodeBase64UrlJson<JwtHeader>(headerSegment);
  const payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadSegment);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Algoritmo o identificador de llave JWT inválido.");
  }

  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSeconds = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId) {
    throw new Error("El token no corresponde al proyecto apocuna-hub.");
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error("Emisor del token inválido.");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) {
    throw new Error("Tu sesión ha expirado. Vuelve a iniciar sesión con Google.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSeconds + 300) {
    throw new Error("Marca de emisión JWT inválida.");
  }
  if (
    !payload.sub ||
    typeof payload.sub !== "string" ||
    !payload.sub.trim() ||
    payload.sub.length > 128
  ) {
    throw new Error("Identificador de usuario (sub) inválido.");
  }
  if (payload.email_verified === false) {
    throw new Error("Tu cuenta de correo debe estar verificada para usar el asistente.");
  }

  const provider = payload.firebase?.sign_in_provider || "";
  if (!provider || provider === "anonymous") {
    throw new Error("El asistente requiere una cuenta real verificada (no anónima).");
  }

  let keys = await loadFirebasePublicKeys(false);
  let key = keys.get(header.kid);
  if (!key) {
    keys = await loadFirebasePublicKeys(true);
    key = keys.get(header.kid);
  }
  if (!key) {
    throw new Error("No se encontró llave pública compatible para verificar la firma.");
  }

  const signedBytes = new TextEncoder().encode(`${headerSegment}.${payloadSegment}`);
  const signatureBytes = base64UrlToUint8Array(signatureSegment);
  const signatureOk = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    signatureBytes,
    signedBytes
  );

  if (!signatureOk) {
    throw new Error("Firma digital del token Firebase inválida.");
  }

  return {
    uid: payload.sub,
    email: payload.email,
    signInProvider: provider,
  };
}
