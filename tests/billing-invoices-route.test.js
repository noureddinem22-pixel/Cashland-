import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { GET as invoices } from "../app/api/billing/invoices/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";

const SECRET = "i".repeat(40);
const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_PROVIDER",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "BILLING_COOKIE_SECRET",
  "POLAR_ACCESS_TOKEN",
  "POLAR_PRODUCT_PRO_MONTHLY",
  "POLAR_PRODUCT_PRO_YEARLY",
];

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
}

function configurePolar() {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_PROVIDER = "polar";
  process.env.POLAR_ACCESS_TOKEN = "polar_oat_test";
  process.env.POLAR_PRODUCT_PRO_MONTHLY = "prod_monthly";
  process.env.POLAR_PRODUCT_PRO_YEARLY = "prod_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

function cookie() {
  return signEntitlement(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86_400_000,
    },
    SECRET
  );
}

afterEach(reset);

test("invoices require a configured billing path", async () => {
  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices")
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "BILLING_NOT_CONFIGURED");
});

test("invoices require an entitlement", async () => {
  configure();
  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices")
  );
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "NO_ENTITLEMENT");
});

test("invoices reject cross-origin requests", async () => {
  configure();
  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices", {
      headers: {
        cookie: `dahka_entitlement=${cookie()}`,
        origin: "https://evil.test",
        "x-forwarded-host": "dahka.test",
      },
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("invoices send Polar customers to the provider portal", async () => {
  configurePolar();
  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices", {
      headers: { cookie: `dahka_entitlement=${cookie()}` },
    })
  );
  assert.equal(response.status, 400);
  assert.equal(
    (await response.json()).code,
    "INVOICES_PROVIDER_UNSUPPORTED"
  );
});

test("invoices return sanitized Stripe invoices", async (t) => {
  configure();
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      data: [
        {
          id: "in_1",
          number: "INV-1",
          status: "paid",
          currency: "usd",
          amount_due: 1099,
          amount_paid: 1099,
          created: 1_767_225_600,
          period_start: 1_767_225_600,
          period_end: 1_769_817_600,
          hosted_invoice_url: "https://invoice.stripe.test/in_1",
          invoice_pdf: "https://invoice.stripe.test/in_1.pdf",
          description: "DAHKA Pro",
        },
      ],
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices", {
      headers: { cookie: `dahka_entitlement=${cookie()}` },
    })
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.invoices.length, 1);
  assert.equal(body.invoices[0].number, "INV-1");
  assert.equal(body.invoices[0].amountPaid, 1099);
  assert.equal(
    body.invoices[0].hostedInvoiceUrl,
    "https://invoice.stripe.test/in_1"
  );
  assert.match(captured.url, /\/v1\/invoices\?customer=cus_1&limit=12$/);
});

test("Stripe failures map to a stable error", async (t) => {
  configure();
  globalThis.fetch = async () =>
    Response.json({ error: { message: "boom" } }, { status: 500 });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await invoices(
    new Request("https://dahka.test/api/billing/invoices", {
      headers: { cookie: `dahka_entitlement=${cookie()}` },
    })
  );
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "INVOICES_FAILED");
});
