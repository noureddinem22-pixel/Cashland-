import { getUsageStoreConfig } from "./billing/usage-store.js";

const DEFAULT_MAX_REQUESTS = 10;
const DEFAULT_WINDOW_MS = 10 * 60 * 1000;
const MAX_TRACKED_KEYS = 2000;
const UPSTASH_TIMEOUT_MS = 2000;

const memoryBuckets = new Map();

function positiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getLeadRateLimitConfig(env = process.env) {
  return {
    max: positiveInt(env.LEADS_RATE_LIMIT_MAX, DEFAULT_MAX_REQUESTS),
    windowMs: positiveInt(env.LEADS_RATE_LIMIT_WINDOW_MS, DEFAULT_WINDOW_MS),
  };
}

export function extractClientIp(request) {
  const forwarded = request?.headers?.get?.("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request?.headers?.get?.("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "anonymous";
}

function pruneMemoryBuckets(now, windowMs) {
  for (const [key, timestamps] of memoryBuckets.entries()) {
    const fresh = timestamps.filter((ts) => now - ts < windowMs);
    if (fresh.length === 0) {
      memoryBuckets.delete(key);
    } else if (fresh.length !== timestamps.length) {
      memoryBuckets.set(key, fresh);
    }
  }
  while (memoryBuckets.size > MAX_TRACKED_KEYS) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    memoryBuckets.delete(oldestKey);
  }
}

function checkMemoryRateLimit({ ip, now, max, windowMs }) {
  pruneMemoryBuckets(now, windowMs);
  const key = String(ip || "anonymous");
  const current = memoryBuckets.get(key) || [];
  const recent = current.filter((ts) => now - ts < windowMs);

  if (recent.length >= max) {
    const oldest = recent[0] ?? now;
    const retryAfterMs = Math.max(1000, windowMs - (now - oldest));
    memoryBuckets.set(key, recent);
    return {
      allowed: false,
      count: recent.length,
      limit: max,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      store: "memory",
    };
  }

  recent.push(now);
  memoryBuckets.set(key, recent);
  return {
    allowed: true,
    count: recent.length,
    limit: max,
    remaining: Math.max(0, max - recent.length),
    retryAfterSeconds: 0,
    store: "memory",
  };
}

async function checkUpstashRateLimit({ ip, now, max, windowMs, env }) {
  const store = getUsageStoreConfig(env);
  if (!store.configured) return null;

  const safeIp = String(ip || "anonymous").replace(/[^a-zA-Z0-9:._-]/g, "_");
  const windowId = Math.floor(now / windowMs);
  const key = `dahka:leads:rl:${safeIp}:${windowId}`;
  const ttlSeconds = Math.max(60, Math.ceil(windowMs / 1000));

  try {
    const response = await fetch(`${store.url}/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${store.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, ttlSeconds],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const count = Number(data?.[0]?.result);
    if (!Number.isFinite(count) || count < 1) return null;

    const allowed = count <= max;
    const windowEndsAt = (windowId + 1) * windowMs;
    return {
      allowed,
      count,
      limit: max,
      remaining: Math.max(0, max - count),
      retryAfterSeconds: allowed
        ? 0
        : Math.max(1, Math.ceil((windowEndsAt - now) / 1000)),
      store: "upstash",
    };
  } catch {
    return null;
  }
}

export async function checkLeadRateLimit({
  ip = "anonymous",
  env = process.env,
  now = Date.now(),
  max,
  windowMs,
} = {}) {
  const defaults = getLeadRateLimitConfig(env);
  const effectiveMax = positiveInt(max, defaults.max);
  const effectiveWindowMs = positiveInt(windowMs, defaults.windowMs);

  const distributed = await checkUpstashRateLimit({
    ip,
    now,
    max: effectiveMax,
    windowMs: effectiveWindowMs,
    env,
  });
  if (distributed) return distributed;

  return checkMemoryRateLimit({
    ip,
    now,
    max: effectiveMax,
    windowMs: effectiveWindowMs,
  });
}

export function resetLeadRateLimit() {
  memoryBuckets.clear();
}
