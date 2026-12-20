import assert from "node:assert/strict";
import test from "node:test";
import { createBillingStatusHandler } from "../app/api/billing/status/route.js";
import {
  entitlementCookie,
  verifyEntitlement,
} from "../lib/billing/entitlement.js";

const SECRET = "s".repeat(40);

function env(overrides = {}) {
  return {
    BILLING_ENABLED: "true",
    BILLING_PROVIDER: "stripe",
    STRIPE_SECRET_KEY: "sk_test_example",
    STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
    STRIPE_PRICE_PRO_YEARLY: "price_yearly",
    BILLING_COOKIE_SECRET: SECRET,
    ACCOUNTS_ENABLED: "true",
    DATABASE_URL: "postgres://example.test/dahka",
    ...overrides,
  };
}

function requestWithCookie() {
  const cookie = entitlementCookie(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86_400_000,
    },
    SECRET,
  );
  return new Request("https://dahka.test/api/billing/status", {
    headers: { cookie: cookie.split(";")[0] },
  });
}

function poolWith(row) {
  return {
    query: async () => ({ rows: row ? [row] : [], rowCount: row ? 1 : 0 }),
  };
}

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("keeps a paying customer working from the durable row when the provider is down", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  const currentPeriodEnd = new Date(Date.now() + 7 * 86_400_000);
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () => poolWith({ status: "active", current_period_end: currentPeriodEnd }),
  });

  const response = await handler(requestWithCookie());
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.status, "active");
  assert.equal(body.source, "accounts");
  assert.equal(body.currentPeriodEnd, currentPeriodEnd.getTime());
  assert.equal(body.currency, "eur");
  assert.equal(body.limits.dailyMessages, 100);
  assert.match(response.headers.get("set-cookie") || "", /dahka_entitlement=/);
});

test("the durable fallback keeps a Business entitlement version and plan", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  const cookie = entitlementCookie(
    {
      v: 2,
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "business",
      status: "active",
      currentPeriodEnd: Date.now() + 86_400_000,
    },
    SECRET
  );
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () =>
      poolWith({
        status: "active",
        current_period_end: new Date(Date.now() + 7 * 86_400_000),
      }),
  });

  const response = await handler(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: cookie.split(";")[0] },
    })
  );
  const body = await response.json();
  assert.equal(body.plan, "business");
  assert.equal(body.limits.dailyMessages, 500);

  const setCookie = response.headers.get("set-cookie") || "";
  const token = /dahka_entitlement=([^;]+)/.exec(setCookie)?.[1];
  const verified = verifyEntitlement(decodeURIComponent(token || ""), SECRET);
  assert.equal(verified?.v, 2);
  assert.equal(verified?.plan, "business");
});

test("does not grant access from an expired durable row", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () =>
      poolWith({
        status: "active",
        current_period_end: new Date(Date.now() - 86_400_000),
      }),
  });

  const response = await handler(requestWithCookie());
  assert.deepEqual(await response.json(), {
    plan: "free",
    status: "verification_unavailable",
  });
});

test("does not grant access from a canceled durable row", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () =>
      poolWith({
        status: "canceled",
        current_period_end: new Date(Date.now() + 86_400_000),
      }),
  });

  const response = await handler(requestWithCookie());
  assert.equal((await response.json()).plan, "free");
});

test("the durable fallback is inert when accounts are disabled", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  let queried = false;
  const handler = createBillingStatusHandler({
    env: env({ ACCOUNTS_ENABLED: "false" }),
    getPool: () => ({
      query: async () => {
        queried = true;
        return { rows: [], rowCount: 0 };
      },
    }),
  });

  const response = await handler(requestWithCookie());
  assert.equal((await response.json()).status, "verification_unavailable");
  assert.equal(queried, false);
});

test("a verified active subscription refreshes the signed cookie", async () => {
  const periodEnd = Math.floor(Date.now() / 1000) + 86_400;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        id: "sub_1",
        status: "active",
        customer: "cus_1",
        current_period_end: periodEnd,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () => poolWith(null),
  });

  const response = await handler(requestWithCookie());
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.currentPeriodEnd, periodEnd * 1000);
  assert.match(response.headers.get("set-cookie") || "", /dahka_entitlement=/);
});

test("a canceled subscription drops the cookie without touching the database", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ id: "sub_1", status: "canceled", customer: "cus_1" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  let queried = false;
  const handler = createBillingStatusHandler({
    env: env(),
    getPool: () => ({
      query: async () => {
        queried = true;
        return { rows: [], rowCount: 0 };
      },
    }),
  });

  const response = await handler(requestWithCookie());
  assert.deepEqual(await response.json(), { plan: "free", status: "canceled" });
  assert.match(response.headers.get("set-cookie") || "", /Max-Age=0/);
  assert.equal(queried, false);
});
