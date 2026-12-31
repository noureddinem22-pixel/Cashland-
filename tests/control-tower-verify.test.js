import test from "node:test";
import assert from "node:assert/strict";
import { buildGoogleEntity } from "../lib/control-tower/google-entity.js";
import { planMarketLaunch } from "../lib/billing/markets.js";
import { summarizeControlTower } from "../lib/control-tower/engine.js";
import { checkControlTower } from "../lib/control-tower/verify.js";

function livePayload(env = {}) {
  const plan = planMarketLaunch({ env });
  const google = buildGoogleEntity({ env, siteUrl: "https://dahka.example" });
  return {
    status: "ok",
    snapshot: summarizeControlTower(),
    google,
    markets: {
      summary: plan.summary,
      byWave: plan.byWave,
      firstMarket: plan.firstMarket,
    },
  };
}

test("a real tower payload passes the production contract", () => {
  const result = checkControlTower(livePayload());
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
});

test("an empty payload fails closed instead of passing", () => {
  assert.equal(checkControlTower(null).ok, false);
  assert.deepEqual(checkControlTower(null).errors, ["EMPTY_PAYLOAD"]);
  assert.equal(checkControlTower({}).ok, false);
});

test("a truncated market table is refused", () => {
  const payload = livePayload();
  payload.markets.summary.total = 33;
  const result = checkControlTower(payload);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("MARKETS_TOTAL"));
  assert.ok(result.errors.includes("MARKETS_STATUS_SUM"));
});

test("a lying google count is refused", () => {
  const payload = livePayload();
  payload.google.ok = payload.google.total;
  const result = checkControlTower(payload);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("GOOGLE_OK_MISMATCH"));
});

test("waves that do not cover every market are refused", () => {
  const payload = livePayload();
  payload.markets.byWave[0].total -= 1;
  const result = checkControlTower(payload);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("WAVES_TOTAL"));
});

test("an unknown blocker owner is refused", () => {
  const payload = livePayload();
  payload.google.blockers = [{ code: "X", owner: "intern" }];
  const result = checkControlTower(payload);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("GOOGLE_OWNER_UNKNOWN"));
});

test("strictReady can never exceed the chargeable markets", () => {
  const payload = livePayload();
  payload.markets.summary.strictReady = payload.markets.summary.chargeable + 1;
  const result = checkControlTower(payload);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("MARKETS_STRICT_OVER_CHARGEABLE"));
});
