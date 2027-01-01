import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as checkout } from "../app/api/billing/checkout/route.js";
import { GET as checkoutReturn } from "../app/api/billing/return/route.js";
import { GET as billingStatus } from "../app/api/billing/status/route.js";
import { POST as activate } from "../app/api/billing/activate/route.js";
import { GET as license } from "../app/api/billing/license/route.js";
import { POST as portal } from "../app/api/billing/portal/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";
import { signLicense, verifyLicense } from "../lib/billing/license.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "STRIPE_PRICE_PRO_MONTHLY_USD",
  "STRIPE_PRICE_PRO_YEARLY_USD",
  "BILLING_COOKIE_SECRET",
  "BILLING_SITE_URL",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "LEGAL_MEDIATOR_NAME",
  "LEGAL_MEDIATOR_ADDRESS",
  "LEGAL_MEDIATOR_URL",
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
  process.env.LEGAL_ENTITY_NAME = "Test Editeur";
  process.env.LEGAL_ENTITY_ADDRESS = "10 rue Exemple, 75001 Paris";
  process.env.LEGAL_CONTACT_EMAIL = "legal@dahka.test";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Direction Exemple";
  process.env.LEGAL_HOST_NAME = "Vercel Inc.";
  process.env.LEGAL_HOST_ADDRESS = "440 N Barranca Ave, Covina, CA";
  process.env.LEGAL_MEDIATOR_NAME = "Médiateur Exemple";
  process.env.LEGAL_MEDIATOR_ADDRESS = "1 rue Exemple, 75000 Paris";
  process.env.LEGAL_MEDIATOR_URL = "https://mediator.example.test";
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
      {
        interval: "monthly",
        withdrawalWaiverAccepted: true,
        termsAccepted: true,
      },
      {
        origin: "https://dahka.test",
        "x-forwarded-host": "dahka.test",
        cookie: `dahka_attribution=${encodeURIComponent(
          JSON.stringify({ utm_source: "tiktok", utm_campaign: "launch" })
        )}`,
      }
    )
  );

  assert.equal(response.status, 200);
  assert.equal(
    (await response.json()).url,
    "https://checkout.stripe.test/cs_1"
  );
  assert.equal(captured.url, "https://api.stripe.com/v1/checkout/sessions");
  const params = new URLSearchParams(captured.init.body);
  assert.equal(params.get("metadata[utm_source]"), "tiktok");
  assert.equal(params.get("metadata[utm_campaign]"), "launch");
  assert.equal(params.get("metadata[locale]"), "fr");
});

test("checkout charges a price configured for the requested currency", async (t) => {
  configure();
  delete process.env.STRIPE_PRICE_PRO_MONTHLY;
  delete process.env.STRIPE_PRICE_PRO_YEARLY;
  process.env.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_monthly";
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      id: "cs_usd",
      url: "https://checkout.stripe.test/cs_usd",
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(
    jsonRequest(
      "https://dahka.test/api/billing/checkout",
      {
        interval: "monthly",
        currency: "usd",
        withdrawalWaiverAccepted: true,
        termsAccepted: true,
      },
      { origin: "https://dahka.test", "x-forwarded-host": "dahka.test" }
    )
  );

  assert.equal(response.status, 200);
  assert.equal((await response.json()).currency, "usd");
  const params = new URLSearchParams(captured.init.body);
  assert.equal(params.get("line_items[0][price]"), "price_usd_monthly");
  assert.equal(params.get("metadata[currency]"), "usd");
});

test("checkout refuses a currency with no configured price", async () => {
  configure();
  delete process.env.STRIPE_PRICE_PRO_MONTHLY;
  delete process.env.STRIPE_PRICE_PRO_YEARLY;
  process.env.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_monthly";

  const response = await checkout(
    jsonRequest(
      "https://dahka.test/api/billing/checkout",
      {
        interval: "monthly",
        currency: "eur",
        withdrawalWaiverAccepted: true,
        termsAccepted: true,
      },
      { origin: "https://dahka.test", "x-forwarded-host": "dahka.test" }
    )
  );

  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "PRICE_NOT_CONFIGURED");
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
      withdrawalWaiverAccepted: true,
      termsAccepted: true,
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
  assert.match(response.headers.get("location"), /\/pricing\?billing=success$/);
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
  assert.equal(body.currency, "eur");
  assert.equal(body.seats, 1);
  assert.equal(body.features.chat, true);
  assert.equal(body.limits.dailyMessages, 100);
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);
});

test("status keeps the currency and country of the entitlement", async (t) => {
  configure();
  const token = signEntitlement(
    {
      v: 2,
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
      interval: "yearly",
      currency: "usd",
      country: "US",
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
  assert.equal(body.interval, "yearly");
  assert.equal(body.currency, "usd");
  assert.equal(body.country, "US");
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

test("activate rejects an invalid license", async () => {
  configure();
  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", {
      license: "DAHKA-nope",
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_LICENSE");
});

test("activate grants an entitlement for an active subscription", async (t) => {
  configure();
  const key = signLicense({ subscriptionId: "sub_1" }, SECRET);
  globalThis.fetch = async () =>
    Response.json({
      id: "sub_1",
      status: "active",
      current_period_end: Math.floor(Date.now() / 1000) + 86400,
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", { license: key })
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).plan, "pro");
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);
});

test("activate refuses an inactive subscription", async (t) => {
  configure();
  const key = signLicense({ subscriptionId: "sub_1" }, SECRET);
  globalThis.fetch = async () =>
    Response.json({
      id: "sub_1",
      status: "canceled",
      current_period_end: Math.floor(Date.now() / 1000) - 10,
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", { license: key })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "SUBSCRIPTION_INACTIVE");
});

test("license requires an active entitlement", async () => {
  configure();
  const response = await license(
    new Request("https://dahka.test/api/billing/license")
  );
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "NO_ENTITLEMENT");
});

test("license returns a portable key for an active entitlement", async () => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  const response = await license(
    new Request("https://dahka.test/api/billing/license", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.match(body.license, /^DAHKA-/);
  assert.equal(body.plan, "pro");
  assert.deepEqual(verifyLicense(body.license, SECRET), {
    subscriptionId: "sub_1",
  });
});

test("license reports the plan carried by the entitlement", async () => {
  configure();
  const token = signEntitlement(
    {
      v: 2,
      subscriptionId: "sub_enterprise",
      plan: "enterprise",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  const response = await license(
    new Request("https://dahka.test/api/billing/license", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "enterprise");
});

test("portal requires an entitlement", async () => {
  configure();
  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", { method: "POST" })
  );
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "NO_ENTITLEMENT");
});

test("portal returns a Stripe portal URL", async (t) => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      customerId: "cus_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () =>
    Response.json({
      id: "bps_1",
      url: "https://billing.stripe.test/bps_1",
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 200);
  assert.equal(
    (await response.json()).url,
    "https://billing.stripe.test/bps_1"
  );
});

test("portal refuses an entitlement without a customer", async () => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "NO_CUSTOMER");
});

test("portal maps Stripe failures to 502", async (t) => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      customerId: "cus_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () =>
    Response.json({ error: { message: "boom" } }, { status: 500 });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "PORTAL_FAILED");
});

test("portal returns 503 when billing is not configured", async () => {
  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", { method: "POST" })
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "BILLING_NOT_CONFIGURED");
});

test("portal rejects cross-origin requests", async () => {
  configure();
  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: {
        origin: "https://evil.test",
        "x-forwarded-host": "dahka.test",
      },
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("portal maps an empty Stripe session to 502", async (t) => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      customerId: "cus_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () => Response.json({});
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "PORTAL_FAILED");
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

test("status treats a malformed cookie as no entitlement", async () => {
  configure();
  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: "dahka_entitlement=%E0%A4%A" },
    })
  );
  assert.deepEqual(await response.json(), { plan: "free" });
});

test("checkout rejects an oversized body", async () => {
  configure();
  const response = await checkout(
    jsonRequest("https://dahka.test/api/billing/checkout", {
      interval: "monthly",
      pad: "x".repeat(20000),
    })
  );
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "REQUEST_TOO_LARGE");
});

test("activate rejects an oversized body", async () => {
  configure();
  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", {
      license: "DAHKA-nope",
      pad: "x".repeat(20000),
    })
  );
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "REQUEST_TOO_LARGE");
});
