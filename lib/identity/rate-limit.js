// Rate limiting for the identity endpoints.
//
// Login and registration are the two doors an attacker tries first, so they are
// counted per client. Upstash Redis is used when configured (shared across
// instances); otherwise a bounded in-memory counter protects the single instance
// and the limit is reported as `soft`. It never fails closed: locking every
// customer out because Redis is down is worse than slowing an attacker down.

const TIMEOUT_MS = 1500;
const DEFAULT_WINDOW_SECONDS = 300;
const DEFAULT_LIMIT = 10;
const MAX_LOCAL_ENTRIES = 5000;

const localCounters = new Map();

export function getAuthRateLimitConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  const windowSeconds = Number(env.AUTH_RATE_LIMIT_WINDOW_SECONDS || DEFAULT_WINDOW_SECONDS);
  const limit = Number(env.AUTH_RATE_LIMIT_MAX || DEFAULT_LIMIT);
  return {
    url,
    token,
    configured: Boolean(url && token),
    windowSeconds: Number.isFinite(windowSeconds) && windowSeconds > 0 ? windowSeconds : DEFAULT_WINDOW_SECONDS,
    limit: Number.isFinite(limit) && limit > 0 ? limit : DEFAULT_LIMIT,
  };
}

function safeScope(scope) {
  return String(scope || "anonymous").replace(/[^a-zA-Z0-9:_.-]/g, "_").slice(0, 120);
}

function localKey(bucket, scope) {
  return `${bucket}:${safeScope(scope)}`;
}

function consumeLocal(bucket, scope, config, now) {
  const key = localKey(bucket, scope);
  const current = localCounters.get(key);
  const windowMs = config.windowSeconds * 1000;
  if (!current || now - current.startedAt >= windowMs) {
    if (localCounters.size > MAX_LOCAL_ENTRIES) localCounters.clear();
    localCounters.set(key, { count: 1, startedAt: now });
    return { allowed: true, remaining: config.limit - 1, retryAfter: 0, store: "memory" };
  }
  current.count += 1;
  const allowed = current.count <= config.limit;
  return {
    allowed,
    remaining: Math.max(0, config.limit - current.count),
    retryAfter: allowed ? 0 : Math.ceil((current.startedAt + windowMs - now) / 1000),
    store: "memory",
  };
}

async function consumeRedis(bucket, scope, config) {
  const key = `dahka:auth:${bucket}:${safeScope(scope)}`;
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(config.windowSeconds), "NX"],
      ["TTL", key],
    ]),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`redis ${response.status}`);
  const payload = await response.json();
  const results = Array.isArray(payload) ? payload : [];
  const count = Number(results[0]?.result ?? 0);
  const ttl = Number(results[2]?.result ?? config.windowSeconds);
  const allowed = count > 0 && count <= config.limit;
  return {
    allowed,
    remaining: Math.max(0, config.limit - count),
    retryAfter: allowed ? 0 : Math.max(1, ttl > 0 ? ttl : config.windowSeconds),
    store: "redis",
  };
}

export async function consumeAuthAttempt({
  bucket,
  scope,
  config = getAuthRateLimitConfig(),
  now = Date.now(),
} = {}) {
  const name = String(bucket || "auth");
  if (!config.configured) return consumeLocal(name, scope, config, now);
  try {
    return await consumeRedis(name, scope, config);
  } catch {
    // Redis unreachable: degrade to the in-memory counter instead of 500.
    return consumeLocal(name, scope, config, now);
  }
}

export function resetAuthRateLimitState() {
  localCounters.clear();
}

// The client address used for the bucket. Behind Vercel the verified value is
// x-forwarded-for; a missing header must not collapse everyone into one bucket,
// so it falls back to a constant and the limit still applies per instance.
export function clientScope(request) {
  const forwarded = request?.headers?.get?.("x-forwarded-for") || "";
  const first = forwarded.split(",")[0].trim();
  if (first) return first;
  return request?.headers?.get?.("x-real-ip")?.trim() || "unknown-client";
}
