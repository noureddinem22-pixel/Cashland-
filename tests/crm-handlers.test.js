import test from "node:test";
import assert from "node:assert/strict";
import { createCrmHandlers } from "../lib/crm/handlers.js";

const tenantId = "2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10";
const env = { AI_CORE_INTERNAL_TOKEN: "test-secret", CRM_ENABLED: "true", DATABASE_URL: "postgres://test" };

function request(path, { method = "GET", body, token = "test-secret" } = {}) {
  return new Request(`https://example.test/api/crm${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function makePool(responses = []) {
  const calls = [];
  const client = {
    query: async (sql, params) => {
      calls.push({ sql: String(sql).trim(), params });
      if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(String(sql).trim())) return { rows: [], rowCount: 0 };
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next ?? { rows: [], rowCount: 0 };
    },
    release() { calls.push({ release: true }); },
  };
  return { calls, connect: async () => client };
}

test("CRM handlers fail closed without internal bearer authentication", async () => {
  const handlers = createCrmHandlers({ getPool: () => makePool(), env });
  const result = await handlers.GET(request(`?tenantId=${tenantId}&actorSubject=user:1`, { token: "wrong" }));
  assert.equal(result.status, 401);
  assert.deepEqual(await result.json(), { error: "UNAUTHORIZED" });
});

test("CRM GET requires valid tenant and actor identity", async () => {
  const handlers = createCrmHandlers({ getPool: () => makePool(), env });
  const result = await handlers.GET(request("?tenantId=bad&actorSubject=user:1"));
  assert.equal(result.status, 400);
});

test("CRM POST rejects invalid stage before opening a database connection", async () => {
  const pool = makePool();
  const handlers = createCrmHandlers({ getPool: () => pool, env });
  const result = await handlers.POST(request("", {
    method: "POST",
    body: { tenantId, actorSubject: "user:1", companyName: "Example", title: "Test", stage: "send-spam" },
  }));
  assert.equal(result.status, 400);
  assert.equal(pool.calls.length, 0);
});

test("CRM POST stores prospect as research with contact disabled and audits it", async () => {
  const pool = makePool([
    { rows: [{ role: "owner" }] },
    { rows: [{ id: "company-1", name: "Example SARL" }] },
    { rows: [{ id: "lead-1", company_id: "company-1", stage: "research", consent_status: "unknown", contact_allowed: false }] },
    { rows: [], rowCount: 1 },
  ]);
  const handlers = createCrmHandlers({ getPool: () => pool, env });
  const result = await handlers.POST(request("", {
    method: "POST",
    body: {
      tenantId, actorSubject: "user:1", companyName: "Example SARL", title: "Prospect à qualifier",
      sector: "transport", source: "public_directory", sourceUrl: "https://example.test/company",
    },
  }));
  assert.equal(result.status, 201);
  const payload = await result.json();
  assert.equal(payload.lead.contact_allowed, false);
  assert.equal(payload.lead.consent_status, "unknown");
  assert.ok(pool.calls.some((call) => /set_config\('dahka.tenant_id'/.test(call.sql)));
  assert.ok(pool.calls.some((call) => /crm\.audit_events/.test(call.sql)));
  assert.ok(pool.calls.some((call) => /^COMMIT$/i.test(call.sql)));
});

test("CRM POST refuses a member without a write role", async () => {
  const pool = makePool([{ rows: [{ role: "viewer" }] }]);
  const handlers = createCrmHandlers({ getPool: () => pool, env });
  const result = await handlers.POST(request("", {
    method: "POST",
    body: { tenantId, actorSubject: "user:1", companyName: "Example", title: "Lead" },
  }));
  assert.equal(result.status, 403);
  assert.ok(pool.calls.some((call) => /^ROLLBACK$/i.test(call.sql)));
});

test("CRM runtime remains disabled unless explicitly enabled", async () => {
  const handlers = createCrmHandlers({ getPool: () => makePool(), env: { ...env, CRM_ENABLED: "false" } });
  const result = await handlers.GET(request(`?tenantId=${tenantId}&actorSubject=user:1`));
  assert.equal(result.status, 403);
});
