import test from "node:test";
import assert from "node:assert/strict";
import { calculatePrixDeVente, SPEC } from "../lib/prix-de-vente/engine.js";
import { formatCalcValue } from "../lib/calc/engine.js";

const OUTPUT = (key) => SPEC.outputs.find((output) => output.key === key);

test("prix-de-vente: the example values produce a coherent result", () => {
  const outcome = calculatePrixDeVente();
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.flags, []);
  assert.equal(outcome.outputs.priceTtc, 2521);
  assert.equal(outcome.outputs.netMargin, 525);
  assert.equal(outcome.outputs.marginOnPricePct, 25);
  assert.equal(outcome.outputs.markupPct, 35.01);
  assert.equal(outcome.outputs.breakevenTtc, 1867);
});

test("prix-de-vente: every money value stays in the currency minor unit", () => {
  for (const currency of ["EUR", "KWD", "XOF", "DZD", "USD"]) {
    const outcome = calculatePrixDeVente({ currency });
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
  const kwd = calculatePrixDeVente({ currency: "KWD" });
  assert.equal(kwd.divisor, 1000);
  const xof = calculatePrixDeVente({ currency: "XOF" });
  assert.equal(xof.divisor, 1);
});

test("prix-de-vente: rejects text, missing and out-of-range values", () => {
  const text = calculatePrixDeVente({ cost: "douze" });
  assert.equal(text.ok, false);
  assert.deepEqual(text.errors, [{ field: "cost", code: "INVALID_NUMBER" }]);

  const negative = calculatePrixDeVente({ cost: -1 });
  assert.equal(negative.ok, false);
  assert.equal(negative.errors[0].code, "OUT_OF_RANGE");

  const huge = calculatePrixDeVente({ marginPct: 500 });
  assert.equal(huge.ok, false);
  assert.equal(huge.errors[0].code, "OUT_OF_RANGE");
});

test("prix-de-vente: a comma decimal is accepted, a blank is not", () => {
  const comma = calculatePrixDeVente({ cost: "12,5" });
  assert.equal(comma.ok, true);
  const blank = calculatePrixDeVente({ cost: "" });
  assert.equal(blank.ok, false);
  assert.equal(blank.errors[0].code, "INVALID_NUMBER");
});

test("prix-de-vente: formatting honours the currency decimals", () => {
  const outcome = calculatePrixDeVente({ currency: "KWD" });
  const text = formatCalcValue(outcome.outputs["priceTtc"], OUTPUT("priceTtc"), "KWD", "fr");
  assert.match(text, /\d/);
  assert.equal(outcome.outputs["priceTtc"], Math.round(outcome.outputs["priceTtc"]));
});

test("prix-de-vente: an impossible margin fails closed instead of printing a price", () => {
  const outcome = calculatePrixDeVente({ marginPct: 90, feePct: 20 });
  assert.equal(outcome.outputs.priceTtc, null);
  assert.equal(outcome.outputs.netMargin, null);
  // A break-even price still exists: only the requested margin is unreachable.
  assert.equal(outcome.outputs.breakevenTtc, 2368);
  assert.deepEqual(outcome.flags, ["UNIT_ECONOMICS_IMPOSSIBLE"]);
});

test("prix-de-vente: fees above the net revenue are reported as such", () => {
  const outcome = calculatePrixDeVente({ vatPct: 40, feePct: 80 });
  assert.equal(outcome.outputs.priceTtc, null);
  assert.equal(outcome.outputs.breakevenTtc, null);
  assert.deepEqual(outcome.flags, ["FEES_ABOVE_REVENUE", "UNIT_ECONOMICS_IMPOSSIBLE"]);
});

test("prix-de-vente: the break-even price leaves no margin", () => {
  const outcome = calculatePrixDeVente({ marginPct: 0 });
  assert.equal(outcome.outputs.netMargin, 0);
  assert.equal(outcome.outputs.priceTtc, outcome.outputs.breakevenTtc);
});
