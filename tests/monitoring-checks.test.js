import test from "node:test";
import assert from "node:assert/strict";
import { MONITORING_TARGETS, evaluateCheck, summarizeChecks } from "../lib/monitoring/checks.js";

const page = { id: "x", url: "https://example.test", kind: "page" };
const health = { id: "h", url: "https://example.test/api/health", kind: "health" };
const now = 1_000_000;

test("cibles de monitoring définies et uniques", () => {
  assert.ok(MONITORING_TARGETS.length >= 3);
  assert.equal(new Set(MONITORING_TARGETS.map((t) => t.id)).size, MONITORING_TARGETS.length);
  for (const t of MONITORING_TARGETS) assert.match(t.url, /^https:\/\//);
});

test("page joignable fraîche = ok", () => {
  assert.equal(evaluateCheck(page, { httpStatus: 200, checkedAt: now }, now).ok, true);
});

test("sans observation, jamais ok", () => {
  assert.equal(evaluateCheck(page, null, now).status, "unknown");
  assert.equal(evaluateCheck(page, { httpStatus: 200 }, now).status, "stale");
});

test("observation ancienne = stale, pas ok", () => {
  assert.equal(evaluateCheck(page, { httpStatus: 200, checkedAt: now - 16 * 60 * 1000 }, now).status, "stale");
});

test("HTTP 500 = down", () => {
  assert.equal(evaluateCheck(page, { httpStatus: 500, checkedAt: now }, now).status, "down");
});

test("healthcheck ready=false = degraded", () => {
  const r = evaluateCheck(health, { httpStatus: 200, checkedAt: now, body: { ready: false } }, now);
  assert.equal(r.status, "degraded");
  assert.equal(evaluateCheck(health, { httpStatus: 200, checkedAt: now, body: { ready: true } }, now).ok, true);
});

test("résumé honnête", () => {
  const s = summarizeChecks([{ id: "a", ok: true }, { id: "b", ok: false }]);
  assert.deepEqual(s, { total: 2, ok: 1, failing: ["b"], healthy: false });
  assert.equal(summarizeChecks([]).healthy, false);
});
