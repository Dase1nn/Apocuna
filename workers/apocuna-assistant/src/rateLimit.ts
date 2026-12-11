export interface QuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
  allowed: boolean;
}

const memoryFallbackCounts = new Map<string, number>();

function getUtcDayStamp(now = new Date()): {
  dayKey: string;
  resetAt: string;
  ttlSeconds: number;
} {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const dayKey = `${year}-${month}-${day}`;

  const nextMidnight = Date.UTC(year, now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const ttlSeconds = Math.max(60, Math.ceil((nextMidnight - now.getTime()) / 1000));
  return {
    dayKey,
    resetAt: new Date(nextMidnight).toISOString(),
    ttlSeconds,
  };
}

function buildCacheRequest(uid: string, dayKey: string): Request {
  const safeUid = encodeURIComponent(uid);
  return new Request(`https://quota.apocuna.internal/v1/uid/${safeUid}/${dayKey}`, {
    method: "GET",
  });
}

async function readDailyCount(uid: string, dayKey: string): Promise<number> {
  const memKey = `${uid}:${dayKey}`;
  try {
    const cache = caches.default;
    const cached = await cache.match(buildCacheRequest(uid, dayKey));
    if (cached) {
      const data = (await cached.json()) as { count?: number };
      const count = typeof data.count === "number" ? data.count : 0;
      memoryFallbackCounts.set(memKey, count);
      return count;
    }
  } catch {
    // Fallback en memoria para entornos locales sin Cache API activa
  }
  return memoryFallbackCounts.get(memKey) ?? 0;
}

async function writeDailyCount(uid: string, dayKey: string, count: number, ttlSeconds: number): Promise<void> {
  const memKey = `${uid}:${dayKey}`;
  memoryFallbackCounts.set(memKey, count);
  try {
    const cache = caches.default;
    const response = new Response(JSON.stringify({ count }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${ttlSeconds}`,
      },
    });
    await cache.put(buildCacheRequest(uid, dayKey), response);
  } catch {
    // Sin Cache API disponible (dev): ya quedó guardado en memoryFallbackCounts
  }
}

export async function getDailyQuota(uid: string, dailyLimit: number): Promise<QuotaStatus> {
  const { dayKey, resetAt } = getUtcDayStamp();
  const used = await readDailyCount(uid, dayKey);
  const remaining = Math.max(0, dailyLimit - used);
  return {
    used,
    limit: dailyLimit,
    remaining,
    resetAt,
    allowed: used < dailyLimit,
  };
}

export async function consumeDailyQuota(uid: string, dailyLimit: number): Promise<QuotaStatus> {
  const { dayKey, resetAt, ttlSeconds } = getUtcDayStamp();
  const current = await readDailyCount(uid, dayKey);
  if (current >= dailyLimit) {
    return {
      used: current,
      limit: dailyLimit,
      remaining: 0,
      resetAt,
      allowed: false,
    };
  }

  const next = current + 1;
  await writeDailyCount(uid, dayKey, next, ttlSeconds);
  return {
    used: next,
    limit: dailyLimit,
    remaining: Math.max(0, dailyLimit - next),
    resetAt,
    allowed: true,
  };
}
