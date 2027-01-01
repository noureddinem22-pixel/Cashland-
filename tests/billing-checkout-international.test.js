import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as checkout } from "../app/api/billing/checkout/route.js";

const SECRET = "c".repeat(40);
const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_TRIAL_DAYS",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "STRIPE_PRICE_PRO_MONTHLY_USD",
  "STRIPE_PRICE_PRO_YEARLY_USD",
  "BILLING_COOKIE_SECRET",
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

function configure({ usd = true } = {}) {
  process.env.BILLING_ENABLED = "true";
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_eur_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_eur_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.LEGAL_ENTITY_NAME = "Test Editeur";
  process.env.LEGAL_ENTITY_ADDRESS = "10 rue Exemple, 75001 Paris";
  process.env.LEGAL_CONTACT_EMAIL = "legal@dahka.test";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Direction Exemple";
  process.env.LEGAL_HOST_NAME = "Vercel Inc.";
  process.env.LEGAL_HOST_ADDRESS = "440 N Barranca Ave, Covina, CA";
  process.env.LEGAL_MEDIATOR_NAME = "Médiateur Exemple";
  process.env.LEGAL_MEDIATOR_ADDRESS = "1 rue Exemple, 75000 Paris";
  process.env.LEGAL_MEDIATOR_URL = "https://mediator.example.test";
  if (usd) {
    process.env.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_monthly";
    process.env.STRIPE_PRICE_PRO_YEARLY_USD = "price_usd_yearly";
  }
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

function request(body) {
  return new Request("https://dahka.test/api/billing/checkout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://dahka.test",
      "x-forwarded-host": "dahka.test",
    },
    body: JSON.stringify({
      withdrawalWaiverAccepted: true,
      termsAccepted: true,
      ...body,
    }),
  });
}

afterEach(reset);

test("checkout uses the local-currency Stripe price", async (t) => {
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
    request({ interval: "monthly", currency: "usd", country: "US" })
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.currency, "usd");
  assert.equal(body.country, "US");
  assert.equal(body.fallback, false);

  const params = new URLSearchParams(captured.init.body);
  assert.equal(params.get("line_items[0][price]"), "price_usd_monthly");
  assert.equal(params.get("metadata[currency]"), "usd");
  assert.equal(params.get("metadata[country]"), "US");
  assert.equal(params.get("metadata[plan]"), "pro");
  assert.equal(params.get("subscription_data[metadata][interval]"), "monthly");
  assert.equal(params.get("tax_id_collection[enabled]"), "true");
  assert.equal(params.get("billing_address_collection"), "required");
  assert.equal(params.get("allow_promotion_codes"), "true");
});

test("checkout adds the configured trial", async (t) => {
  configure();
  process.env.BILLING_TRIAL_DAYS = "14";
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ url: "https://checkout.stripe.test/cs_2" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(request({ interval: "yearly" }));
  assert.equal(response.status, 200);
  const params = new URLSearchParams(captured.init.body);
  assert.equal(params.get("subscription_data[trial_period_days]"), "14");
});

test("checkout falls back to the default currency without a local price", async (t) => {
  configure({ usd: false });
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ url: "https://checkout.stripe.test/cs_3" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(
    request({ interval: "monthly", currency: "usd", country: "US" })
  );
  const body = await response.json();
  assert.equal(body.currency, "eur");
  assert.equal(body.fallback, true);
  const params = new URLSearchParams(captured.init.body);
  assert.equal(params.get("line_items[0][price]"), "price_eur_monthly");
});

test("checkout refuses plans that are not sold online", async () => {
  configure();
  const response = await checkout(
    request({ interval: "monthly", plan: "business" })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "PLAN_NOT_AVAILABLE");
});
