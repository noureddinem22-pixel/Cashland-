import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  FUNNEL_EVENTS,
  funnelDayKey,
  incrementFunnelCounter,
  isFunnelEvent,
  listFunnelCounters,
  resetFunnelSchemaForTesting,
  summarizeFunnel,
} from "../lib/funnel.js";
import { GET, POST } from "../app/api/funnel/route.js";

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
  assert.equal(FUNNEL_EVENTS.size, 116);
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
