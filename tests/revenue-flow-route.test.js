import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { GET as revenueFlow } from "../app/api/revenue/flow/route.js";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";

const TOKEN = "revenue-flow-admin-token";
const ENV_KEYS = [
  "LEADS_ADMIN_TOKEN",
  "ADMIN_API_TOKEN",
  "MANUAL_LICENSES",
  "MANUAL_LICENSE_PUBLIC_KEY",
  "BILLING_SALES_EMAIL",
  "BILLING_ENABLED",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "BILLING_COOKIE_SECRET",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

function request(headers = {}) {
  return new Request("https://dahka.test/api/revenue/flow", { headers });
}

test("flow endpoint is unavailable until an admin token is configured", async () => {
  reset();
  const response = await revenueFlow(request());
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, "LEADS_ADMIN_NOT_CONFIGURED");
});

test("flow endpoint rejects a wrong bearer token", async () => {
  reset();
  process.env.LEADS_ADMIN_TOKEN = TOKEN;
  const response = await revenueFlow(request({ authorization: "Bearer not-the-token" }));
  assert.equal(response.status, 401);
  assert.equal(
    response.headers.get("www-authenticate"),
    'Bearer realm="dahka-revenue-flow"',
  );
});

test("flow endpoint returns the 34-currency snapshot and never leaks a key path", async () => {
  reset();
  process.env.LEADS_ADMIN_TOKEN = TOKEN;
  const response = await revenueFlow(request({ authorization: `Bearer ${TOKEN}` }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));

  const body = await response.json();
  assert.equal(body.summary.totalCurrencies, 34);
  assert.equal(body.summary.provenRevenue.state, "unmeasured");
  assert.equal(body.summary.provenRevenueCents, null);
  assert.equal(body.currencies.length, 34);
  // The per-application revenue core travels with the flow: same payment path,
  // but each engine keeps its own channel, value unit and blocker.
  assert.equal(body.appRevenue.apps.length, 12);
  assert.equal(body.appRevenue.summary.apps, 12);
  assert.equal(body.appRevenue.summary.payment.totalCurrencies, 34);
  assert.equal(body.appRevenue.attribution.state, "unmeasured");
  assert.equal(body.appRevenue.attribution.netMinor, null);
  assert.equal(body.manualIssueBlocked, false);
  assert.ok(!JSON.stringify(body).includes(".secrets"));
});

test("the server does not downgrade a live manual path for a missing offline key", async () => {
  reset();
  process.env.LEADS_ADMIN_TOKEN = TOKEN;
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_SALES_EMAIL = "sales@example.com";

  const response = await revenueFlow(request({ authorization: `Bearer ${TOKEN}` }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.manualIssueBlocked, false);
  assert.equal(body.summary.manual, 34);
  assert.equal(body.summary.revenuePath, "manual");
});
