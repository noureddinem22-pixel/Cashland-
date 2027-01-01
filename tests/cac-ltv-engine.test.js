import test from "node:test";
import assert from "node:assert/strict";
import { calculateCacLtv, SPEC } from "../lib/cac-ltv/engine.js";

test("cac-ltv: the example values give a 2,45 ratio", () => {
  const outcome = calculateCacLtv();
  assert.equal(outcome.ok, true);
  assert.equal(outcome.outputs.ltv, 2940);
  assert.equal(outcome.outputs.ratio, 2.45);
  assert.equal(outcome.outputs.paybackOrders, 1);
  assert.equal(outcome.outputs.maxCac, 980);
  assert.equal(outcome.outputs.profitFirstOrder, 270);
  assert.deepEqual(outcome.flags, ["LTV_RATIO_THIN"]);
});

test("cac-ltv: a CAC above the LTV is a losing acquisition", () => {
  const outcome = calculateCacLtv({ cac: 40 });
  assert.equal(outcome.outputs.ratio < 1, true);
  assert.deepEqual(outcome.flags, ["CAC_ABOVE_LTV"]);
});

test("cac-ltv: a one-off buyer must pay back on the first order", () => {
  const outcome = calculateCacLtv({ ordersPerCustomer: 1, cac: 10 });
  assert.equal(outcome.outputs.ltv, 1470);
  assert.deepEqual(outcome.flags, ["LTV_RATIO_THIN"]);
});

test("cac-ltv: no margin means no acquisition can be repaid", () => {
  const outcome = calculateCacLtv({ marginPct: 0 });
  assert.equal(outcome.outputs.paybackOrders, null);
  assert.equal(outcome.flags.includes("NO_MARGIN"), true);
  assert.equal(outcome.flags.includes("CAC_ABOVE_LTV"), true);
});

test("cac-ltv: a free acquisition has no ratio to divide by", () => {
  const outcome = calculateCacLtv({ cac: 0 });
  assert.equal(outcome.outputs.ratio, null);
  assert.equal(outcome.outputs.paybackOrders, 0);
  assert.equal(SPEC.outputs.some((output) => output.key === "maxCac"), true);
});
