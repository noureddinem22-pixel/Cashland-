import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/leads/route.js";
import { normalizeLead } from "../lib/leads.js";
import {
  checkLeadRateLimit,
  extractClientIp,
  resetLeadRateLimit,
} from "../lib/leads-rate-limit.js";
import {
  buildServiceQuoteSummary,
  SERVICE_QUOTE_CURRENCIES,
  SERVICE_QUOTE_TIMELINES,
  validateServiceQuoteInput,
} from "../lib/services/quote-summary.js";
import { SUPPORTED_LOCALES } from "../lib/i18n/locales.js";

const ORIGIN = "https://dahka.example";

function makeLeadRequest(body, headers = {}) {
  return new Request(`${ORIGIN}/api/leads`, {
    method: "POST",
    headers: {
      origin: ORIGIN,
      host: "dahka.example",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

const VALID_QUOTE = {
  plan: "service",
  offer: "diagnostic",
  currency: "dzd",
  timeline: "2-4w",
  name: "Karim Benali",
  email: "karim@example.com",
  company: "Atelier Dziri",
  message: "Audit technique complet de notre site e-commerce et automatisation des devis.",
  consent: true,
};

test("validateServiceQuoteInput enforces strict client/shared rules across EUR/USD/DZD", () => {
  assert.deepEqual([...SERVICE_QUOTE_CURRENCIES], ["eur", "usd", "dzd"]);
  assert.deepEqual([...SERVICE_QUOTE_TIMELINES], [
    "flexible",
    "urgent",
    "2-4w",
    "1-3m",
  ]);

  for (const currency of SERVICE_QUOTE_CURRENCIES) {
    const ok = validateServiceQuoteInput({ ...VALID_QUOTE, currency });
    assert.equal(ok.ok, true);
    assert.equal(ok.values.currency, currency);
  }

  const bad = validateServiceQuoteInput({
    name: "A",
    email: "not-an-email",
    offer: "unknown",
    currency: "gbp",
    timeline: "yesterday",
    message: "court",
    consent: false,
  });
  assert.equal(bad.ok, false);
  for (const field of [
    "name",
    "email",
    "offer",
    "currency",
    "timeline",
    "message",
    "consent",
  ]) {
    assert.ok(bad.errors.includes(field), `expected error on ${field}`);
  }
});

test("buildServiceQuoteSummary generates copyable summaries in all 4 locales and adds indicative DZD note", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const dzdSummary = buildServiceQuoteSummary({
      offerName: "Diagnostic technique",
      offerPrice: "7 000 DZD",
      cadence: "forfait",
      currency: "dzd",
      name: VALID_QUOTE.name,
      email: VALID_QUOTE.email,
      company: VALID_QUOTE.company,
      timelineLabel: "2-4w",
      message: VALID_QUOTE.message,
      locale,
    });
    assert.match(dzdSummary.subject, /DZD/);
    assert.match(dzdSummary.body, /Karim Benali/);
    assert.match(dzdSummary.body, /karim@example\.com/);
    assert.match(dzdSummary.body, /Atelier Dziri/);
    assert.match(dzdSummary.body, /DZD|دينار جزائري/);

    const eurSummary = buildServiceQuoteSummary({
      offerName: "Diagnostic technique",
      offerPrice: "49 €",
      cadence: "forfait",
      currency: "eur",
      name: VALID_QUOTE.name,
      email: VALID_QUOTE.email,
      message: VALID_QUOTE.message,
      locale,
    });
    assert.match(eurSummary.subject, /EUR/);
    assert.doesNotMatch(eurSummary.body, /indicatif ; aucun encaissement local DZD/);
  }
});

test("normalizeLead validates service timeline and preserves currency/company", () => {
  const ok = normalizeLead(VALID_QUOTE);
  assert.equal(ok.ok, true);
  assert.equal(ok.lead.plan, "service");
  assert.equal(ok.lead.offer, "diagnostic");
  assert.equal(ok.lead.currency, "dzd");
  assert.equal(ok.lead.timeline, "2-4w");
  assert.equal(ok.lead.company, "Atelier Dziri");

  const badTimeline = normalizeLead({ ...VALID_QUOTE, timeline: "asap-invalid" });
  assert.equal(badTimeline.ok, false);
  assert.ok(badTimeline.errors.includes("timeline"));

  const withPhoneAndMode = normalizeLead({
    ...VALID_QUOTE,
    phone: "+213 555 12 34 56",
    mode: "ecommerce",
    locale: "dz",
  });
  assert.equal(withPhoneAndMode.ok, true);
  assert.equal(withPhoneAndMode.lead.phone, "+213 555 12 34 56");
  assert.equal(withPhoneAndMode.lead.mode, "ecommerce");
  assert.equal(withPhoneAndMode.lead.locale, "dz");

  const badPhone = normalizeLead({ ...VALID_QUOTE, phone: "abc" });
  assert.equal(badPhone.ok, false);
  assert.ok(badPhone.errors.includes("phone"));

  const badMode = normalizeLead({ ...VALID_QUOTE, mode: "invalid_mode" });
  assert.equal(badMode.ok, false);
  assert.ok(badMode.errors.includes("mode"));

  const summaryWithRef = buildServiceQuoteSummary({
    offerName: "Automatisation simple",
    offerPrice: "199 €",
    cadence: "forfait",
    currency: "eur",
    name: VALID_QUOTE.name,
    email: VALID_QUOTE.email,
    phone: "+33 6 12 34 56 78",
    modeLabel: "E-commerce FR / Darija",
    leadReference: "DHK-20261224-A1B2C3",
    message: VALID_QUOTE.message,
    locale: "fr",
  });
  assert.match(summaryWithRef.body, /DHK-20261224-A1B2C3/);
  assert.match(summaryWithRef.body, /\+33 6 12 34 56 78/);
  assert.match(summaryWithRef.body, /E-commerce FR \/ Darija/);
});

test("lead rate limiter tracks sliding window per IP and resets after window", async () => {
  resetLeadRateLimit();
  const req = new Request(`${ORIGIN}/api/leads`, {
    headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
  });
  assert.equal(extractClientIp(req), "203.0.113.10");

  const base = 1_700_000_000_000;
  const r1 = await checkLeadRateLimit({
    ip: "203.0.113.10",
    now: base,
    max: 2,
    windowMs: 60_000,
    env: {},
  });
  const r2 = await checkLeadRateLimit({
    ip: "203.0.113.10",
    now: base + 1000,
    max: 2,
    windowMs: 60_000,
    env: {},
  });
  const r3 = await checkLeadRateLimit({
    ip: "203.0.113.10",
    now: base + 2000,
    max: 2,
    windowMs: 60_000,
    env: {},
  });
  const otherIp = await checkLeadRateLimit({
    ip: "198.51.100.22",
    now: base + 2000,
    max: 2,
    windowMs: 60_000,
    env: {},
  });
  const afterWindow = await checkLeadRateLimit({
    ip: "203.0.113.10",
    now: base + 61_000,
    max: 2,
    windowMs: 60_000,
    env: {},
  });

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 58);
  assert.equal(otherIp.allowed, true);
  assert.equal(afterWindow.allowed, true);
  resetLeadRateLimit();
});

test("POST /api/leads enforces 429 LEAD_RATE_LIMITED with Retry-After header", async () => {
  resetLeadRateLimit();
  await withEnv(
    {
      LEADS_RATE_LIMIT_MAX: "2",
      LEADS_RATE_LIMIT_WINDOW_MS: "60000",
      LEADS_WEBHOOK_URL: undefined,
      UPSTASH_REDIS_REST_URL: undefined,
      UPSTASH_REDIS_REST_TOKEN: undefined,
    },
    async () => {
      const ipHeader = { "x-forwarded-for": "203.0.113.77" };
      const first = await POST(makeLeadRequest(VALID_QUOTE, ipHeader));
      assert.equal(first.status, 503);
      assert.equal((await first.json()).code, "LEADS_NOT_CONFIGURED");

      const second = await POST(makeLeadRequest(VALID_QUOTE, ipHeader));
      assert.equal(second.status, 503);

      const third = await POST(makeLeadRequest(VALID_QUOTE, ipHeader));
      assert.equal(third.status, 429);
      const data = await third.json();
      assert.equal(data.code, "LEAD_RATE_LIMITED");
      assert.ok(Number(third.headers.get("retry-after")) >= 1);
    },
  );
  resetLeadRateLimit();
});

test("POST /api/leads delivers service quote payload with currency and timeline when webhook is configured", async () => {
  resetLeadRateLimit();
  let forwarded = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    forwarded = { url, body: JSON.parse(options.body) };
    return new Response(null, { status: 204 });
  };
  try {
    await withEnv(
      {
        LEADS_WEBHOOK_URL: "https://hooks.example/services",
        LEADS_WEBHOOK_TOKEN: undefined,
        LEADS_RATE_LIMIT_MAX: "10",
        UPSTASH_REDIS_REST_URL: undefined,
        UPSTASH_REDIS_REST_TOKEN: undefined,
      },
      async () => {
        const res = await POST(
          makeLeadRequest(VALID_QUOTE, { "x-forwarded-for": "203.0.113.88" }),
        );
        assert.equal(res.status, 200);
        assert.equal(forwarded.url, "https://hooks.example/services");
        assert.equal(forwarded.body.source, "dahka-services");
        assert.equal(forwarded.body.offer, "diagnostic");
        assert.equal(forwarded.body.currency, "dzd");
        assert.equal(forwarded.body.timeline, "2-4w");
        assert.equal(forwarded.body.company, "Atelier Dziri");
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
    resetLeadRateLimit();
  }
});
