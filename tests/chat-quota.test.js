import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";
import {
  generateManualKeyPair,
  issueManualLicenseV2,
} from "../lib/billing/manual-license-v2.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "BILLING_COOKIE_SECRET",
  "MANUAL_LICENSES",
  "MANUAL_LICENSE_PUBLIC_KEY",
  "FREE_DAILY_MESSAGES",
];

const SECRET = "s".repeat(40);
const originalFetch = globalThis.fetch;

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_ENFORCEMENT = "true";
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.FREE_DAILY_MESSAGES = "1";
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

function configureManual() {
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_ENFORCEMENT = "true";
  process.env.FREE_DAILY_MESSAGES = "1";
  return pair;
}

afterEach(reset);

function request(headers = {}) {
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Bonjour" }],
    }),
  });
}

function reply() {
  return Response.json({ reply: "Salut" });
}

test("enforces the daily free quota with a signed cookie", async (t) => {
  configure();
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const first = await POST(request());
  assert.equal(first.status, 200);
  const setCookie = first.headers.get("set-cookie");
  assert.match(setCookie, /dahka_quota=/);

  const second = await POST(
    request({ cookie: setCookie.split(";")[0] })
  );
  assert.equal(second.status, 429);
  const body = await second.json();
  assert.equal(body.code, "QUOTA_EXCEEDED");
  assert.equal(body.limit, 1);
});

test("an active entitlement bypasses the quota", async (t) => {
  configure();
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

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

  const response = await POST(
    request({ cookie: `dahka_entitlement=${token}` })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("a tampered entitlement still consumes the free quota", async (t) => {
  configure();
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(
    request({ cookie: "dahka_entitlement=tampered.value" })
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /dahka_quota=/);
});

test("does not enforce the quota when enforcement is off", async (t) => {
  configure();
  delete process.env.BILLING_ENFORCEMENT;
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const first = await POST(request());
  const second = await POST(request());
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.headers.get("set-cookie"), null);
  assert.equal(second.headers.get("set-cookie"), null);
});

test("a malformed entitlement cookie does not fail the request", async (t) => {
  configure();
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(
    request({ cookie: "dahka_entitlement=%E0%A4%A" })
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /dahka_quota=/);
});

test("enforces the free quota with a manual public key and no secret", async (t) => {
  configureManual();
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const first = await POST(request());
  assert.equal(first.status, 200);
  const setCookie = first.headers.get("set-cookie");
  assert.match(setCookie, /dahka_quota=/);

  const second = await POST(request({ cookie: setCookie.split(";")[0] }));
  assert.equal(second.status, 429);
  const body = await second.json();
  assert.equal(body.code, "QUOTA_EXCEEDED");
  assert.equal(body.limit, 1);
});

test("a manual license cookie bypasses the free quota without a secret", async (t) => {
  const pair = configureManual();
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
  });
  globalThis.fetch = async () => reply();
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(
    request({ cookie: `dahka_manual_license=${issued.license}` })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("set-cookie"), null);
});
