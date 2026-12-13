import { nextUtcMidnight, utcDay } from "./quota.js";

const TIMEOUT_MS = 2000;

export function getUsageStoreConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return { url, token, configured: Boolean(url && token) };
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
  if (!config.configured) {
    return {
      allowed: true,
      count: 0,
      limit,
      configured: false,
      degraded: true,
    };
  }

  const day = utcDay(now);
  const ttl = Math.max(60, Math.ceil((nextUtcMidnight(now) - now) / 1000));

  try {
    const data = await runPipeline(config, [
      ["INCR", usageKey(scope, day)],
      ["EXPIRE", usageKey(scope, day), ttl],
    ]);
    const count = Number(data?.[0]?.result);
    if (!Number.isFinite(count) || count < 1) {
      throw new Error("USAGE_STORE_INVALID_COUNT");
    }
    return {
      allowed: count <= limit,
      count,
      limit,
      day,
      configured: true,
      degraded: false,
    };
  } catch {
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
}
