import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createBillingWebhookHandler } from "../lib/billing/webhook-handler.js";

const WEBHOOK_SECRET = `whsec_${Buffer.from("polar-webhook-secret-1234").toString("base64")}`;

function baseEnv(overrides = {}) {
  return {
    BILLING_ENABLED: "true",
    BILLING_PROVIDER: "polar",
    BILLING_COOKIE_SECRET: "s".repeat(40),
    POLAR_ACCESS_TOKEN: "polar_oat_test",
    POLAR_PRODUCT_PRO_MONTHLY: "prod_monthly",
    POLAR_PRODUCT_PRO_YEARLY: "prod_yearly",
    POLAR_WEBHOOK_SECRET: WEBHOOK_SECRET,
    ...overrides,
  };
}

function signedRequest(body, { id = "msg_1", ts } = {}) {
  const timestamp = ts ?? Math.floor(Date.now() / 1000);
  const key = Buffer.from(WEBHOOK_SECRET.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new Request("https://dahka.test/api/billing/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": `v1,${signature}`,
    },
    body,
  });
}

function makePool({ rowCount = 1, fail = false } = {}) {
  const calls = [];
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (fail) throw new Error("db down");
      return { rows: [], rowCount };
    },
  };
}

const EVENT = JSON.stringify({
  type: "subscription.created",
  data: { id: "sub_1" },
});

test("stores the raw event when accounts are enabled", async () => {
  const pool = makePool();
  const POST = createBillingWebhookHandler({
    env: baseEnv({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { received: true, duplicate: false, projected: false });
  assert.equal(pool.calls.length, 1);
  assert.match(pool.calls[0].sql, /insert into dahka_billing\.webhook_events/);
  assert.deepEqual(pool.calls[0].params.slice(0, 2), ["msg_1", "subscription.created"]);
});

test("projects a polar subscription when accounts are enabled", async () => {
  const pool = {
    query: async (sql) => {
      if (sql.includes("insert into dahka_billing.customers")) {
        return { rows: [{ id: "cust_row_1" }], rowCount: 1 };
      }
      if (sql.includes("insert into dahka_billing.subscriptions")) {
        return { rows: [{ id: "sub_row_1" }], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    },
  };
  const POST = createBillingWebhookHandler({
    env: baseEnv({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const body = JSON.stringify({
    type: "subscription.updated",
    data: {
      id: "sub_1",
      status: "active",
      customer_id: "cus_1",
      customer: { email: "buyer@example.com" },
      product_id: "prod_monthly",
      current_period_end: "2027-01-14T00:00:00Z",
    },
  });

  const response = await POST(signedRequest(body, { id: "msg_project" }));
  const data = await response.json();

  assert.equal(response.status, 202);
  assert.equal(data.projected, true);
});

test("acknowledges a duplicate delivery without failing", async () => {
  const pool = makePool({ rowCount: 0 });
  const POST = createBillingWebhookHandler({
    env: baseEnv({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { received: true, duplicate: true, projected: false });
});

test("returns 503 so the provider retries when the store is unavailable", async () => {
  const pool = makePool({ fail: true });
  const POST = createBillingWebhookHandler({
    env: baseEnv({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "WEBHOOK_STORE_UNAVAILABLE",
  });
});

test("keeps the audit-only behaviour when accounts are disabled", async () => {
  const pool = makePool();
  const POST = createBillingWebhookHandler({
    env: baseEnv(),
    getPool: () => pool,
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { received: true });
  assert.equal(pool.calls.length, 0);
});

test("requires DATABASE_URL even when ACCOUNTS_ENABLED is true", async () => {
  const pool = makePool();
  const POST = createBillingWebhookHandler({
    env: baseEnv({ ACCOUNTS_ENABLED: "true" }),
    getPool: () => pool,
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 202);
  assert.equal(pool.calls.length, 0);
});

test("rejects an invalid signature before touching the database", async () => {
  const pool = makePool();
  const POST = createBillingWebhookHandler({
    env: baseEnv({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const request = signedRequest(EVENT);
  request.headers.set("webhook-signature", "v1,invalid");

  const response = await POST(request);

  assert.equal(response.status, 401);
  assert.equal(pool.calls.length, 0);
});

test("returns 503 when the webhook secret is missing", async () => {
  const POST = createBillingWebhookHandler({
    env: baseEnv({ POLAR_WEBHOOK_SECRET: "" }),
    getPool: () => makePool(),
  });

  const response = await POST(signedRequest(EVENT));

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "BILLING_WEBHOOK_NOT_CONFIGURED",
  });
});

test("rejects an oversized payload", async () => {
  const POST = createBillingWebhookHandler({
    env: baseEnv({ ACCOUNTS_ENABLED: "true", DATABASE_URL: "postgres://u:p@example.test/db" }),
    getPool: () => makePool(),
  });
  const body = JSON.stringify({ type: "unknown", padding: "x".repeat(70 * 1024) });

  const response = await POST(signedRequest(body));

  assert.equal(response.status, 413);
});

test("rejects invalid JSON after signature verification", async () => {
  const POST = createBillingWebhookHandler({
    env: baseEnv({ ACCOUNTS_ENABLED: "true", DATABASE_URL: "postgres://u:p@example.test/db" }),
    getPool: () => makePool(),
  });

  const response = await POST(signedRequest("{not json"));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "INVALID_JSON" });
});
