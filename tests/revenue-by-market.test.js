import test from "node:test";
import assert from "node:assert/strict";
import { MARKET_WAVES } from "../lib/billing/markets.js";
import { revenueByMarket } from "../lib/revenue/by-market.js";
import { REVENUE_STATE, measureRevenue } from "../lib/revenue/measured.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";

const waveRows = MARKET_WAVES.flatMap((wave) =>
  wave.currencies.map((currency) => ({ currency, status: "prepared" })),
);

test("every price-book market appears exactly once across the waves", () => {
  const seen = new Set();
  for (const wave of MARKET_WAVES) {
    for (const currency of wave.currencies) {
      assert.equal(seen.has(currency), false, `${currency} duplicated`);
      seen.add(currency);
    }
  }
  const result = revenueByMarket(measureRevenue({ available: false }));
  assert.equal(result.summary.markets, seen.size);
  assert.equal(result.waves.length, MARKET_WAVES.length);
});

test("an unmeasured ledger marks every wave as not measured, never as zero earned", () => {
  const result = revenueByMarket(measureRevenue({ available: false }), { rows: waveRows });
  assert.equal(result.unmeasured, true);
  assert.equal(result.state, REVENUE_STATE.UNMEASURED);
  assert.equal(result.summary.earning, 0);
  for (const wave of result.waves) {
    assert.equal(wave.earning, 0);
    assert.equal(wave.singleCurrencyNet, null);
  }
});

test("a chargeable market that has not charged yet is visible as such", () => {
  const rows = waveRows.map((row) =>
    row.currency === "eur" ? { ...row, status: "manual" } : row,
  );
  const measured = measureRevenue({
    invoices: [{ status: "open", currency: "EUR", amount_paid: 0, amount_due: 9900 }],
    refunds: [],
  });
  const result = revenueByMarket(measured, { rows });
  const eurozone = result.waves.find((wave) => wave.id === "eurozone");
  assert.equal(eurozone.chargeable, 1);
  assert.equal(eurozone.earning, 0);
  assert.equal(eurozone.currencies[0].earning, false);
  assert.equal(result.summary.chargeable, 1);
});

test("a wave with one earning currency reports its net in that currency", () => {
  const measured = measureRevenue({
    invoices: [{ status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 }],
    refunds: [{ currency: "EUR", amount_refunded: 900 }],
  });
  const result = revenueByMarket(measured, { rows: waveRows });
  const eurozone = result.waves.find((wave) => wave.id === "eurozone");
  assert.equal(eurozone.earning, 1);
  assert.equal(eurozone.singleCurrencyNet.currency, "eur");
  assert.equal(eurozone.singleCurrencyNet.netMinor, 9000);
  assert.equal(result.summary.wavesEarning, 1);
});

test("a wave earning in two currencies never produces a total", () => {
  const measured = measureRevenue({
    invoices: [
      { status: "paid", currency: "USD", amount_paid: 4900, amount_due: 4900 },
      { status: "paid", currency: "GBP", amount_paid: 3900, amount_due: 3900 },
    ],
    refunds: [],
  });
  const result = revenueByMarket(measured, { rows: waveRows });
  const hard = result.waves.find((wave) => wave.id === "hard-currency");
  assert.equal(hard.earning, 2);
  assert.equal(hard.singleCurrencyNet, null);
  assert.equal("totalMinor" in hard, false);
  const nets = hard.currencies.filter((row) => row.earning).map((row) => row.netMinor);
  assert.deepEqual(nets.sort((a, b) => a - b), [3900, 4900]);
});

test("a measured currency outside every wave is reported, never dropped", () => {
  const measured = measureRevenue({
    invoices: [{ status: "paid", currency: "XXX", amount_paid: 100, amount_due: 100 }],
    refunds: [],
  });
  const result = revenueByMarket(measured, { rows: waveRows });
  assert.equal(result.summary.unmapped, 1);
  assert.equal(result.unmapped[0].currency, "xxx");
  assert.equal(result.unmapped[0].netMinor, 100);
});

test("the flow exposes the market join next to the measured total", () => {
  const measured = measureRevenue({
    invoices: [{ status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 }],
    refunds: [],
  });
  const flow = buildFinancialFlow({ env: {}, measured });
  assert.equal(flow.revenueByMarket.summary.markets, flow.summary.totalCurrencies);
  assert.equal(flow.revenueByMarket.summary.earning, 1);
  assert.equal(flow.summary.provenRevenueCents, 9900);
});

test("a typical first sale lands in the wave that can actually charge it", () => {
  // Manual licences are sellable in every price-book currency; the measured euro
  // must therefore appear in the eurozone wave and nowhere else.
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: "f".repeat(40),
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    measured: measureRevenue({
      invoices: [{ status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 }],
      refunds: [],
    }),
  });
  const earning = flow.revenueByMarket.waves.filter((wave) => wave.earning > 0);
  assert.equal(earning.length, 1);
  assert.equal(earning[0].id, "eurozone");
  assert.equal(earning[0].chargeable, 1);
});
