import assert from "node:assert/strict";
import test from "node:test";
import {
  getCounterBackends,
  incrementCounter,
  readCounters,
} from "../lib/kv/counters.js";

const REDIS_ENV = {
  UPSTASH_REDIS_REST_URL: "https://cache.example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "t",
};
const PG_ENV = { DATABASE_URL: "postgres://user:placeholder@db.test:5432/app" };

function createFakePool() {
  const rows = new Map();
  const queries = [];
  return {
    rows,
    queries,
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (/INSERT INTO dahka_ops\.counters/i.test(sql)) {
        const [key, expiresAt] = params;
        const current = rows.get(key);
        const expired = !current || current.expiresAt <= new Date();
        const value = expired ? 1 : current.value + 1;
        rows.set(key, { value, expiresAt: expired ? expiresAt : current.expiresAt });
        return { rows: [{ value: String(value) }] };
      }
      if (/SELECT key, value/i.test(sql)) {
        const keys = params[0] || [];
        return {
          rows: keys
            .filter((key) => rows.has(key))
            .map((key) => ({ key, value: String(rows.get(key).value) })),
        };
      }
      return { rows: [] };
    },
  };
}

test("the backends are chosen from what is actually configured", () => {
  assert.equal(getCounterBackends({}).redis.configured, false);
  assert.equal(getCounterBackends({}).postgres.configured, false);
  assert.equal(getCounterBackends(PG_ENV).postgres.configured, true);
  assert.equal(getCounterBackends(REDIS_ENV).redis.configured, true);
});

test("without any backend the counter degrades instead of pretending", async () => {
  const result = await incrementCounter({ key: "k", ttlSeconds: 60, env: {} });
  assert.deepEqual(result, { value: null, backend: "none", degraded: true });
  const read = await readCounters({ keys: ["k"], env: {} });
  assert.equal(read.degraded, true);
  assert.equal(read.values.size, 0);
});

test("PostgreSQL counts, keeps the window fixed and reads back", async () => {
  const pool = createFakePool();
  const first = await incrementCounter({
    key: "dahka:api:k1:2027-01",
    ttlSeconds: 3600,
    env: PG_ENV,
    pool,
  });
  const second = await incrementCounter({
    key: "dahka:api:k1:2027-01",
    ttlSeconds: 3600,
    env: PG_ENV,
    pool,
  });
  assert.deepEqual(first, { value: 1, backend: "postgres", degraded: false });
  assert.deepEqual(second, { value: 2, backend: "postgres", degraded: false });

  const read = await readCounters({ keys: ["dahka:api:k1:2027-01"], env: PG_ENV, pool });
  assert.equal(read.backend, "postgres");
  assert.equal(read.values.get("dahka:api:k1:2027-01"), 2);

  // A second hit never extends the window: the expiry written first is kept.
  const expiresAt = [...pool.rows.values()][0].expiresAt;
  await incrementCounter({
    key: "dahka:api:k1:2027-01",
    ttlSeconds: 60,
    env: PG_ENV,
    pool,
  });
  assert.equal([...pool.rows.values()][0].expiresAt, expiresAt);
});

test("an expired window starts again at one", async () => {
  const pool = createFakePool();
  await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV, pool });
  pool.rows.get("k").expiresAt = new Date(Date.now() - 1000);
  const result = await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV, pool });
  assert.equal(result.value, 1);
});

test("Redis wins when both are configured, and PostgreSQL takes over on a Redis outage", async () => {
  const pool = createFakePool();
  const both = { ...REDIS_ENV, ...PG_ENV };

  const viaRedis = await incrementCounter({
    key: "k",
    ttlSeconds: 60,
    env: both,
    pool,
    fetchImpl: async () => Response.json([{ result: 7 }, { result: 1 }]),
  });
  assert.equal(viaRedis.backend, "redis");
  assert.equal(viaRedis.value, 7);
  assert.equal(pool.queries.length, 0);

  const fallback = await incrementCounter({
    key: "k",
    ttlSeconds: 60,
    env: both,
    pool,
    fetchImpl: async () => {
      throw new Error("cache down");
    },
  });
  assert.equal(fallback.backend, "postgres");
  assert.equal(fallback.value, 1);
});

test("a database outage degrades open instead of throwing", async () => {
  const pool = {
    async query() {
      throw new Error("connection refused");
    },
  };
  const result = await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV, pool });
  assert.deepEqual(result, { value: null, backend: "postgres-error", degraded: true });
  const read = await readCounters({ keys: ["k"], env: PG_ENV, pool });
  assert.equal(read.degraded, true);
});

test("a failing database trips the breaker so the next calls cost nothing", async () => {
  const {
    getCounterBreakerState,
    resetCounterBreakerForTesting,
    setCounterPoolForTesting,
  } = await import("../lib/kv/counters.js");
  resetCounterBreakerForTesting();
  let queries = 0;
  setCounterPoolForTesting({
    async query() {
      queries += 1;
      throw new Error("connect ECONNREFUSED");
    },
  });
  try {
    const first = await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV });
    assert.equal(first.backend, "postgres-error");
    assert.equal(getCounterBreakerState(), "open");

    const second = await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV });
    assert.equal(second.backend, "postgres-breaker");
    assert.equal(second.degraded, true);
    // The dead database is not queried again: the chat keeps its latency.
    assert.equal(queries, 1);
  } finally {
    resetCounterBreakerForTesting();
  }
});

test("the breaker closes again after its cooldown", async () => {
  const { resetCounterBreakerForTesting, setCounterPoolForTesting } =
    await import("../lib/kv/counters.js");
  resetCounterBreakerForTesting();
  setCounterPoolForTesting({
    async query() {
      throw new Error("down");
    },
  });
  try {
    await incrementCounter({ key: "k", ttlSeconds: 60, env: PG_ENV, now: 1_000 });
    const duringCooldown = await incrementCounter({
      key: "k",
      ttlSeconds: 60,
      env: PG_ENV,
      now: 2_000,
    });
    assert.equal(duringCooldown.backend, "postgres-breaker");
    const afterCooldown = await incrementCounter({
      key: "k",
      ttlSeconds: 60,
      env: PG_ENV,
      now: 1_000 + 30_000 + 1,
    });
    assert.equal(afterCooldown.backend, "postgres-error");
  } finally {
    resetCounterBreakerForTesting();
  }
});
