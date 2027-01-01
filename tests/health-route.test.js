import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/api/health/route.js";

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("reports ok when worker and bindings are healthy", async () => {
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
      inference: "ok",
      model: "test-model",
      version: "1.0.0",
    });
  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.status, "ok");
  assert.equal(data.ready, true);
  assert.equal(data.engineConfigured, true);
  assert.equal(data.rateLimiterConfigured, true);
});

test("reports degraded but ready when only the rate limiter is missing", async () => {
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "missing",
    });
  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.status, "degraded");
  assert.equal(data.ready, true);
  assert.equal(data.rateLimiterConfigured, false);
});

test("reports unavailable when the AI binding is missing", async () => {
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "missing",
      chatLimiter: "configured",
    });
  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.status, "unavailable");
  assert.equal(data.ready, false);
});

test("reports unreachable when the worker cannot be reached", async () => {
  globalThis.fetch = async () => {
    throw new Error("connection refused");
  };
  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.ready, false);
  assert.equal(data.engine, "unreachable");
});

test("the new subsystems are reported, not assumed", async () => {
  const saved = { ...process.env };
  process.env.DATABASE_URL = "postgres://placeholder/db";
  process.env.UPSTASH_REDIS_REST_URL = "https://cache.example.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "t";
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
      inference: "ok",
    });
  try {
    const data = await (await GET()).json();
    assert.deepEqual(data.subsystems, {
      identity: { storeConfigured: true, apiKeys: true, source: "DATABASE_URL" },
      apiProducts: { enabled: true, metering: "configured", meteringBackend: "redis" },
    });
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in saved)) delete process.env[key];
    }
    Object.assign(process.env, saved);
  }
});

test("without a store the API reports itself disabled and the meter degraded", async () => {
  const saved = { ...process.env };
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  globalThis.fetch = async () => {
    throw new Error("worker injoignable");
  };
  try {
    const data = await (await GET()).json();
    assert.equal(data.status, "unavailable");
    assert.deepEqual(data.subsystems, {
      identity: { storeConfigured: false, apiKeys: false, source: null },
      apiProducts: { enabled: false, metering: "degraded", meteringBackend: "none" },
    });
  } finally {
    Object.assign(process.env, saved);
  }
});

test("a deployment with only a database still enforces its metering", async () => {
  const saved = { ...process.env };
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.POSTGRES_URL = "postgres://placeholder/db";
  delete process.env.DATABASE_URL;
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
      inference: "ok",
    });
  try {
    const data = await (await GET()).json();
    assert.deepEqual(data.subsystems.apiProducts, {
      enabled: true,
      metering: "configured",
      meteringBackend: "postgres",
    });
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in saved)) delete process.env[key];
    }
    Object.assign(process.env, saved);
  }
});

test("the database probe also says whether the quota meter can reach it", async () => {
  const saved = { ...process.env };
  process.env.POSTGRES_URL = "postgres://placeholder/db";
  delete process.env.DATABASE_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
      inference: "ok",
    });
  try {
    const response = await GET(new Request("https://dahka.example/api/health?db=1"));
    const data = await response.json();
    assert.equal(data.subsystems.apiProducts.meteringBackend, "postgres");
    assert.equal(data.subsystems.apiProducts.meteringReachable, false);
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in saved)) delete process.env[key];
    }
    Object.assign(process.env, saved);
  }
});
