import { nextUtcMidnight, utcDay } from "./quota.js";
import { getCounterBackends, incrementCounter } from "../kv/counters.js";

const TIMEOUT_MS = 2000;

export function getUsageStoreConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return {
    url,
    token,
    configured: Boolean(url && token),
    failClosed: String(env.PRO_QUOTA_FAIL_CLOSED || "").toLowerCase() === "true",
  };
}

function safeScope(scope) {
  return String(scope).replace(/[^a-zA-Z0-9:_-]/g, "_");
}

function usageKey(scope, day) {
  return `dahka:usage:${safeScope(scope)}:${day}`;
}

async function runPipeline(config, commands) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`USAGE_STORE_HTTP_${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("USAGE_STORE_INVALID_RESPONSE");
  }
  return data;
}

export async function consumeUsage({
  scope,
  limit,
  env = process.env,
  now = Date.now(),
}) {
  const config = getUsageStoreConfig(env);
  const backends = getCounterBackends(env);
  if (config.configured) {
    backends.redis = { url: config.url, token: config.token, configured: true };
  }
  const hasBackend = backends.redis.configured || backends.postgres.configured;
  const day = utcDay(now);

  if (!hasBackend) {
    if (config.failClosed) {
      return {
        allowed: false,
        code: "USAGE_STORE_UNAVAILABLE",
        configured: false,
        degraded: true,
        limit,
      };
    }
    return {
      allowed: true,
      count: 0,
      limit,
      configured: false,
      degraded: true,
    };
  }

  const ttl = Math.max(60, Math.ceil((nextUtcMidnight(now) - now) / 1000));
  const result = await incrementCounter({
    key: usageKey(scope, day),
    ttlSeconds: ttl,
    env,
    now,
    backends,
  });
  const count = result.value;

  if (!Number.isFinite(count) || count < 1) {
    if (config.failClosed) {
      return {
        allowed: false,
        code: "USAGE_STORE_UNAVAILABLE",
        count: 0,
        limit,
        day,
        configured: true,
        degraded: true,
      };
    }
    // A store outage must not take Pro chat offline; the Worker limiter remains
    // the hard limit and this result is marked degraded for observability.
    return {
      allowed: true,
      count: 0,
      limit,
      day,
      configured: true,
      degraded: true,
    };
  }

  return {
    allowed: count <= limit,
    count,
    limit,
    day,
    configured: true,
    degraded: false,
    store: result.backend,
  };
}

export async function refundProDailyUsage(
  subscriptionId,
  dateKey,
  { plan = "pro", env = process.env, now = Date.now() } = {},
) {
  const config = getUsageStoreConfig(env);
  const day = dateKey || utcDay(now);
  if (!config.configured)
    return { refunded: false, count: 0, configured: false, degraded: true, day };
  const key = usageKey(`plan:${plan}:${subscriptionId}`, day);
  try {
    const data = await runPipeline(config, [["DECR", key]]);
    let count = Number(data?.[0]?.result);
    if (!Number.isFinite(count)) throw new Error("USAGE_STORE_INVALID_COUNT");
    if (count < 0) {
      await runPipeline(config, [["SET", key, 0]]);
      count = 0;
    }
    return { refunded: true, count, configured: true, degraded: false, day };
  } catch {
    return { refunded: false, count: 0, configured: true, degraded: true, day };
  }
}
