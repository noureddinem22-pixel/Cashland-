import test from "node:test";
import assert from "node:assert/strict";
import {
  MARGIN_DEFAULTS,
  MARGIN_FIELDS,
  MARGIN_PRESETS,
  calculateMargin,
  computeMargin,
  normalizeMarginInput,
} from "../lib/margin/engine.js";

function minorToMajor(result, minor) {
  return minor / result.divisor;
}

test("default scenario returns a known, internally consistent breakdown", () => {
  const outcome = calculateMargin({});
  assert.equal(outcome.ok, true);
  const { perOrder, thresholds, monthly, currency, divisor } = outcome.result;

  assert.equal(currency, "EUR");
  assert.equal(divisor, 100);
  assert.deepEqual(
    {
      gross: perOrder.gross,
      vat: perOrder.vat,
      net: perOrder.net,
      platformFee: perOrder.platformFee,
      affiliateFee: perOrder.affiliateFee,
      paymentFee: perOrder.paymentFee,
      fees: perOrder.fees,
      profit: perOrder.profit,
      marginPct: perOrder.marginPct,
      returnCost: perOrder.returnCost,
      expectedProfit: perOrder.expectedProfit,
      expectedMarginPct: perOrder.expectedMarginPct,
    },
    {
      gross: 3990,
      vat: 665,
      net: 3325,
      platformFee: 200,
      affiliateFee: 319,
      paymentFee: 85,
      fees: 604,
      profit: 831,
      marginPct: 25,
      returnCost: 118,
      expectedProfit: 713,
      expectedMarginPct: 21.4,
    },
  );

  assert.equal(perOrder.profit, perOrder.net - perOrder.fees - perOrder.costs);
  assert.equal(
    perOrder.expectedProfit,
    perOrder.profit - perOrder.returnCost,
  );
  assert.equal(thresholds.breakevenAd, 1159);
  assert.equal(thresholds.breakevenPrice, 2954);
  assert.equal(thresholds.maxDiscountPct, 25.9);
  assert.equal(thresholds.targetPrice, 3898);
  assert.equal(thresholds.priceReachable, true);
  assert.equal(monthly.orders, 100);
  assert.equal(monthly.expectedProfit, 71300);
  assert.equal(monthly.netRevenue, 332500);
  assert.equal(monthly.adSpend, 50000);
  assert.deepEqual(outcome.result.flags, []);
});

test("every threshold actually reaches its goal within rounding", () => {
  const scenarios = [
    {},
    { price: 19.9, cogs: 6, adCostPerOrder: 4, targetMarginPct: 30 },
    { price: 120, cogs: 55, shippingCost: 9.5, returnRatePct: 22 },
    { price: 7.5, cogs: 2.2, platformFeePct: 12, affiliateFeePct: 6 },
    {
      currency: "USD",
      price: 64.99,
      cogs: 21.4,
      paymentFeeFixed: 0.3,
      adCostPerOrder: 14.2,
      ordersPerMonth: 480,
    },
  ];

  for (const scenario of scenarios) {
    const { result } = calculateMargin(scenario);
    const { input, thresholds } = result;

    const atBreakevenPrice = computeMargin({
      ...input,
      price: minorToMajor(result, thresholds.breakevenPrice),
    });
    assert.ok(
      atBreakevenPrice.perOrder.expectedProfit >= 0,
      `breakeven price ${JSON.stringify(scenario)}`,
    );
    assert.ok(
      atBreakevenPrice.perOrder.expectedProfit <= 2,
      `breakeven price is tight ${JSON.stringify(scenario)}`,
    );

    if (result.perOrder.expectedProfit >= 0) {
      const atBreakevenAd = computeMargin({
        ...input,
        adCostPerOrder: minorToMajor(result, thresholds.breakevenAd),
      });
      assert.ok(
        atBreakevenAd.perOrder.expectedProfit >= 0,
        `breakeven ad ${JSON.stringify(scenario)}`,
      );
      assert.ok(
        atBreakevenAd.perOrder.expectedProfit <= 2,
        `breakeven ad is tight ${JSON.stringify(scenario)}`,
      );
    }

    const atTarget = computeMargin({
      ...input,
      price: minorToMajor(result, thresholds.targetPrice),
    });
    assert.ok(
      Math.abs(atTarget.perOrder.expectedMarginPct - input.targetMarginPct) <= 0.2,
      `target margin ${JSON.stringify(scenario)}`,
    );

    if (thresholds.maxDiscountPct > 0) {
      const discountedPrice = input.price * (1 - thresholds.maxDiscountPct / 100);
      const atDiscount = computeMargin({ ...input, price: discountedPrice });
      assert.ok(
        atDiscount.perOrder.expectedProfit >= 0,
        `max discount ${JSON.stringify(scenario)}`,
      );
    }
  }
});

test("the calculation uses the exact minor unit of the currency", () => {
  const kwd = calculateMargin({ currency: "KWD" }).result;
  assert.equal(kwd.divisor, 1000);
  assert.equal(kwd.perOrder.gross, 39900);
  assert.equal(kwd.perOrder.expectedProfit, 7130);
  assert.equal(kwd.monthly.expectedProfit, 713000);

  const xof = calculateMargin({ currency: "XOF" }).result;
  assert.equal(xof.divisor, 1);
  assert.equal(xof.perOrder.gross, 40);

  const usd = calculateMargin({ currency: "usd" }).result;
  assert.equal(usd.currency, "USD");
  assert.equal(usd.divisor, 100);
});

test("commissions above revenue fail closed instead of dividing by zero", () => {
  const { result } = calculateMargin({
    platformFeePct: 60,
    affiliateFeePct: 50,
  });
  assert.equal(result.thresholds.priceReachable, false);
  assert.equal(result.thresholds.breakevenPrice, null);
  assert.equal(result.thresholds.breakevenAd, null);
  assert.equal(result.thresholds.maxDiscountPct, null);
  assert.equal(result.thresholds.targetPrice, null);
  assert.deepEqual(
    result.flags.map((entry) => entry.code),
    ["FEES_ABOVE_REVENUE"],
  );
  for (const value of Object.values(result.perOrder)) {
    assert.ok(Number.isFinite(value), "no NaN or Infinity in the breakdown");
  }
});

test("decision flags explain a losing offer and a high return rate", () => {
  const losing = calculateMargin({ adCostPerOrder: 40 }).result;
  assert.ok(losing.perOrder.expectedProfit < 0);
  assert.ok(losing.flags.some((entry) => entry.code === "NEGATIVE_MARGIN"));
  assert.ok(losing.flags.some((entry) => entry.code === "ADS_ABOVE_BREAKEVEN"));

  const thin = calculateMargin({ adCostPerOrder: 9 }).result;
  assert.ok(thin.perOrder.expectedProfit >= 0);
  assert.ok(thin.flags.some((entry) => entry.code === "THIN_MARGIN"));

  const returns = calculateMargin({ returnRatePct: 20 }).result;
  assert.ok(returns.flags.some((entry) => entry.code === "HIGH_RETURNS"));

  const ambitious = calculateMargin({ targetMarginPct: 70 }).result;
  assert.ok(ambitious.flags.some((entry) => entry.code === "BELOW_TARGET"));
});

test("validation returns stable codes and falls back to defaults only when omitted", () => {
  assert.deepEqual(normalizeMarginInput({ price: "abc" }), {
    ok: false,
    errors: [{ field: "price", code: "MARGIN_FIELD_INVALID" }],
  });
  assert.deepEqual(normalizeMarginInput({ price: "" }), {
    ok: false,
    errors: [{ field: "price", code: "MARGIN_FIELD_REQUIRED" }],
  });
  assert.deepEqual(normalizeMarginInput({ vatRatePct: 120 }), {
    ok: false,
    errors: [{ field: "vatRatePct", code: "MARGIN_FIELD_RANGE" }],
  });
  assert.deepEqual(normalizeMarginInput({ currency: "EU" }), {
    ok: false,
    errors: [{ field: "currency", code: "MARGIN_CURRENCY_INVALID" }],
  });

  const defaults = normalizeMarginInput({});
  assert.equal(defaults.ok, true);
  for (const field of MARGIN_FIELDS) {
    assert.equal(defaults.input[field.name], MARGIN_DEFAULTS[field.name]);
  }
});

test("input coercion accepts comma decimals, trims spaces and ignores unknown keys", () => {
  const normalized = normalizeMarginInput({
    price: " 12,50 ",
    cogs: "4,20",
    platformFeePct: 6,
    notAField: "ignored",
  });
  assert.equal(normalized.ok, true);
  assert.equal(normalized.input.price, 12.5);
  assert.equal(normalized.input.cogs, 4.2);
  assert.equal(normalized.input.platformFeePct, 6);
  assert.equal("notAField" in normalized.input, false);
});

test("presets only touch known fee and acquisition fields", () => {
  const known = new Set(MARGIN_FIELDS.map((field) => field.name));
  for (const [id, preset] of Object.entries(MARGIN_PRESETS)) {
    assert.ok(Object.keys(preset).length > 0, id);
    for (const [key, value] of Object.entries(preset)) {
      assert.ok(known.has(key), `${id}.${key}`);
      assert.ok(Number.isFinite(value) && value >= 0, `${id}.${key}`);
    }
    const outcome = calculateMargin({ ...preset });
    assert.equal(outcome.ok, true, id);
  }
});

test("calculation is deterministic", () => {
  const scenario = { price: 31.4, cogs: 11.2, returnRatePct: 11, ordersPerMonth: 42 };
  assert.deepEqual(calculateMargin(scenario), calculateMargin(scenario));
});
