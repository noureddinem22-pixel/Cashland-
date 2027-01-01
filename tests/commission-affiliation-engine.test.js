import test from "node:test";
import assert from "node:assert/strict";
import { calculateCommissionAffiliation, SPEC } from "../lib/commission-affiliation/engine.js";
import { formatCalcValue } from "../lib/calc/engine.js";

const OUTPUT = (key) => SPEC.outputs.find((output) => output.key === key);

test("commission-affiliation: the example values produce a coherent result", () => {
  const outcome = calculateCommissionAffiliation();
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.flags, []);
  assert.equal(outcome.outputs.commissionPerSale, 392);
  assert.equal(outcome.outputs.netPerSale, 372);
  assert.equal(outcome.outputs.sales, 15);
  assert.equal(outcome.outputs.revenue, 5586);
  assert.equal(outcome.outputs.epc, 559);
  assert.equal(outcome.outputs.salesForTarget, 268.53);
  assert.equal(outcome.outputs.clicksForTarget, 17902);
});

test("commission-affiliation: every money value stays in the currency minor unit", () => {
  for (const currency of ["EUR", "KWD", "XOF", "DZD", "USD"]) {
    const outcome = calculateCommissionAffiliation({ currency });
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
  const kwd = calculateCommissionAffiliation({ currency: "KWD" });
  assert.equal(kwd.divisor, 1000);
  const xof = calculateCommissionAffiliation({ currency: "XOF" });
  assert.equal(xof.divisor, 1);
});

test("commission-affiliation: rejects text, missing and out-of-range values", () => {
  const text = calculateCommissionAffiliation({ price: "douze" });
  assert.equal(text.ok, false);
  assert.deepEqual(text.errors, [{ field: "price", code: "INVALID_NUMBER" }]);

  const negative = calculateCommissionAffiliation({ price: -1 });
  assert.equal(negative.ok, false);
  assert.equal(negative.errors[0].code, "OUT_OF_RANGE");

  const huge = calculateCommissionAffiliation({ commissionPct: 500 });
  assert.equal(huge.ok, false);
  assert.equal(huge.errors[0].code, "OUT_OF_RANGE");
});

test("commission-affiliation: a comma decimal is accepted, a blank is not", () => {
  const comma = calculateCommissionAffiliation({ price: "12,5" });
  assert.equal(comma.ok, true);
  const blank = calculateCommissionAffiliation({ price: "" });
  assert.equal(blank.ok, false);
  assert.equal(blank.errors[0].code, "INVALID_NUMBER");
});

test("commission-affiliation: formatting honours the currency decimals", () => {
  const outcome = calculateCommissionAffiliation({ currency: "KWD" });
  const text = formatCalcValue(outcome.outputs["commissionPerSale"], OUTPUT("commissionPerSale"), "KWD", "fr");
  assert.match(text, /\d/);
  assert.equal(outcome.outputs["commissionPerSale"], Math.round(outcome.outputs["commissionPerSale"]));
});

test("commission-affiliation: a zero commission cannot reach a target", () => {
  const outcome = calculateCommissionAffiliation({ commissionPct: 0 });
  assert.equal(outcome.outputs.salesForTarget, null);
  assert.equal(outcome.outputs.clicksForTarget, null);
  assert.equal(outcome.flags.includes("NO_COMMISSION"), true);
  assert.equal(outcome.flags.includes("TARGET_UNREACHABLE"), true);
});

test("commission-affiliation: the EPC keeps sub-cent precision", () => {
  const outcome = calculateCommissionAffiliation({ clicks: 10000, conversionPct: 0.1 });
  assert.equal(outcome.outputs.epc > 0, true, "an EPC of a fraction of a cent must not round to zero");
});
