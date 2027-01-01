import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { POST as checkout } from "../app/api/billing/checkout/route.js";
import { GET as checkoutReturn } from "../app/api/billing/return/route.js";
import { GET as billingStatus } from "../app/api/billing/status/route.js";
import { POST as activate } from "../app/api/billing/activate/route.js";
import { POST as portal } from "../app/api/billing/portal/route.js";
import { POST as webhook } from "../app/api/billing/webhook/route.js";
import { signEntitlement, verifyEntitlement } from "../lib/billing/entitlement.js";
import { signLicense } from "../lib/billing/license.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_PROVIDER",
  "BILLING_ENFORCEMENT",
  "BILLING_COOKIE_SECRET",
  "BILLING_SITE_URL",
  "POLAR_ACCESS_TOKEN",
  "POLAR_PRODUCT_PRO_MONTHLY",
  "POLAR_PRODUCT_PRO_YEARLY",
  "POLAR_API_BASE",
  "POLAR_WEBHOOK_SECRET",
  "BILLING_TRIAL_DAYS",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "EMAILS_ENABLED",
  "EMAIL_WEBHOOK_URL",
  "EMAIL_FROM",
  "EMAIL_REPLY_TO",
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
const WEBHOOK_SECRET = `whsec_${Buffer.from("polar-webhook-secret-1234").toString("base64")}`;
const originalFetch = globalThis.fetch;

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_PROVIDER = "polar";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.POLAR_ACCESS_TOKEN = "polar_oat_test";
  process.env.POLAR_PRODUCT_PRO_MONTHLY = "prod_monthly";
  process.env.POLAR_PRODUCT_PRO_YEARLY = "prod_yearly";
  process.env.POLAR_API_BASE = "https://sandbox-api.polar.sh";
  process.env.POLAR_WEBHOOK_SECRET = WEBHOOK_SECRET;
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

function sameOrigin(extra = {}) {
  return { origin: "https://dahka.test", "x-forwarded-host": "dahka.test", ...extra };
}

function entitlementFrom(response) {
  const setCookie = response.headers.get("set-cookie") || "";
  const match = setCookie.match(/dahka_entitlement=([^;]+)/);
  return match ? verifyEntitlement(decodeURIComponent(match[1]), SECRET) : null;
}

function webhookHeaders(body, { id = "msg_1", ts = Math.floor(Date.now() / 1000) } = {}) {
  const key = Buffer.from(WEBHOOK_SECRET.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${ts}.${body}`)
    .digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": String(ts),
    "webhook-signature": `v1,${signature}`,
    "content-type": "application/json",
  };
}

test("polar checkout returns the hosted checkout URL", async (t) => {
  configure();
  process.env.BILLING_TRIAL_DAYS = "7";
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ id: "co_1", url: "https://polar.test/co_1" });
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
        ...sameOrigin(),
        cookie: `dahka_attribution=${encodeURIComponent(
          JSON.stringify({ utm_source: "tiktok", ref: "creator42" })
        )}`,
      }
    )
  );

  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, "https://polar.test/co_1");
  assert.equal(captured.url, "https://sandbox-api.polar.sh/v1/checkouts/");
  assert.equal(captured.init.headers["polar-version"], "2026-10");
  const body = JSON.parse(captured.init.body);
  assert.deepEqual(body.products, ["prod_monthly"]);
  assert.equal(body.trial_interval, "day");
  assert.equal(body.trial_interval_count, 7);
  assert.equal(body.metadata.utm_source, "tiktok");
  assert.equal(body.metadata.ref, "creator42");
  assert.equal(body.metadata.locale, "fr");
  assert.equal(body.metadata.plan, "pro");
  assert.equal(body.metadata.interval, "monthly");
  assert.equal(body.metadata.currency, "eur");
  assert.equal(body.metadata.country, "FR");
  assert.equal(body.metadata.product, "dahka-chat");
  assert.equal(body.locale, "fr-FR");
});

test("polar checkout maps provider failures to 502", async (t) => {
  configure();
  globalThis.fetch = async () =>
    Response.json({ detail: "boom" }, { status: 500 });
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
      sameOrigin()
    )
  );
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "CHECKOUT_FAILED");
});

test("polar return grants a signed entitlement", async (t) => {
  configure();
  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes("/v1/checkouts/co_1")) {
      return Response.json({
        id: "co_1",
        status: "succeeded",
        subscription_id: "sub_1",
        customer_id: "cus_1",
      });
    }
    if (target.includes("/v1/subscriptions/sub_1")) {
      return Response.json({
        id: "sub_1",
        status: "active",
        current_period_end: new Date(Date.now() + 86400000).toISOString(),
      });
    }
    throw new Error(`Unexpected Polar URL: ${target}`);
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkoutReturn(
    new Request("http://localhost:12002/api/billing/return?checkout_id=co_1")
  );
  assert.equal(response.status, 303);
  assert.equal(
    response.headers.get("location"),
    "https://dahka.test/pricing?billing=success"
  );
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);
});

test("polar return refuses an incomplete checkout", async (t) => {
  configure();
  globalThis.fetch = async () =>
    Response.json({ id: "co_1", status: "open" });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkoutReturn(
    new Request("https://dahka.test/api/billing/return?checkout_id=co_1")
  );
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /checkout=incomplete$/);
});

test("polar status refreshes an active subscription", async (t) => {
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
      current_period_end: new Date(Date.now() + 86400000).toISOString(),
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
});

test("polar status stores a string customer id after an expanded refresh", async (t) => {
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
      current_period_end: new Date(Date.now() + 86400000).toISOString(),
      customer: { id: "cus_1" },
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: `dahka_entitlement=${token}` },
    })
  );
  assert.equal(response.status, 200);
  assert.equal(entitlementFrom(response)?.customerId, "cus_1");
});

test("polar activate verifies a local license against Polar", async (t) => {
  configure();
  const key = signLicense({ subscriptionId: "sub_1" }, SECRET);
  let captured;
  globalThis.fetch = async (url) => {
    captured = String(url);
    return Response.json({
      id: "sub_1",
      status: "active",
      current_period_end: new Date(Date.now() + 86400000).toISOString(),
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", { license: key })
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).plan, "pro");
  assert.equal(captured, "https://sandbox-api.polar.sh/v1/subscriptions/sub_1");
});

test("polar activate stores a string customer id from an expanded customer", async (t) => {
  configure();
  const key = signLicense({ subscriptionId: "sub_1" }, SECRET);
  globalThis.fetch = async () =>
    Response.json({
      id: "sub_1",
      status: "active",
      current_period_end: new Date(Date.now() + 86400000).toISOString(),
      customer: { id: "cus_2" },
    });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await activate(
    jsonRequest("https://dahka.test/api/billing/activate", { license: key })
  );
  assert.equal(response.status, 200);
  assert.equal(entitlementFrom(response)?.customerId, "cus_2");
});

test("polar portal returns the customer portal URL", async (t) => {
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
    Response.json({ customer_portal_url: "https://polar.test/portal" });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}`, ...sameOrigin() },
    })
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, "https://polar.test/portal");
});

test("polar portal rejects an object customer id from an old cookie", async (t) => {
  configure();
  const token = signEntitlement(
    {
      subscriptionId: "sub_1",
      customerId: { id: "cus_1" },
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET
  );
  globalThis.fetch = async () => {
    throw new Error("fetch should not be called");
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await portal(
    new Request("https://dahka.test/api/billing/portal", {
      method: "POST",
      headers: { cookie: `dahka_entitlement=${token}`, ...sameOrigin() },
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "NO_CUSTOMER");
});

test("polar webhook accepts a valid signature", async () => {
  configure();
  const body = JSON.stringify({ type: "order.paid", data: { id: "ord_1" } });
  const response = await webhook(
    new Request("https://dahka.test/api/billing/webhook", {
      method: "POST",
      headers: webhookHeaders(body),
      body,
    })
  );
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { received: true });
});

test("polar webhook sends a welcome email when configured", async (t) => {
  configure();
  process.env.EMAILS_ENABLED = "true";
  process.env.EMAIL_WEBHOOK_URL = "https://email.test/hook";
  process.env.EMAIL_FROM = "DAHKA IA <no-reply@dahka.test>";
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = JSON.parse(init.body);
    return Response.json({ ok: true });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const body = JSON.stringify({
    type: "order.paid",
    data: { id: "ord_1", customer: { email: "polar@example.com" } },
  });
  const response = await webhook(
    new Request("https://dahka.test/api/billing/webhook", {
      method: "POST",
      headers: webhookHeaders(body),
      body,
    })
  );
  assert.equal(response.status, 202);
  assert.equal((await response.json()).email, "sent");
  assert.equal(captured.to, "polar@example.com");
  assert.equal(captured.template, "welcome");
});

test("polar webhook rejects an invalid signature", async () => {
  configure();
  const body = JSON.stringify({ type: "order.paid" });
  const response = await webhook(
    new Request("https://dahka.test/api/billing/webhook", {
      method: "POST",
      headers: { ...webhookHeaders(body), "webhook-signature": "v1,bad" },
      body,
    })
  );
  assert.equal(response.status, 401);
});

test("polar webhook is disabled for other providers", async () => {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_m";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_y";
  const body = "{}";
  const response = await webhook(
    new Request("https://dahka.test/api/billing/webhook", {
      method: "POST",
      headers: webhookHeaders(body),
      body,
    })
  );
  assert.equal(response.status, 503);
});
