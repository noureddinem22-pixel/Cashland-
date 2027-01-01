import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as checkout } from "../app/api/billing/checkout/route.js";

const SECRET = "p".repeat(40);
const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_PROVIDER",
  "BILLING_COOKIE_SECRET",
  "BILLING_SITE_URL",
  "BILLING_CURRENCY",
  "POLAR_ACCESS_TOKEN",
  "POLAR_PRODUCT_PRO_MONTHLY",
  "POLAR_PRODUCT_PRO_YEARLY",
  "POLAR_PRODUCT_PRO_MONTHLY_USD",
  "POLAR_PRODUCT_PRO_YEARLY_USD",
  "POLAR_API_BASE",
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

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_PROVIDER = "polar";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.POLAR_ACCESS_TOKEN = "polar_oat_test";
  process.env.POLAR_PRODUCT_PRO_MONTHLY = "prod_default_monthly";
  process.env.POLAR_PRODUCT_PRO_YEARLY = "prod_default_yearly";
  process.env.POLAR_PRODUCT_PRO_MONTHLY_USD = "prod_usd_monthly";
  process.env.POLAR_PRODUCT_PRO_YEARLY_USD = "prod_usd_yearly";
  process.env.POLAR_API_BASE = "https://sandbox-api.polar.sh";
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

function request(country) {
  return new Request("https://dahka.test/api/billing/checkout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://dahka.test",
      "x-forwarded-host": "dahka.test",
      "cf-ipcountry": country,
    },
    body: JSON.stringify({
      interval: "monthly",
      withdrawalWaiverAccepted: true,
      termsAccepted: true,
    }),
  });
}

test("Polar checkout uses the local-currency product", async (t) => {
  configure();
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ id: "co_1", url: "https://polar.test/co_1" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(request("US"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.currency, "usd");
  assert.equal(body.fallback, false);
  assert.deepEqual(JSON.parse(captured.init.body).products, [
    "prod_usd_monthly",
  ]);
});

test("Polar checkout falls back to the default product", async (t) => {
  configure();
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ id: "co_2", url: "https://polar.test/co_2" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await checkout(request("DZ"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.currency, "eur");
  assert.equal(body.fallback, true);
  assert.deepEqual(JSON.parse(captured.init.body).products, [
    "prod_default_monthly",
  ]);
});
