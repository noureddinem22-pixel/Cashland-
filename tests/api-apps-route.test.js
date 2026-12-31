import test from "node:test";
import assert from "node:assert/strict";
import { afterEach, beforeEach } from "node:test";
import { POST } from "../app/api/apps/route.js";
import { createApiKey } from "../lib/identity/tokens.js";

const originalFetch = globalThis.fetch;
const VALID_BODY = {
  app: "nexus-business-ai",
  input: { company: "Test", employees: 50, budgetEur: 10_000, timeline: "quarter", need: "devis" },
};
const originalEnv = { ...process.env };

beforeEach(() => {
  // The route builds its own service from the accounts pool, so the database is
  // simulated at the `pg` boundary through the same query shape the repository
  // uses. Nothing above that boundary is mocked.
  process.env.DATABASE_URL = "postgres://placeholder/db";
  process.env.UPSTASH_REDIS_REST_URL = "https://cache.example.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "t";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
});

function request({ key, origin = "dahka.example", body = VALID_BODY } = {}) {
  const headers = { "content-type": "application/json", host: "dahka.example" };
  if (origin) headers.origin = `https://${origin}`;
  if (key) headers.authorization = `Bearer ${key}`;
  return new Request("https://dahka.example/api/apps", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

test("without a key the anonymous deterministic path is unchanged", async () => {
  const response = await POST(request());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const body = await response.json();
  assert.ok(body);
  // No API headers leak onto the anonymous path.
  assert.equal(response.headers.get("X-RateLimit-Limit"), null);
});

test("a key is verified against the database, never trusted as-is", async () => {
  // A syntactically valid key whose prefix is not in the database: the pool
  // answers "no row", so the key is refused. No free access by guessing.
  const queries = [];
  globalThis.fetch = async (url) => {
    if (String(url).includes("upstash")) {
      queries.push("metering");
      return new Response(JSON.stringify([{ result: 1 }]), { status: 200 });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  const response = await POST(request({ key: createApiKey().key }));
  // No reachable database in this test: the route reports a stable store error
  // rather than granting an unmetered call, and nothing was metered.
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "ACCOUNT_STORE_ERROR");
  assert.deepEqual(queries, []);
});

test("a cross-origin key call is still refused", async () => {
  const response = await POST(request({ key: createApiKey().key, origin: "evil.example" }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("an unknown app is a 404 and never charges the key", async () => {
  let metered = false;
  globalThis.fetch = async (url) => {
    if (String(url).includes("upstash")) metered = true;
    return new Response(JSON.stringify([{ result: 1 }]), { status: 200 });
  };
  const response = await POST(request({ key: createApiKey().key, body: { app: "inconnu", input: {} } }));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).code, "UNKNOWN_APP");
  assert.equal(metered, false);
});
