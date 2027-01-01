import test from "node:test";
import assert from "node:assert/strict";
import { afterEach } from "node:test";
import {
  apiAccessForPlan,
  apiQuotaForPlan,
  getApiProduct,
  listApiProducts,
  nextUtcMonthStart,
  utcMonth,
} from "../lib/api-products/registry.js";
import {
  consumeApiRequest,
  getMeteringConfig,
  meteringKey,
  readApiUsage,
} from "../lib/api-products/metering.js";

const originalFetch = globalThis.fetch;
const NOW = Date.parse("2026-12-31T12:00:00.000Z");
const REDIS_ENV = {
  UPSTASH_REDIS_REST_URL: "https://cache.example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "t",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("the meter period is the UTC calendar month", () => {
  assert.equal(utcMonth(NOW), "2026-12");
  assert.equal(
    new Date(nextUtcMonthStart(NOW)).toISOString(),
    "2027-01-01T00:00:00.000Z",
  );
  assert.equal(meteringKey("abc", "2026-12"), "dahka:api:abc:2026-12");
  // A key id can never inject a separator into the Redis key.
  assert.equal(meteringKey("a:b c", "2026-12"), "dahka:api:a_b_c:2026-12");
});

test("quotas are declared per plan and the free plan has no API", () => {
  assert.equal(apiQuotaForPlan("free"), 0);
  assert.equal(apiQuotaForPlan("pro"), 5_000);
  assert.equal(apiQuotaForPlan("business"), 50_000);
  assert.equal(apiQuotaForPlan("enterprise"), null);
  assert.equal(apiQuotaForPlan("inconnu"), 0);

  assert.deepEqual(apiAccessForPlan("free"), {
    enabled: false,
    monthlyQuota: 0,
    overageAllowed: false,
  });
  assert.equal(apiAccessForPlan("pro").enabled, true);
  assert.equal(apiAccessForPlan("business").overageAllowed, true);
  assert.equal(apiAccessForPlan("pro").overageAllowed, false);
  assert.equal(apiAccessForPlan("enterprise").enabled, true);
});

test("the registry describes what the product really is", () => {
  const product = getApiProduct("apps");
  assert.equal(product.path, "/api/apps");
  assert.equal(product.method, "POST");
  assert.match(product.description, /[Aa]ucun modèle/);
  assert.equal(getApiProduct("inexistant"), null);
  assert.deepEqual(
    listApiProducts().map((entry) => entry.id),
    ["apps"],
  );
});

test("without Upstash a request is allowed but flagged degraded", async () => {
  const result = await consumeApiRequest({
    apiKeyId: "k1",
    quota: 10,
    env: {},
    now: NOW,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
  assert.equal(result.used, null);
  assert.equal(result.store, "none");
  assert.equal(result.resetAt, "2027-01-01T00:00:00.000Z");
});

test("with Upstash the counter increments and the quota is enforced", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    const used = calls.length;
    return new Response(JSON.stringify([{ result: used }, { result: 1 }]), {
      status: 200,
    });
  };
  const config = getMeteringConfig(REDIS_ENV);
  assert.equal(config.configured, true);

  const first = await consumeApiRequest({ apiKeyId: "k1", quota: 2, config, now: NOW });
  assert.equal(first.allowed, true);
  assert.equal(first.used, 1);
  assert.equal(first.remaining, 1);
  assert.equal(first.degraded, false);

  await consumeApiRequest({ apiKeyId: "k1", quota: 2, config, now: NOW });
  const third = await consumeApiRequest({ apiKeyId: "k1", quota: 2, config, now: NOW });
  assert.equal(third.allowed, false);
  assert.equal(third.used, 3);
  assert.equal(third.remaining, 0);

  assert.equal(calls[0].url, "https://cache.example.upstash.io/pipeline");
  assert.deepEqual(calls[0].body[0], ["INCR", "dahka:api:k1:2026-12"]);
  // 12:00 UTC on 31 December leaves 12 hours before the counter expires.
  assert.deepEqual(calls[0].body[1].slice(0, 3), [
    "EXPIRE",
    "dahka:api:k1:2026-12",
    "43200",
  ]);
});

test("an enterprise plan without application cap is never refused", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify([{ result: 999_999 }]), { status: 200 });
  const result = await consumeApiRequest({
    apiKeyId: "k1",
    quota: null,
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.remaining, null);
});

test("a Redis outage or garbage answer degrades instead of failing the caller", async () => {
  globalThis.fetch = async () => {
    throw new Error("ECONNREFUSED");
  };
  const offline = await consumeApiRequest({
    apiKeyId: "k1",
    quota: 1,
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.equal(offline.allowed, true);
  assert.equal(offline.degraded, true);

  globalThis.fetch = async () =>
    new Response(JSON.stringify([{ result: "pas-un-nombre" }]), { status: 200 });
  const garbage = await consumeApiRequest({
    apiKeyId: "k1",
    quota: 1,
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.equal(garbage.allowed, true);
  assert.equal(garbage.degraded, true);

  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const broken = await consumeApiRequest({
    apiKeyId: "k1",
    quota: 1,
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.equal(broken.allowed, true);
  assert.equal(broken.degraded, true);
});

test("reading usage never increments and reports every key", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push(JSON.parse(options.body));
    return new Response(
      JSON.stringify([{ result: "7" }, { result: null }, { result: 12 }]),
      { status: 200 },
    );
  };
  const result = await readApiUsage({
    apiKeys: [
      { id: "k1", prefix: "aaaaaaaa", name: "A", quota: 10 },
      { id: "k2", prefix: "bbbbbbbb", name: "B", quota: 10 },
      { id: "k3", prefix: "cccccccc", name: "C", quota: null },
    ],
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.deepEqual(calls[0], [
    ["GET", "dahka:api:k1:2026-12"],
    ["GET", "dahka:api:k2:2026-12"],
    ["GET", "dahka:api:k3:2026-12"],
  ]);
  assert.equal(result.month, "2026-12");
  assert.equal(result.degraded, false);
  assert.deepEqual(
    result.usage.map((entry) => entry.used),
    [7, 0, 12],
  );
  assert.equal(result.usage[0].remaining, 3);
  assert.equal(result.usage[2].remaining, null);
});

test("reading usage without a store or without keys stays honest", async () => {
  const empty = await readApiUsage({ apiKeys: [], env: {}, now: NOW });
  assert.deepEqual(empty.usage, []);
  assert.equal(empty.degraded, true);

  const noStore = await readApiUsage({
    apiKeys: [{ id: "k1", prefix: "aaaa", name: "A", quota: 5 }],
    env: {},
    now: NOW,
  });
  assert.equal(noStore.degraded, true);
  assert.equal(noStore.usage[0].used, null);

  globalThis.fetch = async () => {
    throw new Error("down");
  };
  const outage = await readApiUsage({
    apiKeys: [{ id: "k1", prefix: "aaaa", name: "A", quota: 5 }],
    config: getMeteringConfig(REDIS_ENV),
    now: NOW,
  });
  assert.equal(outage.degraded, true);
  assert.equal(outage.usage[0].used, null);
});

test("with only a database the monthly quota is really enforced", async () => {
  const pool = {
    counters: new Map(),
    async query(sql, params = []) {
      if (/INSERT INTO dahka_ops\.counters/i.test(sql)) {
        const [key, expiresAt] = params;
        const current = this.counters.get(key);
        const expired = !current || current.expiresAt <= new Date();
        const value = expired ? 1 : current.value + 1;
        this.counters.set(key, {
          value,
          expiresAt: expired ? expiresAt : current.expiresAt,
        });
        return { rows: [{ value: String(value) }] };
      }
      return { rows: [] };
    },
  };
  const saved = { ...process.env };
  process.env.DATABASE_URL = "postgres://user:placeholder@db.test:5432/app";
  delete process.env.POSTGRES_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  try {
    const { setAccountsPoolForTesting } = await import("../lib/accounts/db.js");
    setAccountsPoolForTesting(pool);
    const env = { DATABASE_URL: process.env.DATABASE_URL };
    // A fixed NOW would be a past instant: the fake window would look expired on
    // every hit and the test would prove nothing about the increment.
    const now = Date.now();

    const first = await consumeApiRequest({ apiKeyId: "k9", quota: 2, env, now });
    assert.equal(first.allowed, true);
    assert.equal(first.used, 1);
    assert.equal(first.degraded, false);
    assert.equal(first.store, "postgres");

    await consumeApiRequest({ apiKeyId: "k9", quota: 2, env, now });
    const third = await consumeApiRequest({ apiKeyId: "k9", quota: 2, env, now });
    assert.equal(third.allowed, false);
    assert.equal(third.remaining, 0);
  } finally {
    const { setAccountsPoolForTesting } = await import("../lib/accounts/db.js");
    setAccountsPoolForTesting(null);
    for (const key of Object.keys(process.env)) {
      if (!(key in saved)) delete process.env[key];
    }
    Object.assign(process.env, saved);
  }
});
