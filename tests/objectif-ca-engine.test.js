import test from "node:test";
import assert from "node:assert/strict";
import { calculateObjectifCa, SPEC } from "../lib/objectif-ca/engine.js";

test("objectif-ca: the example values translate a target into volume", () => {
  const outcome = calculateObjectifCa();
  assert.equal(outcome.ok, true);
  assert.equal(outcome.outputs.salesPerMonth, 204.08);
  assert.equal(outcome.outputs.visitorsPerMonth, 13606);
  assert.equal(outcome.outputs.visitorsPerDay, 454);
  assert.equal(outcome.outputs.netMarginPerMonth, 300000);
  assert.equal(outcome.outputs.adSpendPerMonth, 544218);
  assert.equal(outcome.outputs.maxCpc, 2205);
  assert.deepEqual(outcome.flags, ["CPC_ABOVE_MARGIN"]);
});

test("objectif-ca: a cheap click clears the CPC ceiling", () => {
  const outcome = calculateObjectifCa({ cpc: 0.1 });
  assert.deepEqual(outcome.flags, []);
});

test("objectif-ca: a zero conversion fails closed instead of dividing", () => {
  const outcome = calculateObjectifCa({ conversionPct: 0 });
  // Declared outputs stay present but null: the page prints "—", never a number.
  assert.equal(Object.values(outcome.outputs).every((value) => value === null), true);
  assert.deepEqual(outcome.flags, ["TARGET_UNREACHABLE"]);
});

test("objectif-ca: money stays in the currency minor unit", () => {
  const kwd = calculateObjectifCa({ currency: "KWD", target: 1000 });
  assert.equal(kwd.divisor, 1000);
  assert.equal(kwd.outputs.netMarginPerMonth, 300000);
  assert.equal(Number.isInteger(kwd.outputs.netMarginPerMonth), true);
  assert.equal(SPEC.outputs.some((output) => output.key === "maxCpc"), true);
});

test("objectif-ca: rejects out-of-range percentages", () => {
  const outcome = calculateObjectifCa({ marginPct: 500 });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.errors[0].code, "OUT_OF_RANGE");
});
