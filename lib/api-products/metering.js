// Metering of the paid API, per key and per UTC month.
//
// Honest trade-off: without Upstash the meter cannot count across instances, so
// the request is allowed and the answer says `degraded: true`. Refusing every
// legitimate caller because a cache is down would be worse than serving a few
// free requests, and the account still cannot exceed what the key is allowed to
// reach (deterministic apps, no model, no network).

import { nextUtcMonthStart, utcMonth } from "./registry.js";

const TIMEOUT_MS = 1500;

export function getMeteringConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return { url, token, configured: Boolean(url && token) };
}

export function meteringKey(apiKeyId, month = utcMonth()) {
  return `dahka:api:${String(apiKeyId).replace(/[^a-zA-Z0-9_-]/g, "_")}:${month}`;
}

function remainingTtlSeconds(now) {
  return Math.ceil(Math.max(60_000, nextUtcMonthStart(now) - now) / 1000);
}

/**
 * Counts one request for a key and decides whether it is inside the quota.
 * `quota === null` means no application cap.
 */
export async function consumeApiRequest({
  apiKeyId,
  quota,
  env = process.env,
  now = Date.now(),
  config = getMeteringConfig(env),
} = {}) {
  const month = utcMonth(now);
  const resetAt = new Date(nextUtcMonthStart(now)).toISOString();
  const base = { quota, month, resetAt };

  if (!config.configured) {
    return { ...base, allowed: true, used: null, remaining: null, degraded: true, store: "none" };
  }

  const key = meteringKey(apiKeyId, month);
  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(remainingTtlSeconds(now)), "NX"],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`METERING_HTTP_${response.status}`);
    const payload = await response.json();
    const used = Number(Array.isArray(payload) ? payload[0]?.result : NaN);
    if (!Number.isFinite(used)) throw new Error("METERING_INVALID_RESPONSE");

    if (quota !== null && used > quota) {
      // The over-quota attempt is counted so an operator can see the pressure,
      // but the caller gets nothing for it.
      return {
        ...base,
        allowed: false,
        used,
        remaining: 0,
        degraded: false,
        store: "redis",
      };
    }
    return {
      ...base,
      allowed: true,
      used,
      remaining: quota === null ? null : Math.max(0, quota - used),
      degraded: false,
      store: "redis",
    };
  } catch {
    return { ...base, allowed: true, used: null, remaining: null, degraded: true, store: "redis-error" };
  }
}

/** Reads the counter of several keys in one round-trip, without incrementing. */
export async function readApiUsage({
  apiKeys = [],
  env = process.env,
  now = Date.now(),
  config = getMeteringConfig(env),
} = {}) {
  const month = utcMonth(now);
  const resetAt = new Date(nextUtcMonthStart(now)).toISOString();
  if (apiKeys.length === 0) return { month, resetAt, usage: [], degraded: !config.configured };
  if (!config.configured) {
    return {
      month,
      resetAt,
      usage: apiKeys.map((key) => ({ id: key.id, prefix: key.prefix, used: null, remaining: null })),
      degraded: true,
    };
  }
  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(apiKeys.map((key) => ["GET", meteringKey(key.id, month)])),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`METERING_HTTP_${response.status}`);
    const payload = await response.json();
    const results = Array.isArray(payload) ? payload : [];
    return {
      month,
      resetAt,
      usage: apiKeys.map((key, index) => {
        const raw = Number(results[index]?.result);
        const used = Number.isFinite(raw) ? raw : 0;
        return {
          id: key.id,
          prefix: key.prefix,
          name: key.name,
          used,
          remaining: key.quota === null ? null : Math.max(0, key.quota - used),
          quota: key.quota,
        };
      }),
      degraded: false,
    };
  } catch {
    return {
      month,
      resetAt,
      usage: apiKeys.map((key) => ({ id: key.id, prefix: key.prefix, name: key.name, used: null })),
      degraded: true,
    };
  }
}
