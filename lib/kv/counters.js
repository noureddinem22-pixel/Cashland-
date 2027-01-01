// One counter store, three backends, in order: Upstash Redis, PostgreSQL, none.
//
// The quotas sold in `/pricing` and the monthly cap of the paid API were only
// real when a Redis cache was provisioned: without it every guard degraded open
// and the answer said so. Production has a PostgreSQL database, so the same
// fixed-window counter can live there and the sold caps become true without a
// new vendor. PostgreSQL is a fallback, not a replacement: an explicit Redis
// stays faster and keeps the database out of the request path.

import pg from "pg";
import { resolveDatabaseUrl } from "../db/connection.js";

const TIMEOUT_MS = 1500;
// A counter is an accessory: it must never cost more than the request it guards.
// A production whose database stopped answering made every metered call wait for
// a connection, so the PostgreSQL path uses its own short-lived pool and a
// breaker that stops trying for a while after a failure.
const POSTGRES_CONNECT_TIMEOUT_MS = 800;
const POSTGRES_STATEMENT_TIMEOUT_MS = 800;
const BREAKER_COOLDOWN_MS = 30_000;

let counterPool = null;
let poolOverride = null;
let breakerOpenUntil = 0;

const { Pool } = pg;

export function setCounterPoolForTesting(pool) {
  poolOverride = pool;
}

export function resetCounterBreakerForTesting() {
  breakerOpenUntil = 0;
  counterPool = null;
  poolOverride = null;
}

export function getCounterBreakerState(now = Date.now()) {
  return breakerOpenUntil > now ? "open" : "closed";
}

function getCounterPool(env) {
  if (poolOverride) return poolOverride;
  if (counterPool) return counterPool;
  const { url } = resolveDatabaseUrl(env);
  if (!url) throw new Error("COUNTER_DATABASE_NOT_CONFIGURED");
  counterPool = new Pool({
    connectionString: url,
    max: 2,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: POSTGRES_CONNECT_TIMEOUT_MS,
    statement_timeout: POSTGRES_STATEMENT_TIMEOUT_MS,
    query_timeout: POSTGRES_STATEMENT_TIMEOUT_MS,
    ssl: env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true },
  });
  counterPool.on("error", () => {});
  return counterPool;
}

function breakerAllows(now) {
  return breakerOpenUntil <= now;
}

function tripBreaker(now) {
  breakerOpenUntil = now + BREAKER_COOLDOWN_MS;
}

export function getCounterBackends(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  const databaseUrl = (env.DATABASE_URL || env.POSTGRES_URL || "").trim();
  return {
    redis: { url, token, configured: Boolean(url && token) },
    postgres: { configured: Boolean(databaseUrl) },
  };
}

// Fixed window: the first hit opens it, the TTL is never extended afterwards, so
// a client cannot slide its own window by calling again.
const INCREMENT_SQL = `
INSERT INTO dahka_ops.counters (key, value, expires_at)
VALUES ($1, 1, $2)
ON CONFLICT (key) DO UPDATE
   SET value = CASE
         WHEN dahka_ops.counters.expires_at <= now() THEN 1
         ELSE dahka_ops.counters.value + 1
       END,
       expires_at = CASE
         WHEN dahka_ops.counters.expires_at <= now() THEN $2
         ELSE dahka_ops.counters.expires_at
       END
RETURNING value
`;

const READ_SQL = `
SELECT key, value
  FROM dahka_ops.counters
 WHERE key = ANY($1::text[])
   AND expires_at > now()
`;

export async function incrementCounter({
  key,
  ttlSeconds,
  env = process.env,
  now = Date.now(),
  pool = null,
  fetchImpl = null,
  backends = getCounterBackends(env),
} = {}) {
  if (backends.redis.configured) {
    try {
      const value = await incrementRedis({
        key,
        ttlSeconds,
        config: backends.redis,
        fetchImpl,
      });
      return { value, backend: "redis", degraded: false };
    } catch {
      if (!backends.postgres.configured) {
        return { value: null, backend: "redis-error", degraded: true };
      }
    }
  }

  if (backends.postgres.configured) {
    if (!pool && !breakerAllows(now)) {
      return { value: null, backend: "postgres-breaker", degraded: true };
    }
    try {
      const value = await incrementPostgres({ key, ttlSeconds, now, pool, env });
      return { value, backend: "postgres", degraded: false };
    } catch {
      if (!pool) tripBreaker(now);
      return { value: null, backend: "postgres-error", degraded: true };
    }
  }

  return { value: null, backend: "none", degraded: true };
}

export async function readCounters({
  keys = [],
  env = process.env,
  pool = null,
  fetchImpl = null,
  backends = getCounterBackends(env),
} = {}) {
  const unique = [...new Set(keys.filter(Boolean))];
  if (unique.length === 0) {
    return {
      values: new Map(),
      backend: "none",
      degraded: !backends.redis.configured && !backends.postgres.configured,
    };
  }

  if (backends.redis.configured) {
    try {
      const values = await readRedis({ keys: unique, config: backends.redis, fetchImpl });
      return { values, backend: "redis", degraded: false };
    } catch {
      if (!backends.postgres.configured) {
        return { values: new Map(), backend: "redis-error", degraded: true };
      }
    }
  }

  if (backends.postgres.configured) {
    const now = Date.now();
    if (!pool && !breakerAllows(now)) {
      return { values: new Map(), backend: "postgres-breaker", degraded: true };
    }
    try {
      const values = await readPostgres({ keys: unique, pool, env });
      return { values, backend: "postgres", degraded: false };
    } catch {
      if (!pool) tripBreaker(now);
      return { values: new Map(), backend: "postgres-error", degraded: true };
    }
  }

  return { values: new Map(), backend: "none", degraded: true };
}

async function incrementRedis({ key, ttlSeconds, config, fetchImpl = null }) {
  const fetcher = fetchImpl || globalThis.fetch;
  const response = await fetcher(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(ttlSeconds), "NX"],
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`COUNTER_REDIS_HTTP_${response.status}`);
  const payload = await response.json();
  const value = Number(Array.isArray(payload) ? payload[0]?.result : NaN);
  if (!Number.isFinite(value)) throw new Error("COUNTER_REDIS_INVALID_RESPONSE");
  return value;
}

async function readRedis({ keys, config, fetchImpl = null }) {
  const fetcher = fetchImpl || globalThis.fetch;
  const response = await fetcher(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(keys.map((key) => ["GET", key])),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`COUNTER_REDIS_HTTP_${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload)) throw new Error("COUNTER_REDIS_INVALID_RESPONSE");
  const values = new Map();
  keys.forEach((key, index) => {
    const raw = payload[index]?.result;
    const value = raw === null || raw === undefined ? 0 : Number(raw);
    if (Number.isFinite(value)) values.set(key, value);
  });
  return values;
}

async function incrementPostgres({ key, ttlSeconds, now, pool, env = process.env }) {
  const executor = pool || getCounterPool(env);
  const expiresAt = new Date(now + Math.max(60, Number(ttlSeconds) || 60) * 1000);
  const result = await executor.query(INCREMENT_SQL, [key, expiresAt]);
  const value = Number(result?.rows?.[0]?.value);
  if (!Number.isFinite(value)) throw new Error("COUNTER_POSTGRES_INVALID_RESPONSE");
  return value;
}

async function readPostgres({ keys, pool, env = process.env }) {
  const executor = pool || getCounterPool(env);
  const result = await executor.query(READ_SQL, [keys]);
  const values = new Map();
  for (const row of result?.rows || []) {
    const value = Number(row?.value);
    if (row?.key && Number.isFinite(value)) values.set(row.key, value);
  }
  return values;
}
