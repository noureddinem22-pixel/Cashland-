import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as checkout } from "../app/api/billing/checkout/route.js";
import { GET as checkoutReturn } from "../app/api/billing/return/route.js";
import { GET as billingStatus } from "../app/api/billing/status/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "BILLING_COOKIE_SECRET",
  "BILLING_SITE_URL",
];

const SECRET = "s".repeat(40);
const originalFetch = globalThis.fetch;

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.BILLING_SITE_URL = "https://dahka.test";
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

afterEach(reset);

function jsonRequest(url, value, headers = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(value),
  });
}

test("checkout returns 503 when billing is not configured", async () => {
  const response = await checkout(
    jsonRequest("https://dahka.test/api/billing/checkout", {
      interval: "monthly",
    })
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "BILLING_NOT_CONFIGURED");
});

test("checkout rejects cross-origin requests", async () => {
  configure();
  const response = await checkout(
    jsonRequest(
      "https://dahka.test/api/billing/checkout",
      { interval: "monthly" },
      { origin: "https://evil.test", "x-forwarded-host": "dahka.test" }
    )
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("checkout rejects an unknown interval", async () => {
  configure();
  const response = await checkout(
    jsonRequest("https://dahka.test/api/billing/checkout", {
      interval: "weekly",
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_INTERVAL");
});

test("checkout returns the Stripe session URL", async (t) => {
  configure();
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      id: "cs_1",
      url: "https://checkout.stripe.test/cs_1",
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(
    jsonRequest(
      "https://dahka.test/api/billing/checkout",
      { interval: "monthly" },
      { origin: "https://dahka.test", "x-forwarded-host": "dahka.test" }
    )
  );

  assert.equal(response.status, 200);
  assert.equal(
    (await response.json()).url,
    "https://checkout.stripe.test/cs_1"
  );
  assert.equal(captured.url, "https://api.stripe.com/v1/checkout/sessions");
});

test("checkout maps Stripe failures to 502", async (t) => {
  configure();
  globalThis.fetch = async () =>
    Response.json({ error: { message: "boom" } }, { status: 500 });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(
    jsonRequest("https://dahka.test/api/billing/checkout", {
      interval: "monthly",
    })
  );
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "CHECKOUT_FAILED");
});

test("checkout return redirects when billing is disabled", async () => {
  const response = await checkoutReturn(
    new Request("https://dahka.test/api/billing/return?session_id=cs_1")
  );
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /checkout=unavailable$/);
});

test("checkout return grants a signed entitlement", async (t) => {
  configure();
  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes("/v1/checkout/sessions/cs_1")) {
      return Response.json({
        id: "cs_1",
        status: "complete",
        payment_status: "paid",
        customer: "cus_1",
        subscription: "sub_1",
      });
    }
    if (target.includes("/v1/subscriptions/sub_1")) {
      return Response.json({
        id: "sub_1",
        status: "active",
        current_period_end: Math.floor(Date.now() / 1000) + 86400,
      });
    }
    throw new Error(`Unexpected Stripe URL: ${target}`);
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkoutReturn(
    new Request("https://dahka.test/api/billing/return?session_id=cs_1")
  );
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /\/\?billing=success$/);
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);
});

test("checkout return refuses an unpaid session", async (t) => {
  configure();
  globalThis.fetch = async () =>
    Response.json({
      id: "cs_1",
      status: "open",
      payment_status: "unpaid",
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkoutReturn(
    new Request("https://dahka.test/api/billing/return?session_id=cs_1")
  );
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /checkout=incomplete$/);
});

test("status is free when billing is disabled", async () => {
  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status")
  );
  assert.deepEqual(await response.json(), {
    plan: "free",
    billing: "disabled",
  });
});

test("status is free without an entitlement cookie", async () => {
  configure();
  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status")
  );
  assert.deepEqual(await response.json(), { plan: "free" });
});

test("status refreshes an active subscription", async (t) => {
  configure();
  const token = signEntitlement(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () =>
    Response.json({
      id: "sub_1",
      status: "active",
      current_period_end: Math.floor(Date.now() / 1000) + 86400,
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.status, "active");
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);
});

test("status ignores a tampered entitlement", async () => {
  configure();
  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: "dahka_entitlement=tampered.value" },
    })
  );
  assert.deepEqual(await response.json(), { plan: "free" });
});

test("status fails closed when Stripe cannot verify the subscription", async (t) => {
  configure();
  const token = signEntitlement(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () =>
    Response.json({ error: { message: "temporary outage" } }, { status: 503 });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.deepEqual(await response.json(), {
    plan: "free",
    status: "verification_unavailable",
  });
  assert.equal(response.headers.get("set-cookie"), null);
});

test("status clears an inactive subscription", async (t) => {
  configure();
  const token = signEntitlement(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () =>
    Response.json({
      id: "sub_1",
      status: "canceled",
      current_period_end: Math.floor(Date.now() / 1000) - 10,
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.deepEqual(await response.json(), { plan: "free", status: "canceled" });
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});
