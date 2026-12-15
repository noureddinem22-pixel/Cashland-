import test from "node:test";
import assert from "node:assert/strict";
import {
  annualDiscountPercent,
  breakEvenSubscribers,
  effectiveMonthlyRevenue,
  funnel,
  scenario,
  toMinorUnits,
  unitEconomics,
} from "../lib/revenue/model.js";

test("toMinorUnits converts major units using the currency divisor", () => {
  assert.equal(toMinorUnits(9.99, "eur"), 999);
  assert.equal(toMinorUnits(1.5, "eur"), 150);
  assert.equal(toMinorUnits(29.999, "tnd"), 29999);
  assert.equal(toMinorUnits(1499, "xof"), 1499);
  assert.equal(toMinorUnits("not-a-number", "eur"), 0);
  assert.equal(toMinorUnits(-3, "eur"), -300);
});

test("annualDiscountPercent matches the Pro price book", () => {
  assert.equal(annualDiscountPercent(999, 9900), 17);
  assert.equal(annualDiscountPercent(999, 11988), 0);
  assert.equal(annualDiscountPercent(0, 0), 0);
});

test("effectiveMonthlyRevenue blends monthly and yearly plans", () => {
  assert.equal(
    effectiveMonthlyRevenue({ monthlyAmount: 999, yearlyAmount: 9900, annualShare: 0 }),
    999,
  );
  assert.equal(
    effectiveMonthlyRevenue({ monthlyAmount: 999, yearlyAmount: 9900, annualShare: 1 }),
    825,
  );
  assert.equal(
    effectiveMonthlyRevenue({ monthlyAmount: 999, yearlyAmount: 9900, annualShare: 0.5 }),
    912,
  );
});

test("unitEconomics computes contribution and margin", () => {
  const e = unitEconomics({
    monthlyAmount: 999,
    yearlyAmount: 9900,
    annualShare: 0.5,
    monthlyCost: 150,
  });
  assert.equal(e.revenue, 912);
  assert.equal(e.cost, 150);
  assert.equal(e.contribution, 762);
  assert.equal(e.marginPct, 84);
});

test("breakEvenSubscribers rounds up and handles non-positive contribution", () => {
  assert.equal(
    breakEvenSubscribers({ fixedMonthlyCost: 5000, contributionPerUser: 762 }),
    7,
  );
  assert.equal(
    breakEvenSubscribers({ fixedMonthlyCost: 0, contributionPerUser: 762 }),
    0,
  );
  assert.equal(
    breakEvenSubscribers({ fixedMonthlyCost: 5000, contributionPerUser: 0 }),
    Infinity,
  );
});

test("scenario scales MRR, ARR and profit", () => {
  const s = scenario({
    subscribers: 100,
    monthlyAmount: 999,
    yearlyAmount: 9900,
    annualShare: 0.5,
    monthlyCost: 150,
  });
  assert.equal(s.subscribers, 100);
  assert.equal(s.mrr, 91200);
  assert.equal(s.arr, 1094400);
  assert.equal(s.monthlyGrossProfit, 76200);
});

test("funnel clamps rate and counts new customers", () => {
  const f = funnel({ visitors: 10000, conversionRate: 0.02, arpu: 912 });
  assert.equal(f.newCustomers, 200);
  assert.equal(f.newMrr, 182400);
  assert.equal(funnel({ visitors: 100, conversionRate: 2, arpu: 10 }).newCustomers, 100);
});
