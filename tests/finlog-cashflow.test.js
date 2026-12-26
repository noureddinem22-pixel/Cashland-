import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  CASHFLOW_SCENARIOS,
  PILOT_PRICE_EUR,
  PROOFFLOW_PRICE_EUR,
  simulateCashflow,
} from "../lib/fin-log/cashflow.js";
import { getCashflowCopy } from "../lib/fin-log/copy.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

const base = {
  pilotsPerMonth: 0,
  conversionPercent: 0,
  tierShares: { essentiel: 100, croissance: 0, pro: 0 },
  proofflowPerMonth: 0,
  monthlyCostsEur: 0,
  startingCashEur: 0,
};

test("cashflow prices are the real offer prices, scenarios labelled", () => {
  assert.equal(PILOT_PRICE_EUR, 149);
  assert.equal(PROOFFLOW_PRICE_EUR, 49);
  assert.deepEqual(Object.keys(CASHFLOW_SCENARIOS), ["prudent", "central", "ambitieux"]);
  const results = Object.values(CASHFLOW_SCENARIOS).map((scenario) =>
    simulateCashflow(scenario),
  );
  assert.equal(results[0].months.length, 12);
  assert.ok(results[0].summary.finalCashCents < results[1].summary.finalCashCents);
  assert.ok(results[1].summary.finalCashCents < results[2].summary.finalCashCents);
  for (const locale of ["fr", "en", "ar"]) {
    const copy = getCashflowCopy(locale);
    assert.match(copy.disclaimer, /0[.,]00/);
    assert.match(copy.scenarios.prudent, /hypoth|assumption|فرضية/i);
    assert.equal(copy.assumptions.length, 5);
  }
});

test("zero sales: cash only falls by costs, runway shrinks to zero", () => {
  const result = simulateCashflow({
    ...base,
    monthlyCostsEur: 100,
    startingCashEur: 600,
  });
  assert.equal(result.totals.totalRevenueCents, 0);
  assert.equal(result.months[0].cashCents, 50000);
  assert.equal(result.months[0].runwayMonths, 5);
  assert.equal(result.summary.cashExhaustedMonth, 6);
  assert.equal(result.summary.finalCashCents, -60000);
  assert.equal(result.summary.finalRunwayMonths, 0);
  assert.equal(result.summary.breakEvenMonth, null);
});

test("costs above revenue: negative net flow every month, honest alerts", () => {
  const result = simulateCashflow({
    ...base,
    pilotsPerMonth: 1,
    monthlyCostsEur: 500,
    startingCashEur: 10000,
  });
  assert.ok(result.months.every((row) => row.netFlowCents < 0));
  assert.ok(result.months[0].warnings.includes("NEGATIVE_MARGIN"));
  assert.equal(result.summary.breakEvenMonth, null);
});

test("conversion 0% never creates subscribers; 100% starts next month", () => {
  const none = simulateCashflow({
    ...base,
    pilotsPerMonth: 5,
    conversionPercent: 0,
  });
  assert.equal(none.summary.finalSubscribers, 0);
  assert.equal(none.totals.subscriptionRevenueCents, 0);
  assert.equal(none.totals.pilotRevenueCents, 5 * 14900 * 12);

  const all = simulateCashflow({
    ...base,
    pilotsPerMonth: 2,
    conversionPercent: 100,
    tierShares: { essentiel: 0, croissance: 0, pro: 100 },
  });
  assert.equal(all.months[0].subscribers, 0);
  assert.equal(all.months[1].subscribers, 2);
  assert.equal(all.months[1].subscriptionRevenueCents, 2 * 2900);
  assert.equal(all.summary.finalSubscribers, 22);
  assert.equal(all.summary.finalMrrCents, 22 * 2900);
});

test("tier mix 9/19/29 and ProofFlow 49 feed the FIN-LOG ledger", () => {
  const result = simulateCashflow({
    ...base,
    pilotsPerMonth: 10,
    conversionPercent: 100,
    tierShares: { essentiel: 50, croissance: 30, pro: 20 },
    proofflowPerMonth: 2,
    monthlyCostsEur: 100,
    startingCashEur: 0,
  });
  // Month 2: 5×9 + 3×19 + 2×29 = 160 € of MRR.
  assert.equal(result.months[1].mrrCents, 16000);
  assert.equal(result.months[1].marginCents, 6000);
  assert.equal(result.months[0].proofflowRevenueCents, 9800);
  assert.equal(result.months[0].pilotRevenueCents, 149000);
  // Recurring profitable from month 2: runway has no limit.
  assert.equal(result.months[1].runwayMonths, null);
});

test("invalid inputs are rejected, shares must total 100%", () => {
  assert.throws(
    () =>
      simulateCashflow({
        ...base,
        tierShares: { essentiel: 50, croissance: 30, pro: 10 },
      }),
    /100 %/,
  );
  assert.throws(
    () => simulateCashflow({ ...base, conversionPercent: 101 }),
    /conversionPercent/,
  );
  assert.throws(
    () => simulateCashflow({ ...base, pilotsPerMonth: -1 }),
    /pilotsPerMonth/,
  );
  assert.throws(() => simulateCashflow({ ...base, monthlyCostsEur: "x" }));
});

test("funnel simulation event is aggregated and page stays browser-only", async () => {
  assert.equal(isFunnelEvent("finlog_simulation"), true);
  const summary = summarizeFunnel([
    { event: "finlog_view", total: 10 },
    { event: "finlog_simulation", total: 4 },
  ]);
  assert.equal(summary.rates.finlog_simulation_per_view, 40);

  const client = await readFile(
    new URL("../app/dahka-fin-log/cashflow-client.js", import.meta.url),
    "utf8",
  );
  assert.match(client, /finlog_simulation/);
  assert.match(client, /\/tarifs-commerce-guardian/);
  assert.match(client, /\/services#devis/);
  assert.doesNotMatch(client, /fetch\(|XMLHttpRequest|localStorage/);
  const page = await readFile(
    new URL("../app/dahka-fin-log/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /CashflowClient/);
});
