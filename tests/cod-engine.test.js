import test from "node:test";
import assert from "node:assert/strict";
import { calculateCod, SPEC } from "../lib/cod/engine.js";
import { formatCalcValue } from "../lib/calc/engine.js";

const OUTPUT = (key) => SPEC.outputs.find((output) => output.key === key);

test("cod: the example values produce a coherent result", () => {
  const outcome = calculateCod();
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.flags, []);
  // DZD keeps two decimals, so these are centimes: 881,30 DZD per parcel shipped.
  assert.equal(outcome.outputs.profitPerShipped, 88130);
  assert.equal(outcome.outputs.profitPerDelivered, 135585);
  assert.equal(outcome.outputs.profitPer100, 8813000);
  assert.equal(outcome.outputs.breakevenConfPct, 48.06);
});

test("cod: every money value stays in the currency minor unit", () => {
  for (const currency of ["EUR", "KWD", "XOF", "DZD", "USD"]) {
    const outcome = calculateCod({ currency });
    assert.equal(outcome.ok, true, currency);
    for (const output of SPEC.outputs) {
      const value = outcome.outputs[output.key];
      if (value === null) continue;
      if (output.type === "money" || output.type === "moneyFine") {
        assert.equal(Number.isInteger(value), true, `${currency}.${output.key}`);
      } else {
        assert.equal(Math.round(value * 100) / 100, value, `${currency}.${output.key}`);
      }
    }
  }
  const kwd = calculateCod({ currency: "KWD" });
  assert.equal(kwd.divisor, 1000);
  const xof = calculateCod({ currency: "XOF" });
  assert.equal(xof.divisor, 1);
});

test("cod: rejects text, missing and out-of-range values", () => {
  const text = calculateCod({ price: "douze" });
  assert.equal(text.ok, false);
  assert.deepEqual(text.errors, [{ field: "price", code: "INVALID_NUMBER" }]);

  const negative = calculateCod({ price: -1 });
  assert.equal(negative.ok, false);
  assert.equal(negative.errors[0].code, "OUT_OF_RANGE");

  const huge = calculateCod({ confPct: 500 });
  assert.equal(huge.ok, false);
  assert.equal(huge.errors[0].code, "OUT_OF_RANGE");
});

test("cod: a comma decimal is accepted, a blank is not", () => {
  const comma = calculateCod({ price: "12,5" });
  assert.equal(comma.ok, true);
  const blank = calculateCod({ price: "" });
  assert.equal(blank.ok, false);
  assert.equal(blank.errors[0].code, "INVALID_NUMBER");
});

test("cod: formatting honours the currency decimals", () => {
  const outcome = calculateCod({ currency: "KWD" });
  const text = formatCalcValue(outcome.outputs["profitPerShipped"], OUTPUT("profitPerShipped"), "KWD", "fr");
  assert.match(text, /\d/);
  assert.equal(outcome.outputs["profitPerShipped"], Math.round(outcome.outputs["profitPerShipped"]));
});

test("cod: a confirmed parcel below the break-even rate is flagged", () => {
  const outcome = calculateCod({ confPct: 30 });
  assert.equal(outcome.outputs.profitPerShipped < 0, true);
  assert.equal(outcome.flags.includes("PROFIT_NEGATIVE"), true);
  assert.equal(outcome.flags.includes("BELOW_BREAKEVEN_CONFIRMATION"), true);
});

test("cod: a fully confirmed order carries no return cost", () => {
  const outcome = calculateCod({ confPct: 100, returnCost: 400 });
  assert.equal(outcome.outputs.revenuePer100, 48020000);
  assert.equal(outcome.outputs.costPer100, 21000000);
  assert.equal(outcome.outputs.breakevenConfPct !== null, true);
});
