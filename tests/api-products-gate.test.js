import test from "node:test";
import assert from "node:assert/strict";
import { afterEach } from "node:test";
import { createApiGate } from "../lib/api-products/gate.js";
import { createApiUsageHandler } from "../lib/api-products/usage-handler.js";
import { createApiKey, hashToken } from "../lib/identity/tokens.js";

const originalFetch = globalThis.fetch;
const NOW = Date.parse("2026-12-31T12:00:00.000Z");
const DB_ENV = { DATABASE_URL: "postgres://placeholder/db" };
const REDIS_ENV = {
  ...DB_ENV,
  UPSTASH_REDIS_REST_URL: "https://cache.example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "t",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

/** A service double only for `authenticateApiKey`; the rest is never called. */
function fakeIdentity({ plan = "pro", keyId = "key-1", ok = true } = {}) {
  return {
    async authenticateApiKey({ key } = {}) {
      if (!ok || !key) return { ok: false, status: 401, code: "API_KEY_INVALID" };
      return { ok: true, status: 200, account: { id: "acc-1", plan, seats: 1, apiKeyId: keyId } };
    },
  };
}

function apiRequest(key, { method = "POST" } = {}) {
  const headers = { "content-type": "application/json" };
  if (key) headers.authorization = `Bearer ${key}`;
  return new Request("https://dahka.example/api/apps", {
    method,
    headers,
    body: method === "POST" ? JSON.stringify({ app: "marge", input: {} }) : undefined,
  });
}

test("a missing, unknown or revoked key is refused with API_KEY_INVALID", async () => {
  const gate = createApiGate({ service: fakeIdentity(), env: DB_ENV, now: () => NOW });

  const anonymous = await gate.authorize(apiRequest(null));
  assert.equal(anonymous.ok, false);
  assert.equal(anonymous.response.status, 401);
  assert.equal((await anonymous.response.json()).code, "API_KEY_INVALID");

  const revokedGate = createApiGate({ service: fakeIdentity({ ok: false }), env: DB_ENV, now: () => NOW });
  const revoked = await revokedGate.authorize(apiRequest(createApiKey().key));
  assert.equal(revoked.ok, false);
  assert.equal(revoked.response.status, 401);
});

test("a plan without API access is refused, and the plan is not secret", async () => {
  const gate = createApiGate({ service: fakeIdentity({ plan: "free" }), env: DB_ENV, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key));
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 403);
  const body = await result.response.json();
  assert.equal(body.code, "API_NOT_INCLUDED");
  assert.equal(body.plan, "free");
});

test("without a database the metered API fails closed", async () => {
  const gate = createApiGate({ service: fakeIdentity(), env: {}, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key));
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 503);
  assert.equal((await result.response.json()).code, "ACCOUNTS_UNAVAILABLE");
});

test("an allowed call carries the rate-limit headers of the real counter", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify([{ result: 42 }, { result: 1 }]), { status: 200 });
  const gate = createApiGate({ service: fakeIdentity(), env: REDIS_ENV, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key));
  assert.equal(result.ok, true);
  assert.equal(result.headers["X-RateLimit-Limit"], "5000");
  assert.equal(result.headers["X-RateLimit-Remaining"], "4958");
  assert.equal(result.headers["X-RateLimit-Reset"], "2027-01-01T00:00:00.000Z");
  assert.equal(result.headers["X-API-Product"], "apps");
  assert.equal(result.headers["X-RateLimit-Degraded"], undefined);
  assert.equal(result.meta.used, 42);
});

test("over quota is a 429 with Retry-After pointing at the reset", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify([{ result: 5001 }, { result: 1 }]), { status: 200 });
  const gate = createApiGate({ service: fakeIdentity(), env: REDIS_ENV, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key));
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 429);
  const body = await result.response.json();
  assert.equal(body.code, "QUOTA_EXCEEDED");
  assert.equal(body.quota, 5000);
  assert.equal(body.used, 5001);
  assert.equal(result.response.headers.get("Cache-Control"), "no-store");
  // 12 hours to the next UTC month.
  assert.equal(result.response.headers.get("Retry-After"), "43200");
  assert.equal(result.response.headers.get("X-RateLimit-Remaining"), "0");
});

test("a degraded meter still serves the call but says so", async () => {
  const gate = createApiGate({ service: fakeIdentity(), env: DB_ENV, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key));
  assert.equal(result.ok, true);
  assert.equal(result.headers["X-RateLimit-Degraded"], "true");
  assert.equal(result.headers["X-RateLimit-Remaining"], "unknown");
});

test("an unknown product is a 404, never an unauthenticated free call", async () => {
  const gate = createApiGate({ service: fakeIdentity(), env: DB_ENV, now: () => NOW });
  const result = await gate.authorize(apiRequest(createApiKey().key), { productId: "inconnu" });
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 404);
});

test("the usage handler reports the plan, the quota and each key", async () => {
  const key = createApiKey();
  const seen = [];
  const service = {
    async listApiKeys() {
      return { ok: true, keys: [{ id: "k1", prefix: key.prefix, name: "CI", key_hash: hashToken(key.key) }] };
    },
    async currentUser() {
      return { ok: true, user: { plan: "business" } };
    },
  };
  const handler = createApiUsageHandler({
    service,
    env: REDIS_ENV,
    usage: async ({ apiKeys }) => {
      seen.push(apiKeys);
      return {
        month: "2026-12",
        resetAt: "2027-01-01T00:00:00.000Z",
        degraded: false,
        usage: apiKeys.map((entry) => ({ id: entry.id, used: 12, remaining: entry.quota - 12, quota: entry.quota })),
      };
    },
  });
  const request = new Request("https://dahka.example/api/account/usage", {
    headers: { cookie: "dahka_session=jeton" },
  });
  const response = await handler.usage(request);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "business");
  assert.equal(body.quota, 50_000);
  assert.equal(body.access.overageAllowed, true);
  assert.deepEqual(body.products, [{ id: "apps", path: "/api/apps", method: "POST" }]);
  assert.equal(body.usage[0].remaining, 50_000 - 12);
  assert.equal(seen[0][0].quota, 50_000);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("the usage handler refuses a cross-origin call and an expired session", async () => {
  const handler = createApiUsageHandler({ service: {}, env: REDIS_ENV, usage: async () => ({ usage: [] }) });
  const crossOrigin = await handler.usage(
    new Request("https://dahka.example/api/account/usage", { headers: { origin: "https://evil.example" } }),
  );
  assert.equal(crossOrigin.status, 403);
  assert.equal((await crossOrigin.json()).code, "CROSS_ORIGIN_FORBIDDEN");

  const expired = createApiUsageHandler({
    service: { async listApiKeys() { return { ok: false, status: 401, code: "SESSION_REQUIRED" }; } },
    env: REDIS_ENV,
  });
  const response = await expired.usage(new Request("https://dahka.example/api/account/usage"));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "SESSION_REQUIRED");

  const closed = createApiUsageHandler({ service: {}, env: {} });
  const noDb = await closed.usage(new Request("https://dahka.example/api/account/usage"));
  assert.equal(noDb.status, 503);
  assert.equal((await noDb.json()).code, "ACCOUNTS_UNAVAILABLE");
});

test("POSTGRES_URL alone opens the API gate and the usage view", async () => {
  // The Vercel Postgres integration publishes POSTGRES_URL, not DATABASE_URL.
  // A direct `env.DATABASE_URL` check declared the paid API closed while the
  // database was configured, so the gate and the usage view must follow the one
  // rule: isDatabaseConfigured (POSTGRES_URL, then DATABASE_URL).
  const service = {
    async listApiKeys() {
      return { ok: false, status: 401, code: "SESSION_REQUIRED" };
    },
    async currentUser() {
      return { ok: false, status: 401, code: "SESSION_REQUIRED" };
    },
  };
  const env = { POSTGRES_URL: "postgres://placeholder/db" };

  const handler = createApiUsageHandler({ service, env });
  const usage = await handler.usage(
    new Request("https://dahka.example/api/account/usage", {
      headers: { origin: "https://dahka.example", host: "dahka.example" },
    }),
  );
  // Reaches the session layer instead of refusing on a missing DATABASE_URL.
  assert.equal(usage.status, 401);
  assert.equal((await usage.json()).code, "SESSION_REQUIRED");

  const gate = createApiGate({ service, env, now: () => 0 });
  const result = await gate.authorize(
    new Request("https://dahka.example/api/apps", {
      method: "POST",
      headers: { origin: "https://dahka.example", host: "dahka.example" },
    }),
  );
  assert.equal(result.ok, false);
  assert.notEqual((await result.response.clone().json()).code, "ACCOUNTS_UNAVAILABLE");
});
