import test from "node:test";
import assert from "node:assert/strict";

import { buildExport } from "../lib/apps/export.js";
import { runApp } from "../lib/apps/run.js";

const NOW = new Date("2026-12-17T12:34:56Z");

test("JSON export wraps the result with reproducible metadata", () => {
  const payload = runApp("dahka-fin-log", {
    invoices: [
      { amountCents: 990, currency: "EUR", status: "paid", interval: "monthly" },
    ],
    monthlyCostsEur: 0,
    cashEur: 1000,
  });
  const exported = buildExport({
    app: "dahka-fin-log",
    input: { monthlyCostsEur: 0 },
    result: payload.result,
    format: "json",
    now: NOW,
  });

  assert.equal(exported.filename, "dahka-dahka-fin-log-20261217-123456.json");
  assert.equal(exported.contentType, "application/json; charset=utf-8");
  const parsed = JSON.parse(exported.body);
  assert.equal(parsed.app, "dahka-fin-log");
  assert.equal(typeof parsed.action, "string");
  assert.equal(parsed.generatedAt, "2026-12-17T12:34:56.000Z");
  assert.equal(parsed.result.paidCents, 990);
});

test("CSV export flattens nested values and escapes quotes", () => {
  const exported = buildExport({
    app: "dreaming",
    result: {
      total: 1,
      tags: ["a", "b"],
      nested: { text: 'a "quoted", value\nline', empty: null, formula: "=SUM(A1)" },
      list: [],
    },
    format: "csv",
    now: NOW,
  });

  assert.equal(exported.filename, "dahka-dreaming-20261217-123456.csv");
  assert.ok(exported.body.startsWith("\uFEFF"));
  assert.match(exported.body, /"champ","valeur"/);
  assert.match(exported.body, /"total","1"/);
  assert.match(exported.body, /"tags\[0\]","a"/);
  assert.match(exported.body, /"nested\.empty",""/);
  assert.match(exported.body, /"nested\.formula","'=SUM\(A1\)"/);
  assert.match(exported.body, /"list","\[\]"/);
  assert.match(exported.body, /"a ""quoted"", value\nline"/);
});

test("export rejects unknown apps, formats and missing results", () => {
  assert.throws(
    () => buildExport({ app: "nope", result: {} }),
    (error) => error.code === "UNKNOWN_APP",
  );
  assert.throws(
    () => buildExport({ app: "dreaming", result: {}, format: "xml" }),
    (error) => error.code === "UNKNOWN_FORMAT",
  );
  assert.throws(
    () => buildExport({ app: "dreaming", result: undefined }),
    (error) => error.code === "MISSING_RESULT",
  );
});

test("CSV export caps very large results", () => {
  const exported = buildExport({
    app: "dreaming",
    result: { rows: Array.from({ length: 10001 }, (_, index) => index) },
    format: "csv",
    now: NOW,
  });
  assert.match(exported.body, /"_truncated","true"/);
});
