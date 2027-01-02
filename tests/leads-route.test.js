import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST, LEAD_STORAGE_BUDGET_MS } from "../app/api/leads/route.js";
import { resetLeadsPoolForTesting, setLeadsPoolForTesting } from "../lib/leads-store.js";
import { getLeadsConfig, normalizeLead } from "../lib/leads.js";

const originalFetch = globalThis.fetch;
const ENV_KEYS = ["LEADS_WEBHOOK_URL", "LEADS_WEBHOOK_TOKEN", "DATABASE_URL"];

function reset() {
  globalThis.fetch = originalFetch;
  for (const key of ENV_KEYS) delete process.env[key];
  resetLeadsPoolForTesting();
}

afterEach(reset);

function leadRequest(body, headers = {}) {
  return new Request("https://dahka.test/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function validLead(overrides = {}) {
  return {
    plan: "business",
    name: "Amina Test",
    email: "Amina@Example.com",
    company: "ACME",
    teamSize: "6-20",
    message: "Nous voulons 10 sièges.",
    consent: true,
    ...overrides,
  };
}

test("lead webhook URL allows HTTPS and loopback HTTP only", () => {
  const https = getLeadsConfig({ LEADS_WEBHOOK_URL: "https://hooks.test/leads" });
  assert.equal(https.webhookConfigured, true);

  const local = getLeadsConfig({ LEADS_WEBHOOK_URL: "http://localhost:3000/leads" });
  assert.equal(local.webhookConfigured, true);

  for (const unsafeUrl of [
    "ftp://localhost/leads",
    "file://localhost/leads",
    "http://hooks.test/leads",
  ]) {
    const config = getLeadsConfig({ LEADS_WEBHOOK_URL: unsafeUrl });
    assert.equal(config.webhookConfigured, false, unsafeUrl);
    assert.equal(config.url, "", unsafeUrl);
  }
});

test("normalizeLead trims, lowercases and validates required fields", () => {
  const result = normalizeLead(validLead());
  assert.equal(result.ok, true);
  assert.equal(result.lead.email, "amina@example.com");
  assert.equal(result.lead.consent, true);

  const market = normalizeLead(
    validLead({ currency: "AED", country: "ae", plan: "pro", interval: "yearly" }),
  );
  assert.equal(market.ok, true);
  assert.equal(market.lead.currency, "aed");
  assert.equal(market.lead.country, "AE");

  const invalidMarket = normalizeLead(
    validLead({ currency: "XYZ", country: "UAE" }),
  );
  assert.equal(invalidMarket.ok, true);
  assert.equal(invalidMarket.lead.currency, "");
  assert.equal(invalidMarket.lead.country, "");

  const invalid = normalizeLead(validLead({ email: "nope", consent: false }));
  assert.equal(invalid.ok, false);
  assert.deepEqual(invalid.errors.sort(), ["consent", "email"]);

  const proOrder = normalizeLead(validLead({ plan: "pro", interval: "yearly" }));
  assert.equal(proOrder.ok, true);
  assert.equal(proOrder.lead.interval, "yearly");

  const badInterval = normalizeLead(
    validLead({ plan: "pro", interval: "weekly" }),
  );
  assert.equal(badInterval.ok, false);
  assert.deepEqual(badInterval.errors, ["interval"]);

  const unknownPlan = normalizeLead(validLead({ plan: "unknown" }));
  assert.equal(unknownPlan.ok, false);
  assert.deepEqual(unknownPlan.errors, ["plan"]);

  const serviceQuote = normalizeLead(
    validLead({ plan: "service", offer: "website", company: "", teamSize: "" }),
  );
  assert.equal(serviceQuote.ok, true);
  assert.equal(serviceQuote.lead.offer, "website");

  const serviceWithoutOffer = normalizeLead(
    validLead({ plan: "service", company: "", teamSize: "" }),
  );
  assert.equal(serviceWithoutOffer.ok, false);
  assert.deepEqual(serviceWithoutOffer.errors, ["offer"]);

  const serviceWithUnknownOffer = normalizeLead(
    validLead({ plan: "service", offer: "spaceship" }),
  );
  assert.equal(serviceWithUnknownOffer.ok, false);
  assert.deepEqual(serviceWithUnknownOffer.errors, ["offer"]);

  const planWithStrayOffer = normalizeLead(
    validLead({ plan: "business", offer: "website" }),
  );
  assert.equal(planWithStrayOffer.ok, false);
  assert.deepEqual(planWithStrayOffer.errors, ["offer"]);
});

test("normalizeLead treats a filled honeypot as spam", () => {
  const result = normalizeLead(validLead({ website: "https://spam.test" }));
  assert.equal(result.spam, true);
  assert.equal(result.ok, true);
  assert.equal(result.lead, null);
});

test("leads route rejects cross-origin requests", async () => {
  const response = await POST(
    leadRequest(validLead(), {
      origin: "https://evil.test",
      "x-forwarded-host": "dahka.test",
    }),
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("leads route reports invalid fields without echoing values", async () => {
  const response = await POST(
    leadRequest(validLead({ email: "secret-value", consent: false })),
  );
  const data = await response.json();
  assert.equal(response.status, 400);
  assert.equal(data.code, "INVALID_LEAD");
  assert.deepEqual(data.fields.sort(), ["consent", "email"]);
  assert.equal(JSON.stringify(data).includes("secret-value"), false);
});

test("leads route accepts spam without calling the webhook", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return Response.json({ ok: true });
  };
  const response = await POST(leadRequest(validLead({ website: "bot" })));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
  assert.equal(called, false);
});

test("leads route fails closed when no webhook is configured", async () => {
  const response = await POST(leadRequest(validLead()));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "LEADS_NOT_CONFIGURED");
});

test("leads route forwards a valid lead without the honeypot", async () => {
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  process.env.LEADS_WEBHOOK_TOKEN = "token-123";
  let received;
  globalThis.fetch = async (url, init) => {
    received = { url, init, body: JSON.parse(init.body) };
    return Response.json({ ok: true });
  };

  const response = await POST(leadRequest(validLead()));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).ok, true);
  assert.equal(received.url, "https://hooks.test/leads");
  assert.equal(received.init.headers.authorization, "Bearer token-123");
  assert.equal(received.body.source, "dahka-pricing");
  assert.equal(received.body.email, "amina@example.com");
  assert.equal("website" in received.body, false);
});

test("leads route forwards a Pro manual order", async () => {
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  let received;
  globalThis.fetch = async (url, init) => {
    received = JSON.parse(init.body);
    return Response.json({ ok: true });
  };
  const response = await POST(
    leadRequest(
      validLead({ plan: "pro", interval: "yearly", currency: "aed", country: "AE" }),
    ),
  );
  assert.equal(response.status, 200);
  assert.equal(received.plan, "pro");
  assert.equal(received.interval, "yearly");
  assert.equal(received.currency, "aed");
  assert.equal(received.country, "AE");
});

test("leads route tags service quotes with the services source", async () => {
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  let received;
  globalThis.fetch = async (url, init) => {
    received = JSON.parse(init.body);
    return Response.json({ ok: true });
  };
  const response = await POST(
    leadRequest(validLead({ plan: "service", offer: "automation" })),
  );
  assert.equal(response.status, 200);
  assert.equal(received.source, "dahka-services");
  assert.equal(received.offer, "automation");
});

test("leads route maps webhook failures to a stable code", async () => {
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  globalThis.fetch = async () => new Response("boom", { status: 500 });
  const response = await POST(leadRequest(validLead()));
  const data = await response.json();
  assert.equal(response.status, 502);
  assert.equal(data.code, "LEAD_DELIVERY_FAILED");
  assert.equal(JSON.stringify(data).includes("boom"), false);
});

test("a dead database delays the order by the budget, never loses it", async () => {
  process.env.DATABASE_URL = "postgres://example.test/dahka";
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  // The pool accepts the query and never answers: exactly what a suspended
  // database looks like from the route.
  setLeadsPoolForTesting({
    query: () => new Promise(() => {}),
    connect: () => new Promise(() => {}),
  });
  const delivered = [];
  globalThis.fetch = async (url, init) => {
    delivered.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  };

  const started = Date.now();
  const response = await POST(leadRequest(validLead()));
  const elapsed = Date.now() - started;
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.forwarded, true);
  assert.equal(data.stored, false);
  assert.equal(delivered.length, 1, "the order must reach the owner webhook");
  assert.equal(delivered[0].plan, "business");
  assert.ok(
    elapsed < LEAD_STORAGE_BUDGET_MS + 1500,
    `the visitor waited ${elapsed} ms, the budget is ${LEAD_STORAGE_BUDGET_MS} ms`,
  );
});

test("without a webhook, a dead database still refuses instead of pretending", async () => {
  process.env.DATABASE_URL = "postgres://example.test/dahka";
  setLeadsPoolForTesting({
    query: () => new Promise(() => {}),
    connect: () => new Promise(() => {}),
  });

  const response = await POST(leadRequest(validLead()));
  const data = await response.json();
  assert.equal(response.status, 502);
  assert.equal(data.code, "LEAD_STORAGE_FAILED");
});
