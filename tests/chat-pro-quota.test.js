import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { signEntitlement } from "../lib/billing/entitlement.js";
import { quotaCookie, utcDay } from "../lib/billing/quota.js";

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
  "PRO_QUOTA_FAIL_CLOSED",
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
  process.env.PRO_DAILY_MESSAGES = "1";
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
}

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
}

afterEach(reset);

function entitlementCookie() {
  const token = signEntitlement(
    {
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: "pro",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET,
  );
  return `dahka_entitlement=${token}`;
}

function request() {
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: entitlementCookie(),
    },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Bonjour" }],
    }),
  });
}

test("enforces the server-side Pro daily cap", async (t) => {
  configure();
  let storeCount = 1;
  let workerCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) {
      return Response.json([{ result: storeCount++ }, { result: 1 }]);
    }
    workerCalls += 1;
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const first = await POST(request());
  assert.equal(first.status, 200);

  const second = await POST(request());
  assert.equal(second.status, 429);
  const body = await second.json();
  assert.equal(body.code, "PRO_QUOTA_EXCEEDED");
  assert.equal(body.limit, 1);
  assert.equal(workerCalls, 1);
});

test("fails open when the Pro store is unavailable", async (t) => {
  configure();
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) {
      throw new Error("redis down");
    }
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(request());
  assert.equal(response.status, 200);
});

test("does not require a store when billing enforcement is off", async (t) => {
  configure();
  delete process.env.BILLING_ENFORCEMENT;
  let storeCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) storeCalls += 1;
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(request());
  assert.equal(response.status, 200);
  assert.equal(storeCalls, 0);
});

test("refunds Pro usage when the upstream AI fails", async (t) => {
  configure();
  const commands = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("/pipeline")) {
      commands.push(JSON.parse(init.body));
      return commands.length === 1
        ? Response.json([{ result: 1 }, { result: 1 }])
        : Response.json([{ result: 0 }]);
    }
    return Response.json({ error: "unavailable" }, { status: 503 });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  const response = await POST(request());
  // The visitor gets a reduced-mode answer, and the paid message is still given
  // back: an outage must not burn a Pro quota.
  assert.equal(response.status, 200);
  assert.equal((await response.json()).degraded, true);
  assert.equal(commands.length, 2);
  assert.equal(commands[1][0][0], "DECR");
});

test("a paid visitor still chats when the store is down and fail-closed is on", async (t) => {
  configure();
  process.env.PRO_QUOTA_FAIL_CLOSED = "true";
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) throw new Error("redis down");
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const response = await POST(request());
  // Never a wall for someone who paid: the signed cookie enforces the same cap
  // and the response admits the cap is now per-browser.
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-quota-soft"), "1");
  assert.ok(response.headers.get("set-cookie")?.includes("dahka_quota"));
});

test("the soft cap still refuses once the plan limit is reached", async (t) => {
  configure();
  process.env.PRO_QUOTA_FAIL_CLOSED = "true";
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) throw new Error("redis down");
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const full = quotaCookie(utcDay(), 1, SECRET);
  const response = await POST(
    new Request("https://example.test/api/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `${entitlementCookie()}; ${full.split(";")[0]}`,
      },
      body: JSON.stringify({ messages: [{ role: "user", content: "Bonjour" }] }),
    }),
  );
  assert.equal(response.status, 429);
  assert.equal((await response.json()).code, "PRO_QUOTA_EXCEEDED");
});

test("a plan without an application cap never touches the store", async (t) => {
  configure();
  process.env.PRO_QUOTA_FAIL_CLOSED = "true";
  globalThis.fetch = async (url) => {
    if (String(url).includes("/pipeline")) throw new Error("redis down");
    return Response.json({ reply: "Salut" });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const token = signEntitlement(
    {
      customerId: "cus_2",
      subscriptionId: "sub_2",
      plan: "enterprise",
      status: "active",
      currentPeriodEnd: Date.now() + 86400000,
    },
    SECRET,
  );
  const response = await POST(
    new Request("https://example.test/api/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `dahka_entitlement=${token}`,
      },
      body: JSON.stringify({ messages: [{ role: "user", content: "Bonjour" }] }),
    }),
  );
  // No cap to enforce, so no store call and nothing to degrade.
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-quota-soft"), null);
});
