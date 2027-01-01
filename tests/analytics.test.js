import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  forwardAnalyticsEvent,
  getAnalyticsConfig,
  sanitizeEvent,
  sanitizePath,
} from "../lib/analytics.js";
import { POST } from "../app/api/events/route.js";

const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "ANALYTICS_WEBHOOK_URL",
  "ANALYTICS_WEBHOOK_TOKEN",
  "ANALYTICS_LOG",
  "DATABASE_URL",
  "POSTGRES_URL",
];

function reset() {
  globalThis.fetch = originalFetch;
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

function eventRequest(body, headers = {}) {
  return new Request("https://dahka.test/api/events", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("analytics stays disabled without a valid https webhook", () => {
  assert.equal(getAnalyticsConfig({}).configured, false);
  assert.equal(
    getAnalyticsConfig({ ANALYTICS_WEBHOOK_URL: "http://analytics.test" }).configured,
    false,
  );
  assert.equal(
    getAnalyticsConfig({ ANALYTICS_WEBHOOK_URL: "https://analytics.test/collect" })
      .configured,
    true,
  );
});

test("sanitizeEvent keeps allowlisted events and strips PII keys", () => {
  const event = sanitizeEvent("pricing_view", {
    locale: "fr",
    currency: "eur",
    email: "user@example.com",
    message: "secret",
    api_token: "nope",
    BadKey: "nope",
    nested: { a: 1 },
  });
  assert.deepEqual(event, {
    name: "pricing_view",
    props: { locale: "fr", currency: "eur" },
  });
  assert.equal(sanitizeEvent("unknown_event", {}), null);
  assert.equal(sanitizeEvent("pricing_view", "nope").props.locale, undefined);
  assert.deepEqual(sanitizeEvent("quota_reached", { plan: "free", limit: 5 }), {
    name: "quota_reached",
    props: { plan: "free", limit: 5 },
  });
  assert.deepEqual(sanitizeEvent("product_click", { product: "sku-1" }), {
    name: "product_click",
    props: { product: "sku-1" },
  });
  assert.deepEqual(sanitizeEvent("limit_reached", { source: "worker" }), {
    name: "limit_reached",
    props: { source: "worker" },
  });
  assert.deepEqual(
    sanitizeEvent("order_intent", {
      channel: "gmail",
      from: "pricing_pro",
      interval: "yearly",
      email: "buyer@example.com",
    }),
    {
      name: "order_intent",
      props: { channel: "gmail", from: "pricing_pro", interval: "yearly" },
    },
  );
  assert.deepEqual(sanitizeEvent("upgrade_nudge_shown", { page: "home", locale: "fr" }), {
    name: "upgrade_nudge_shown",
    props: { page: "home", locale: "fr" },
  });
  assert.deepEqual(sanitizeEvent("catalog_view", { locale: "fr", count: 3 }), {
    name: "catalog_view",
    props: { locale: "fr", count: 3 },
  });
  assert.deepEqual(
    sanitizeEvent("pricing_view", {
      locale: "fr",
      currency: "eur",
      billing_ready: false,
      checkout_available: false,
      manual_available: true,
    }),
    {
      name: "pricing_view",
      props: {
        locale: "fr",
        currency: "eur",
        billing_ready: false,
        checkout_available: false,
        manual_available: true,
      },
    },
  );
  assert.deepEqual(
    sanitizeEvent("license_activated", {
      plan: "pro",
      interval: "manual",
      license: "DAHKA2-secret",
    }),
    {
      name: "license_activated",
      props: { plan: "pro", interval: "manual" },
    },
  );
  assert.deepEqual(
    sanitizeEvent("landing_view", {
      page: "assistant-darija",
      locale: "fr",
      utm_source: "tiktok",
      utm_campaign: "launch",
    }),
    {
      name: "landing_view",
      props: {
        page: "assistant-darija",
        locale: "fr",
        utm_source: "tiktok",
        utm_campaign: "launch",
      },
    },
  );
});

test("sanitizePath only accepts internal paths", () => {
  assert.equal(sanitizePath("/pricing"), "/pricing");
  assert.equal(sanitizePath("https://evil.test"), "");
  assert.equal(sanitizePath("/pricing?x=1"), "");
});

test("forwardAnalyticsEvent is a no-op when unconfigured", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return Response.json({ ok: true });
  };
  const lines = [];
  const result = await forwardAnalyticsEvent({
    name: "pricing_view",
    props: { locale: "fr" },
    log: (...args) => lines.push(args.join(" ")),
  });
  assert.equal(result.recorded, false);
  assert.equal(result.reason, "not_configured");
  assert.equal(called, false);
  assert.equal(lines.length, 0);
});

test("ANALYTICS_LOG prints sanitized events without a webhook", async () => {
  const lines = [];
  const result = await forwardAnalyticsEvent({
    name: "upgrade_nudge_shown",
    props: { page: "home", locale: "fr", email: "user@example.com" },
    path: "/",
    env: { ANALYTICS_LOG: "true" },
    log: (...args) => lines.push(args.join(" ")),
  });
  assert.equal(result.recorded, false);
  assert.equal(result.reason, "not_configured");
  assert.equal(lines.length, 1);
  assert.match(lines[0], /upgrade_nudge_shown/);
  assert.match(lines[0], /"page":"home"/);
  assert.doesNotMatch(lines[0], /user@example\.com/);
});

test("forwardAnalyticsEvent posts a sanitized payload with auth", async () => {
  process.env.ANALYTICS_WEBHOOK_URL = "https://analytics.test/collect";
  process.env.ANALYTICS_WEBHOOK_TOKEN = "token-123";
  let received;
  globalThis.fetch = async (url, init) => {
    received = { url, init, body: JSON.parse(init.body) };
    return Response.json({ ok: true });
  };

  const result = await forwardAnalyticsEvent({
    name: "checkout_started",
    props: { interval: "yearly", email: "user@example.com" },
    path: "/pricing",
  });

  assert.equal(result.recorded, true);
  assert.equal(received.url, "https://analytics.test/collect");
  assert.equal(received.init.headers.authorization, "Bearer token-123");
  assert.equal(received.body.name, "checkout_started");
  assert.deepEqual(received.body.props, { interval: "yearly" });
  assert.equal(received.body.path, "/pricing");
  assert.equal(typeof received.body.ts, "string");
});

test("forwardAnalyticsEvent reports delivery failures without throwing", async () => {
  process.env.ANALYTICS_WEBHOOK_URL = "https://analytics.test/collect";
  globalThis.fetch = async () => new Response("boom", { status: 503 });
  const result = await forwardAnalyticsEvent({ name: "pricing_view" });
  assert.equal(result.recorded, false);
  assert.equal(result.reason, "delivery_failed");
});

test("events route rejects cross-origin and unknown events", async () => {
  const crossOrigin = await POST(
    eventRequest(
      { name: "pricing_view" },
      { origin: "https://evil.test", "x-forwarded-host": "dahka.test" },
    ),
  );
  assert.equal(crossOrigin.status, 403);
  assert.equal((await crossOrigin.json()).code, "CROSS_ORIGIN_FORBIDDEN");

  const unknown = await POST(eventRequest({ name: "drop_tables" }));
  assert.equal(unknown.status, 400);
  assert.equal((await unknown.json()).code, "INVALID_EVENT");
});

test("events route accepts a valid event even without a webhook", async () => {
  const response = await POST(
    eventRequest({ name: "pricing_view", props: { locale: "fr" } }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).recorded, false);
});

test("events route forwards a valid event when configured", async () => {
  process.env.ANALYTICS_WEBHOOK_URL = "https://analytics.test/collect";
  let body;
  globalThis.fetch = async (_url, init) => {
    body = JSON.parse(init.body);
    return Response.json({ ok: true });
  };
  const response = await POST(
    eventRequest({
      name: "lead_submitted",
      props: { plan: "pro", interval: "yearly", email: "user@example.com" },
      path: "/pricing",
    }),
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).recorded, true);
  assert.deepEqual(body.props, { plan: "pro", interval: "yearly" });
});

test("app funnel events are allowlisted and PII-stripped", () => {
  assert.deepEqual(
    sanitizeEvent("app_export", {
      app: "dreaming",
      category: "search",
      format: "csv",
      status: "ok",
      email: "user@example.com",
    }),
    {
      name: "app_export",
      props: {
        app: "dreaming",
        category: "search",
        format: "csv",
        status: "ok",
      },
    },
  );
  assert.equal(sanitizeEvent("app_view", { app: "dreaming" }).name, "app_view");
  assert.equal(sanitizeEvent("app_run", { app: "dreaming" }).name, "app_run");
});

test("the event route reports whether it stored the event, and never fails for it", async () => {
  // Not configured: nothing is stored, and the visitor still gets a 200.
  const idle = await POST(eventRequest({ name: "pricing_view", path: "/pricing" }));
  assert.equal(idle.status, 200);
  assert.deepEqual(await idle.json(), { recorded: false, stored: false });

  // Configured but unreachable: the measurement fails soft, the event does not.
  process.env.DATABASE_URL = "postgres://127.0.0.1:1/none";
  const degraded = await POST(
    eventRequest({ name: "pricing_view", path: "/pricing", locale: "es" }),
  );
  assert.equal(degraded.status, 200);
  assert.deepEqual(await degraded.json(), { recorded: false, stored: false });
});

test("an unknown event is refused before any storage attempt", async () => {
  process.env.DATABASE_URL = "postgres://127.0.0.1:1/none";
  const response = await POST(eventRequest({ name: "not_allowlisted" }));
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.code, "INVALID_EVENT");
});
