import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createStripeWebhookHandler } from "../app/api/billing/webhooks/route.js";

const WEBHOOK_SECRET = "whsec_store_test";
const originalFetch = globalThis.fetch;
const originalConsole = {
  info: console.info,
  warn: console.warn,
  error: console.error,
};

function env(overrides = {}) {
  return {
    BILLING_ENABLED: "true",
    STRIPE_SECRET_KEY: "sk_test_123",
    STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
    STRIPE_PRICE_PRO_YEARLY: "price_yearly",
    BILLING_COOKIE_SECRET: "s".repeat(40),
    STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
    ...overrides,
  };
}

function payload() {
  return JSON.stringify({
    id: "evt_1",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_1",
        customer: "cus_1",
        subscription: "sub_1",
        metadata: { plan: "pro", interval: "monthly" },
      },
    },
  });
}

function request(body, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = createHmac("sha256", WEBHOOK_SECRET)
    .update(`${timestamp}.${body}`)
    .digest("hex");
  return new Request("https://dahka.test/api/billing/webhooks", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "stripe-signature": `t=${timestamp},v1=${digest}`,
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

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.info = originalConsole.info;
  console.warn = originalConsole.warn;
  console.error = originalConsole.error;
});

test("persists the raw Stripe event when accounts are enabled", async () => {
  console.info = () => {};
  const pool = makePool();
  const POST = createStripeWebhookHandler({
    env: env({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const response = await POST(request(payload()));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.persisted, true);
  assert.equal(pool.calls.length, 1);
  assert.match(pool.calls[0].sql, /insert into dahka_billing\.webhook_events/);
  assert.deepEqual(pool.calls[0].params.slice(0, 2), [
    "evt_1",
    "checkout.session.completed",
  ]);
  assert.deepEqual(JSON.parse(pool.calls[0].params[2]), JSON.parse(payload()));
});

test("reports a replayed event as not newly persisted", async () => {
  console.info = () => {};
  const pool = makePool({ rowCount: 0 });
  const POST = createStripeWebhookHandler({
    env: env({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const response = await POST(request(payload()));

  assert.equal(response.status, 200);
  assert.equal((await response.json()).persisted, false);
});

test("a database outage does not fail the delivery", async () => {
  console.info = () => {};
  console.error = () => {};
  const POST = createStripeWebhookHandler({
    env: env({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => makePool({ fail: true }),
  });

  const response = await POST(request(payload()));

  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.persisted, false);
  assert.equal(data.received, true);
});

test("projects a subscription event when accounts are enabled", async () => {
  console.info = () => {};
  const calls = [];
  const pool = {
    query: async (sql) => {
      calls.push(sql.replace(/\s+/g, " ").trim());
      if (sql.includes("insert into dahka_billing.customers")) {
        return { rows: [{ id: "cust_row_1" }], rowCount: 1 };
      }
      if (sql.includes("insert into dahka_billing.subscriptions")) {
        return { rows: [{ id: "sub_row_1" }], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    },
  };
  const POST = createStripeWebhookHandler({
    env: env({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const body = JSON.stringify({
    id: "evt_sub",
    type: "customer.subscription.updated",
    data: {
      object: {
        id: "sub_1",
        customer: "cus_1",
        customer_email: "buyer@example.com",
        status: "active",
        current_period_end: 1_800_000_000,
        metadata: { plan: "pro", interval: "monthly" },
        items: { data: [{ price: { id: "price_monthly" } }] },
      },
    },
  });

  const response = await POST(request(body));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.projected, true);
  assert.ok(calls.some((sql) => sql.startsWith("insert into dahka_billing.customers")));
  assert.ok(
    calls.some((sql) => sql.startsWith("insert into dahka_billing.subscriptions"))
  );
});

test("keeps the audit-only behaviour when accounts are disabled", async () => {
  console.info = () => {};
  const pool = makePool();
  const POST = createStripeWebhookHandler({
    env: env(),
    getPool: () => pool,
  });

  const response = await POST(request(payload()));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(pool.calls.length, 0);
  assert.equal("persisted" in data, false);
});

test("an invalid signature never touches the database", async () => {
  const pool = makePool();
  const POST = createStripeWebhookHandler({
    env: env({
      ACCOUNTS_ENABLED: "true",
      DATABASE_URL: "postgres://u:p@example.test/db",
    }),
    getPool: () => pool,
  });

  const body = payload();
  const signed = request(body);
  signed.headers.set("stripe-signature", "t=1,v1=deadbeef");

  const response = await POST(signed);

  assert.equal(response.status, 400);
  assert.equal(pool.calls.length, 0);
});
