import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The 31/12/2026 outage was a 503, so `HTTP 200 + a reply` was a fine health
// test. Since `lib/ai/degraded-engine.js` shipped, the same outage answers 200
// with `degraded: true`: counting that as healthy makes every production gate
// green while visitors receive rules instead of a model. These gates must never
// accept a reduced-mode reply, whatever runs them.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const engineWatch = read(".github/workflows/engine-watch.yml");
const productionSmoke = read(".github/workflows/production-smoke.yml");
const uptimeMonitor = read(".github/workflows/uptime-monitor.yml");
const dailyReport = read(".github/workflows/daily-report.yml");

test("the engine watch reads the degraded flag from the chat reply", () => {
  assert.match(engineWatch, /degraded=\$\(node -e /);
  assert.match(engineWatch, /degraded=\$degraded/);
});

test("a reduced-mode reply is never considered healthy", () => {
  assert.match(
    engineWatch,
    /if \[ "\$status" = "200" \] && \[ -n "\$reply" \] && \[ "\$degraded" != "true" \]; then/,
  );
  assert.match(productionSmoke, /if\(r\.degraded===true\)/);
  assert.match(uptimeMonitor, /if\(r\.degraded===true\)/);
});

test("the daily report measures inference instead of trusting the declaration", () => {
  assert.match(dailyReport, /api\/health\?engine=1/);
  assert.match(dailyReport, /\[ "\$INFERENCE" = "verified" \]/);
});

test("the incident body says when the answer came from the reduced mode", () => {
  assert.match(engineWatch, /mode réduit : %s/);
  assert.match(engineWatch, /Le chat répond en mode réduit/);
});

test("the incident is closed only on a non-degraded answer", () => {
  assert.match(engineWatch, /non dégradée/);
});
