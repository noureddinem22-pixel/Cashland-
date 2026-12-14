import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "BILLING_COOKIE_SECRET",
  "FREE_DAILY_MESSAGES",
  "PRO_DAILY_MESSAGES",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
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
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

afterEach(reset);

function requestFor(plan, extraCookie = "") {
  const token = signEntitlement(
    {
      v: 2,
      plan,
      status: "active",
      subscriptionId: `sub_${plan}`,
      customerId: "cus_1",
      currentPeriodEnd: Date.now() + 86_400_000,
    },
    SECRET,
  );
  const cookie = [`dahka_entitlement=${token}`, extraCookie]
    .filter(Boolean)
    .join("; ");
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie,
    },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Bonjour" }],
    }),
  });
}

function stubFetch(count, state) {
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) {
      state.pipelineCalls += 1;
      return Response.json([{ result: count }, { result: 1 }]);
    }
    state.workerCalls += 1;
    return Response.json({ reply: "Salut" });
  };
}

test("Business uses its own 500 message daily limit", async (t) => {
  configure();
  const state = { pipelineCalls: 0, workerCalls: 0 };
  stubFetch(501, state);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(requestFor("business"));

  assert.equal(response.status, 429);
  const body = await response.json();
  assert.equal(body.code, "PRO_QUOTA_EXCEEDED");
  assert.equal(body.limit, 500);
  assert.equal(state.pipelineCalls, 1);
  assert.equal(state.workerCalls, 0);
});

test("Enterprise has no application cap and leaves the Worker as the limit", async (t) => {
  configure();
  const state = { pipelineCalls: 0, workerCalls: 0 };
  stubFetch(10_000, state);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(requestFor("enterprise"));

  assert.equal(response.status, 200);
  assert.equal((await response.json()).reply, "Salut");
  assert.equal(state.pipelineCalls, 0);
  assert.equal(state.workerCalls, 1);
});

test("Pro keeps the PRO_DAILY_MESSAGES override", async (t) => {
  configure();
  process.env.PRO_DAILY_MESSAGES = "7";
  const state = { pipelineCalls: 0, workerCalls: 0 };
  stubFetch(8, state);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(requestFor("pro"));

  assert.equal(response.status, 429);
  assert.equal((await response.json()).limit, 7);
});

test("a free-plan entitlement still uses the browser free quota", async (t) => {
  configure();
  process.env.FREE_DAILY_MESSAGES = "1";
  const state = { pipelineCalls: 0, workerCalls: 0 };
  stubFetch(1, state);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const first = await POST(requestFor("free"));
  assert.equal(first.status, 200);
  const quotaCookie = first.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  assert.match(quotaCookie, /dahka_quota=/);

  const second = await POST(requestFor("free", quotaCookie));
  assert.equal(second.status, 429);
  assert.equal((await second.json()).code, "QUOTA_EXCEEDED");
  assert.equal(state.pipelineCalls, 0);
});
