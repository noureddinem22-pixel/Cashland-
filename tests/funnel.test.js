import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  FUNNEL_EVENTS,
  funnelDayKey,
  funnelErrorCode,
  incrementFunnelCounter,
  isFunnelEvent,
  isRevenueFunnelEvent,
  listFunnelCounters,
  resetFunnelSchemaForTesting,
  summarizeFunnel,
} from "../lib/funnel.js";
import { createFunnelGetHandler, GET, POST } from "../app/api/funnel/route.js";

afterEach(() => {
  resetFunnelSchemaForTesting();
  delete process.env.LEADS_ADMIN_TOKEN;
  delete process.env.ADMIN_API_TOKEN;
  delete process.env.POSTGRES_URL;
  delete process.env.DATABASE_URL;
});

function fakePool() {
  const calls = [];
  const store = new Map();
  return {
    calls,
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql.startsWith("CREATE TABLE")) return { rows: [] };
      if (sql.startsWith("INSERT")) {
        const key = `${params[0]}|${params[1]}`;
        const total = (store.get(key) || 0) + 1;
        store.set(key, total);
        return { rows: [{ total }] };
      }
      if (sql.startsWith("SELECT")) {
        return {
          rows: [...store.entries()].map(([key, total]) => {
            const [day, event] = key.split("|");
            return { day, event, total };
          }),
        };
      }
      throw new Error(`unexpected sql: ${sql}`);
    },
  };
}

test("funnel events are an exact allowlist", () => {
  assert.equal(isFunnelEvent("guardian_view"), true);
  assert.equal(isFunnelEvent("report_generated"), true);
  assert.equal(isFunnelEvent("pilot_click"), true);
  assert.equal(isFunnelEvent("email"), false);
  assert.equal(isFunnelEvent(""), false);
  assert.equal(isFunnelEvent(null), false);
  // 266 marketing events + the 8 revenue-funnel steps emitted by /api/events.
  assert.equal(FUNNEL_EVENTS.size, 274);
  assert.equal(isFunnelEvent("landing_view"), true);
  assert.equal(isFunnelEvent("pricing_view"), true);
  assert.equal(isFunnelEvent("order_intent"), true);
  assert.equal(isFunnelEvent("checkout_started"), true);
  assert.equal(isFunnelEvent("license_activated"), true);
  assert.equal(isRevenueFunnelEvent("landing_view"), true);
  assert.equal(isRevenueFunnelEvent("guardian_view"), false);
});

test("increment stores only day, event and total", async () => {
  const pool = fakePool();
  const now = new Date("2026-12-28T10:00:00Z");
  const first = await incrementFunnelCounter("guardian_view", { pool, now });
  const second = await incrementFunnelCounter("guardian_view", { pool, now });
  assert.deepEqual(first, {
    recorded: true,
    day: "2026-12-28",
    event: "guardian_view",
    total: 1,
  });
  assert.equal(second.total, 2);
  const insert = pool.calls.find((call) => call.sql.startsWith("INSERT"));
  assert.deepEqual(insert.params, ["2026-12-28", "guardian_view"]);
  assert.doesNotMatch(insert.sql, /ip|cookie|agent|email/i);
});

test("invalid event and missing database never pretend to record", async () => {
  const logs = [];
  const invalid = await incrementFunnelCounter("nope", {
    env: {},
    log: (line) => logs.push(line),
  });
  assert.equal(invalid.recorded, false);
  assert.equal(invalid.reason, "invalid_event");

  const unconfigured = await incrementFunnelCounter("pilot_click", {
    env: {},
    now: new Date("2026-12-28T10:00:00Z"),
    log: (...args) => logs.push(args.join(" ")),
  });
  assert.equal(unconfigured.recorded, false);
  assert.equal(unconfigured.reason, "not_configured");
  assert.match(logs.join("\n"), /\[funnel\].*pilot_click/);
  assert.doesNotMatch(logs.join("\n"), /@/);
});

test("list and summary compute honest rates, null without denominator", async () => {
  const pool = fakePool();
  const now = new Date("2026-12-28T10:00:00Z");
  for (let i = 0; i < 10; i += 1) {
    await incrementFunnelCounter("guardian_view", { pool, now });
  }
  for (let i = 0; i < 4; i += 1) {
    await incrementFunnelCounter("csv_import_started", { pool, now });
  }
  for (let i = 0; i < 3; i += 1) {
    await incrementFunnelCounter("report_generated", { pool, now });
  }
  await incrementFunnelCounter("pilot_click", { pool, now });

  const listed = await listFunnelCounters({ pool, days: 7 });
  assert.equal(listed.configured, true);
  const summary = summarizeFunnel(listed.rows);
  assert.equal(summary.totals.guardian_view, 10);
  assert.equal(summary.rates.import_per_guardian_view, 40);
  assert.equal(summary.rates.report_per_import, 75);
  assert.equal(summary.rates.pilot_click_per_report, 33.3);

  const empty = summarizeFunnel([]);
  assert.equal(empty.rates.import_per_guardian_view, null);
  assert.equal(funnelDayKey(new Date("2026-12-28T23:59:00Z")), "2026-12-28");
});

function postRequest(body, headers = {}) {
  return new Request("https://dahka.test/api/funnel", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("POST rejects cross-origin and unknown events, ignores extra fields", async () => {
  const cross = await POST(
    postRequest(
      { name: "guardian_view" },
      { origin: "https://evil.test", host: "dahka.test" },
    ),
  );
  assert.equal(cross.status, 403);

  const unknown = await POST(postRequest({ name: "email", value: "a@b.c" }));
  assert.equal(unknown.status, 400);

  const ok = await POST(
    postRequest({ name: "guardian_view", email: "a@b.c", ip: "1.2.3.4" }),
  );
  assert.equal(ok.status, 200);
  const payload = await ok.json();
  assert.equal(payload.recorded, false);
  assert.equal(payload.reason, "not_configured");
});

test("GET requires admin auth and stays honest without a database", async () => {
  process.env.LEADS_ADMIN_TOKEN = "test-admin-token-123456";
  const anonymous = await GET(new Request("https://dahka.test/api/funnel"));
  assert.equal(anonymous.status, 401);

  const authed = await GET(
    new Request("https://dahka.test/api/funnel?days=7", {
      headers: { authorization: "Bearer test-admin-token-123456" },
    }),
  );
  assert.equal(authed.status, 503);
  const payload = await authed.json();
  assert.equal(payload.code, "FUNNEL_NOT_CONFIGURED");
});

const measuredRevenue = {
  state: "measured",
  source: "dahka_billing.invoice_ledger",
  currencies: [{ currency: "eur", netMinor: 3000 }],
  invoiceCount: 1,
  paidInvoiceCount: 1,
  refundCount: 0,
  netMinor: 3000,
  netCurrency: "eur",
  netLabel: "30,00 €",
};

test("GET joins the measured funnel with the measured ledger", async () => {
  const pool = fakePool();
  const now = new Date("2027-01-01T10:00:00Z");
  for (let i = 0; i < 100; i += 1) {
    await incrementFunnelCounter("landing_view", { pool, now });
  }
  for (let i = 0; i < 25; i += 1) {
    await incrementFunnelCounter("pricing_view", { pool, now });
  }
  for (let i = 0; i < 5; i += 1) {
    await incrementFunnelCounter("order_intent", { pool, now });
  }

  const handler = createFunnelGetHandler({
    env: { LEADS_ADMIN_TOKEN: "test-admin-token-123456" },
    pool,
    readRevenue: async () => measuredRevenue,
  });
  const response = await handler(
    new Request("https://dahka.test/api/funnel?days=7", {
      headers: { authorization: "Bearer test-admin-token-123456" },
    }),
  );
  assert.equal(response.status, 200);
  const body = await response.json();

  assert.equal(body.summary.totals.landing_view, 100);
  assert.equal(body.revenue.state, "measured");
  assert.equal(body.acquisition.state, "measured");
  const counts = Object.fromEntries(body.acquisition.steps.map((step) => [step.id, step.count]));
  assert.equal(counts.landing_view, 100);
  assert.equal(counts.pricing_view, 25);
  assert.equal(counts.checkout_started, 0);
  const conversion = body.acquisition.conversions[0];
  assert.equal(conversion.from, "landing_view");
  assert.equal(conversion.to, "pricing_view");
  assert.equal(conversion.rate, 0.25);
  // 3000 minor over 100 landing views, a single currency: a real integer.
  assert.equal(body.acquisition.revenue.revenuePerLandingViewMinor, 30);
});

test("an unreadable ledger is reported as unmeasured, never as a zero euro", async () => {
  const pool = fakePool();
  await incrementFunnelCounter("landing_view", {
    pool,
    now: new Date("2027-01-01T10:00:00Z"),
  });

  const handler = createFunnelGetHandler({
    env: { LEADS_ADMIN_TOKEN: "test-admin-token-123456" },
    pool,
    readRevenue: async () => ({
      state: "unmeasured",
      source: "dahka_billing.invoice_ledger",
      reason: "REVENUE_STORE_NOT_CONFIGURED",
      currencies: [],
      netMinor: null,
      netLabel: null,
    }),
  });
  const response = await handler(
    new Request("https://dahka.test/api/funnel", {
      headers: { authorization: "Bearer test-admin-token-123456" },
    }),
  );
  const body = await response.json();
  assert.equal(body.acquisition.state, "measured");
  assert.equal(body.acquisition.revenue.state, "unmeasured");
  assert.equal(body.acquisition.revenue.revenuePerLandingViewMinor, null);
  assert.equal(body.acquisition.revenue.revenuePerLandingViewReason, "unmeasured");
});

test("a refused CREATE does not hide a readable counter table", async () => {
  resetFunnelSchemaForTesting();
  const calls = [];
  const pool = {
    async query(sql) {
      calls.push(sql);
      if (sql.startsWith("CREATE TABLE")) {
        const error = new Error("permission denied for schema public");
        error.code = "42501";
        throw error;
      }
      return { rows: [{ day: "2027-01-01", event: "landing_view", total: 3 }] };
    },
  };

  const result = await listFunnelCounters({ pool, days: 7 });
  assert.equal(result.configured, true);
  assert.equal(result.rows[0].event, "landing_view");
  assert.equal(calls.filter((sql) => sql.startsWith("SELECT")).length, 1);
});

test("a read failure exposes a SQLSTATE, never a driver message", async () => {
  resetFunnelSchemaForTesting();
  const missing = {
    async query(sql) {
      if (sql.startsWith("CREATE TABLE")) return { rows: [] };
      const error = new Error('relation "funnel_daily_counters" does not exist');
      error.code = "42P01";
      throw error;
    },
  };
  await assert.rejects(
    () => listFunnelCounters({ pool: missing }),
    (error) => funnelErrorCode(error) === "42P01",
  );
  assert.equal(funnelErrorCode(new Error("boom")), "UNKNOWN");
  assert.equal(funnelErrorCode({ code: "not-a-sqlstate" }), "UNKNOWN");
});
