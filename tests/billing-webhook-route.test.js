import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { POST as webhook } from "../app/api/billing/webhooks/route.js";

const SECRET = "w".repeat(40);
const WEBHOOK_SECRET = "whsec_route_test";
const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "BILLING_ENABLED",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "BILLING_COOKIE_SECRET",
  "STRIPE_WEBHOOK_SECRET",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "EMAILS_ENABLED",
  "EMAIL_WEBHOOK_URL",
  "EMAIL_FROM",
  "EMAIL_REPLY_TO",
];

function configure() {
  process.env.BILLING_ENABLED = "true";
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

function signature(payload, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = createHmac("sha256", WEBHOOK_SECRET)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return `t=${timestamp},v1=${digest}`;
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
        customer_details: { email: "client@example.com" },
        metadata: {
          plan: "pro",
          interval: "monthly",
          currency: "eur",
          country: "FR",
          product: "dahka-chat",
        },
      },
    },
  });
}

function request(body, signatureHeader) {
  return new Request("https://dahka.test/api/billing/webhooks", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(signatureHeader ? { "stripe-signature": signatureHeader } : {}),
    },
    body,
  });
}

afterEach(reset);

test("the webhook is unavailable until it is configured", async () => {
  const response = await webhook(request(payload(), "t=1,v1=deadbeef"));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "WEBHOOK_NOT_CONFIGURED");
});

test("an invalid signature is rejected", async () => {
  configure();
  const response = await webhook(request(payload(), "t=1,v1=deadbeef"));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_SIGNATURE");
});

test("a valid event is acknowledged with its mapped action", async () => {
  configure();
  const body = payload();
  const response = await webhook(request(body, signature(body)));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.received, true);
  assert.equal(data.action, "checkout_completed");
  assert.equal(data.store, "unconfigured");
});

test("a valid event sends a welcome email when email is configured", async (t) => {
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

  const body = payload();
  const response = await webhook(request(body, signature(body)));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.email, "sent");
  assert.equal(captured.to, "client@example.com");
  assert.equal(captured.template, "welcome");
});

test("a failing email delivery never fails the billing webhook", async (t) => {
  configure();
  process.env.EMAILS_ENABLED = "true";
  process.env.EMAIL_WEBHOOK_URL = "https://email.test/hook";
  process.env.EMAIL_FROM = "DAHKA IA <no-reply@dahka.test>";
  globalThis.fetch = async () => {
    throw new Error("email down");
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const body = payload();
  const response = await webhook(request(body, signature(body)));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.email, "failed");
});

test("a duplicate event is acknowledged without reprocessing", async (t) => {
  configure();
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
  globalThis.fetch = async () => Response.json([{ result: null }]);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const body = payload();
  const response = await webhook(request(body, signature(body)));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.duplicate, true);
});
