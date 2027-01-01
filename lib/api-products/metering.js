// Metering of the paid API, per key and per UTC month.
//
// The counter itself lives in `lib/kv/counters.js`: Redis when provisioned, the
// PostgreSQL database otherwise. Only when neither exists does the meter degrade
// open and say so — refusing every legitimate caller because a cache is down
// would be worse than serving a few free requests.

import { nextUtcMonthStart, utcMonth } from "./registry.js";
import { getCounterBackends, incrementCounter, readCounters } from "../kv/counters.js";

export function getMeteringConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return { url, token, configured: Boolean(url && token) };
}

// A caller may inject an already resolved Upstash config (tests, probes); it must
// win over the environment so the meter keeps one decision point.
function resolveBackends(env, config) {
  const backends = getCounterBackends(env);
  if (config?.configured) {
    backends.redis = {
      url: config.url || backends.redis.url,
      token: config.token || backends.redis.token,
      configured: true,
    };
  }
  return backends;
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

  const backends = resolveBackends(env, config);
  if (!backends.redis.configured && !backends.postgres.configured) {
    return {
      ...base,
      allowed: true,
      used: null,
      remaining: null,
      degraded: true,
      store: "none",
    };
  }

  const key = meteringKey(apiKeyId, month);
  {
    const result = await incrementCounter({
      key,
      ttlSeconds: remainingTtlSeconds(now),
      env,
      now,
      backends,
    });
    const used = result.value;
    if (!Number.isFinite(used)) {
      return {
        ...base,
        allowed: true,
        used: null,
        remaining: null,
        degraded: true,
        store: result.backend,
      };
    }

    if (quota !== null && used > quota) {
      // The over-quota attempt is counted so an operator can see the pressure,
      // but the caller gets nothing for it.
      return {
        ...base,
        allowed: false,
        used,
        remaining: 0,
        degraded: false,
        store: result.backend,
      };
    }
    return {
      ...base,
      allowed: true,
      used,
      remaining: quota === null ? null : Math.max(0, quota - used),
      degraded: false,
      store: result.backend,
    };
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
  const backends = resolveBackends(env, config);
  const anyBackend = backends.redis.configured || backends.postgres.configured;
  if (apiKeys.length === 0) return { month, resetAt, usage: [], degraded: !anyBackend };
  if (!anyBackend) {
    return {
      month,
      resetAt,
      usage: apiKeys.map((key) => ({
        id: key.id,
        prefix: key.prefix,
        used: null,
        remaining: null,
      })),
      degraded: true,
    };
  }
  const read = await readCounters({
    keys: apiKeys.map((key) => meteringKey(key.id, month)),
    env,
    backends,
  });
  if (read.degraded) {
    return {
      month,
      resetAt,
      usage: apiKeys.map((key) => ({
        id: key.id,
        prefix: key.prefix,
        name: key.name,
        used: null,
      })),
      degraded: true,
    };
  }
  return {
    month,
    resetAt,
    usage: apiKeys.map((key) => {
      const used = read.values.get(meteringKey(key.id, month)) || 0;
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
}
