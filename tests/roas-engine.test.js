import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ROAS_LINES,
  ROAS_DEFAULTS,
  buildRoasCsv,
  calculateRoas,
  normalizeRoasInput,
} from "../lib/roas/engine.js";

test("default campaigns produce the documented totals", () => {
  const outcome = calculateRoas({});
  assert.equal(outcome.ok, true);
  const totals = outcome.result.totals;
  assert.equal(totals.adSpend, 85000);
  assert.equal(totals.gross, 280000);
  assert.equal(totals.net, 233333);
  assert.equal(totals.orders, 90);
  assert.equal(totals.profit, -8617);
  assert.equal(totals.roasHt, 2.75);
  assert.equal(totals.roasGross, 3.29);
  assert.equal(totals.breakevenRoas, 3.05);
  assert.equal(totals.cpa, 944);
  assert.equal(totals.maxCpa, 849);
  const codes = outcome.result.flags.map((flag) => flag.code);
  assert.ok(codes.includes("BELOW_BREAKEVEN_ROAS"));
  assert.ok(codes.includes("NEGATIVE_PROFIT"));
});

test("a campaign above break-even is profitable and unflagged", () => {
  const outcome = calculateRoas({
    lines: [{ label: "Meta", adSpend: 250, revenue: 1000, cogs: 250, orders: 30 }],
  });
  assert.equal(outcome.ok, true);
  const line = outcome.result.lines[0];
  assert.equal(line.metrics.roasHt, 3.33);
  assert.equal(line.metrics.breakevenRoas, 2.94);
  assert.equal(line.metrics.profit, 3383);
  assert.equal(line.metrics.maxCpa, 946);
  assert.equal(line.metrics.cpa, 833);
  assert.deepEqual(line.flags, []);
});

test("VAT at 0% keeps gross and net equal", () => {
  const outcome = calculateRoas({
    vatRatePct: 0,
    lines: [{ adSpend: 100, revenue: 1000, cogs: 0, orders: 10 }],
  });
  assert.equal(outcome.result.lines[0].metrics.vat, 0);
  assert.equal(outcome.result.lines[0].metrics.net, 100000);
  assert.equal(outcome.result.lines[0].metrics.vat, 0);
});

test("zero ad spend yields null ROAS and an explicit flag", () => {
  const outcome = calculateRoas({
    lines: [{ adSpend: 0, revenue: 100, cogs: 0, orders: 1 }],
  });
  const metrics = outcome.result.totals;
  assert.equal(metrics.roasHt, null);
  assert.equal(metrics.roasGross, null);
  assert.equal(metrics.roi, null);
  assert.deepEqual(
    outcome.result.flags.map((flag) => flag.code),
    ["NO_AD_SPEND"],
  );
});

test("blended ROAS uses totals instead of averaging campaign ROAS", () => {
  const outcome = calculateRoas({
    vatRatePct: 0,
    platformFeePct: 0,
    affiliateFeePct: 0,
    paymentFeePct: 0,
    paymentFeeFixed: 0,
    shippingCostPerOrder: 0,
    lines: [
      { adSpend: 100, revenue: 400, cogs: 0, orders: 10 },
      { adSpend: 300, revenue: 300, cogs: 0, orders: 10 },
    ],
  });
  assert.equal(outcome.result.totals.roasHt, 1.75);
  assert.equal(outcome.result.totals.profit, 30000);
});

test("fees and shipping reduce the break-even threshold", () => {
  const base = {
    vatRatePct: 20,
    lines: [{ adSpend: 500, revenue: 2000, cogs: 500, orders: 40 }],
  };
  const withoutFees = calculateRoas({
    ...base,
    platformFeePct: 0,
    affiliateFeePct: 0,
    paymentFeePct: 0,
    paymentFeeFixed: 0,
    shippingCostPerOrder: 0,
  });
  const withFees = calculateRoas({ ...base });
  assert.ok(withFees.result.totals.breakevenRoas > withoutFees.result.totals.breakevenRoas);
  assert.ok(withFees.result.totals.profit < withoutFees.result.totals.profit);
});

test("invalid inputs return stable field codes", () => {
  const currency = normalizeRoasInput({ currency: "EURO" });
  assert.equal(currency.ok, false);
  assert.deepEqual(currency.errors[0], {
    field: "currency",
    code: "ROAS_CURRENCY_INVALID",
  });

  const missing = normalizeRoasInput({
    lines: [{ adSpend: 10, cogs: 0, orders: 1 }],
  });
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.errors, [
    { field: "lines[0].revenue", code: "ROAS_FIELD_REQUIRED" },
  ]);

  const negative = normalizeRoasInput({
    lines: [{ adSpend: -1, revenue: 10, cogs: 0, orders: 1 }],
  });
  assert.equal(negative.ok, false);
  assert.deepEqual(negative.errors, [
    { field: "lines[0].adSpend", code: "ROAS_FIELD_RANGE" },
  ]);

  const notANumber = normalizeRoasInput({
    lines: [{ adSpend: "abc", revenue: 10, cogs: 0, orders: 1 }],
  });
  assert.equal(notANumber.errors[0].code, "ROAS_FIELD_INVALID");
});

test("line collections are validated", () => {
  assert.equal(
    normalizeRoasInput({ lines: "nope" }).errors[0].code,
    "ROAS_LINES_INVALID",
  );
  assert.equal(
    normalizeRoasInput({ lines: [] }).errors[0].code,
    "ROAS_LINES_REQUIRED",
  );
  const tooMany = Array.from({ length: MAX_ROAS_LINES + 1 }, () => ({
    adSpend: 1,
    revenue: 1,
    cogs: 0,
    orders: 1,
  }));
  assert.equal(
    normalizeRoasInput({ lines: tooMany }).errors[0].code,
    "ROAS_LINES_TOO_MANY",
  );
});

test("campaign labels are trimmed and capped", () => {
  const outcome = calculateRoas({
    lines: [
      { label: "   TikTok   ", adSpend: 10, revenue: 10, cogs: 0, orders: 1 },
      { label: "x".repeat(80), adSpend: 10, revenue: 10, cogs: 0, orders: 1 },
    ],
  });
  assert.equal(outcome.result.lines[0].label, "TikTok");
  assert.equal(outcome.result.lines[1].label.length, 60);
});

test("zero-decimal currencies keep whole units in CSV", () => {
  const outcome = calculateRoas({
    currency: "XOF",
    lines: [{ adSpend: 500, revenue: 1000, cogs: 200, orders: 10 }],
  });
  assert.equal(outcome.result.divisor, 1);
  const csv = buildRoasCsv(outcome.result);
  assert.ok(csv.includes('"500"'));
  assert.ok(!csv.includes('"500.00"'));
});

test("three-decimal currencies keep three decimals in CSV", () => {
  const outcome = calculateRoas({
    currency: "KWD",
    lines: [{ adSpend: 1.5, revenue: 3, cogs: 0, orders: 1 }],
  });
  assert.equal(outcome.result.divisor, 1000);
  assert.ok(buildRoasCsv(outcome.result).includes('"1.500"'));
});

test("CSV is BOM-prefixed, quoted and formula-safe", () => {
  const outcome = calculateRoas({
    lines: [
      { label: "=SUM(A1)", adSpend: 100, revenue: 1000, cogs: 0, orders: 10 },
      { label: "Meta", adSpend: 100, revenue: 500, cogs: 0, orders: 5 },
    ],
  });
  const csv = buildRoasCsv(outcome.result);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"\'=SUM(A1)"'));
  assert.ok(csv.includes('"TOTAL"'));
  assert.ok(csv.includes('"Devise";"EUR"'));
  assert.ok(csv.includes('"ROAS d\'equilibre"'));
  const rows = csv.trim().split("\r\n");
  for (const line of rows.slice(0, 4)) {
    assert.equal((line.match(/;/g) || []).length, 15);
  }
  for (const line of rows.slice(4)) {
    assert.equal((line.match(/;/g) || []).length, 1);
  }
  assert.equal(ROAS_DEFAULTS.currency, "EUR");
});

test("the engine is deterministic", () => {
  const input = {
    currency: "USD",
    lines: [
      { label: "A", adSpend: 120, revenue: 400, cogs: 80, orders: 12 },
      { label: "B", adSpend: 80, revenue: 150, cogs: 40, orders: 6 },
    ],
  };
  assert.deepEqual(calculateRoas(input), calculateRoas(input));
});
