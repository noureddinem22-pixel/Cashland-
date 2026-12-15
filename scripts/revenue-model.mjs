#!/usr/bin/env node
// Revenue scenario model. Reads the real price book and prints unit economics
// for explicit assumptions. This is a planning tool, not a report of actuals.
import { parseArgs } from "node:util";
import { PRICE_BOOK, getPrice, normalizeCurrency } from "../lib/billing/pricing.js";
import { formatMoney } from "../lib/billing/format.js";
import {
  annualDiscountPercent,
  breakEvenSubscribers,
  funnel,
  scenario,
  toMinorUnits,
  unitEconomics,
} from "../lib/revenue/model.js";

const { values } = parseArgs({
  options: {
    currency: { type: "string", default: PRICE_BOOK.defaultCurrency },
    monthly: { type: "string" },
    yearly: { type: "string" },
    "annual-share": { type: "string", default: "0.5" },
    cost: { type: "string", default: "0" },
    fixed: { type: "string", default: "0" },
    visitors: { type: "string", default: "0" },
    conversion: { type: "string", default: "0" },
    subscribers: { type: "string", default: "100,1000,10000" },
  },
});

const currency = normalizeCurrency(values.currency) || PRICE_BOOK.defaultCurrency;
// Price-book amounts are already in minor units; CLI overrides and costs are
// entered in major units (e.g. 9.99) and converted to match.
const monthlyAmount =
  values.monthly !== undefined
    ? toMinorUnits(values.monthly, currency)
    : (getPrice("pro", "monthly", currency) ?? 0);
const yearlyAmount =
  values.yearly !== undefined
    ? toMinorUnits(values.yearly, currency)
    : (getPrice("pro", "yearly", currency) ?? 0);
const annualShare = Number(values["annual-share"]);
const monthlyCost = toMinorUnits(values.cost, currency);
const fixedMonthlyCost = toMinorUnits(values.fixed, currency);
const visitors = Number(values.visitors);
const conversionRate = Number(values.conversion);
const subscriberCounts = String(values.subscribers)
  .split(",")
  .map((n) => Number(n.trim()))
  .filter((n) => Number.isFinite(n) && n >= 0);

const money = (amount) => formatMoney(Math.round(amount), currency, undefined);

console.log(
  `Revenue model — currency ${currency.toUpperCase()} (planning assumptions, not actuals)\n`,
);

console.log("Price points");
console.log(`  Monthly: ${money(monthlyAmount)}`);
console.log(`  Yearly:  ${money(yearlyAmount)}`);
console.log(`  Annual discount: ${annualDiscountPercent(monthlyAmount, yearlyAmount)}%`);
console.log(`  Annual share assumed: ${Math.round(annualShare * 100)}%`);

if (monthlyCost <= 0) {
  console.log(
    "  ! --cost not set: cost per user treated as 0, margin shown as 100%. Set --cost for real margin.",
  );
}

const econ = unitEconomics({ monthlyAmount, yearlyAmount, annualShare, monthlyCost });
console.log("\nUnit economics per subscriber (monthly)");
console.log(`  Revenue:      ${money(econ.revenue)}`);
console.log(`  Cost:         ${money(econ.cost)}`);
console.log(`  Contribution: ${money(econ.contribution)}`);
console.log(`  Margin:       ${econ.marginPct}%`);

const breakEven = breakEvenSubscribers({
  fixedMonthlyCost,
  contributionPerUser: econ.contribution,
});
console.log("\nBreak-even");
console.log(`  Fixed monthly cost: ${money(fixedMonthlyCost)}`);
console.log(
  `  Subscribers needed: ${breakEven === Infinity ? "n/a (contribution <= 0)" : breakEven}`,
);

console.log("\nScenarios");
for (const count of subscriberCounts) {
  const s = scenario({
    subscribers: count,
    monthlyAmount,
    yearlyAmount,
    annualShare,
    monthlyCost,
  });
  console.log(
    `  ${String(s.subscribers).padStart(7)} subs -> MRR ${money(s.mrr)}, ARR ${money(s.arr)}, monthly gross profit ${money(s.monthlyGrossProfit)}`,
  );
}

if (visitors > 0 && conversionRate > 0) {
  const f = funnel({ visitors, conversionRate, arpu: econ.revenue });
  console.log("\nFunnel");
  console.log(
    `  Visitors: ${f.visitors}, conversion ${Math.round(conversionRate * 100)}%`,
  );
  console.log(`  New customers: ${f.newCustomers}, new MRR: ${money(f.newMrr)}`);
}

console.log(
  "\nReminder: these are scenario outputs from your inputs, not measured revenue.",
);
