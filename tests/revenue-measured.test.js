import test from "node:test";
import assert from "node:assert/strict";
import {
  REVENUE_STATE,
  measureRevenue,
  publicRevenueView,
} from "../lib/revenue/measured.js";

const invoice = (overrides = {}) => ({
  status: "paid",
  currency: "EUR",
  amount_paid: 9900,
  amount_due: 9900,
  ...overrides,
});

test("an unread ledger is unmeasured, never zero", () => {
  const result = measureRevenue({ available: false, source: "dahka_billing.invoice_ledger" });
  assert.equal(result.state, REVENUE_STATE.UNMEASURED);
  assert.deepEqual(result.currencies, []);
  assert.equal(result.netMinor, null);
  assert.equal(result.netLabel, null);
  assert.equal(result.paidInvoiceCount, 0);
  assert.equal(result.source, "dahka_billing.invoice_ledger");
});

test("a readable ledger without a payment is empty, and says how many rows it read", () => {
  const result = measureRevenue({
    invoices: [invoice({ status: "open", amount_paid: 0 })],
    refunds: [],
  });
  assert.equal(result.state, REVENUE_STATE.EMPTY);
  assert.equal(result.invoiceCount, 1);
  assert.equal(result.paidInvoiceCount, 0);
  assert.equal(result.netMinor, 0);
  assert.equal(result.currencies[0].paidMinor, 0);
});

test("a measured single-currency ledger reports paid minus refunded", () => {
  const result = measureRevenue({
    invoices: [invoice({ amount_paid: 9900 }), invoice({ amount_paid: 4900 })],
    refunds: [{ currency: "EUR", amount_refunded: 1900 }],
  });
  assert.equal(result.state, REVENUE_STATE.MEASURED);
  assert.equal(result.currencies.length, 1);
  assert.equal(result.currencies[0].paidMinor, 14800);
  assert.equal(result.currencies[0].refundedMinor, 1900);
  assert.equal(result.currencies[0].netMinor, 12900);
  assert.equal(result.netMinor, 12900);
  assert.equal(result.netCurrency, "eur");
  assert.equal(result.paidInvoiceCount, 2);
  assert.equal(result.refundCount, 1);
});

test("two currencies are never summed into one figure", () => {
  const result = measureRevenue({
    invoices: [invoice({ amount_paid: 9900 }), invoice({ currency: "USD", amount_paid: 4900 })],
    refunds: [],
  });
  assert.equal(result.state, REVENUE_STATE.MEASURED);
  assert.equal(result.currencies.length, 2);
  assert.equal(result.netMinor, null);
  assert.equal(result.netCurrency, null);
  assert.equal(result.netLabel, null);
  const byCode = Object.fromEntries(result.currencies.map((row) => [row.currency, row.netMinor]));
  assert.deepEqual(byCode, { eur: 9900, usd: 4900 });
});

test("a zero-decimal currency is formatted in its own minor unit", () => {
  const result = measureRevenue({
    invoices: [invoice({ currency: "XOF", amount_paid: 5000 })],
    refunds: [],
  });
  assert.equal(result.currencies[0].netMinor, 5000);
  assert.match(result.currencies[0].netLabel, /^5\s?000/);
  assert.doesNotMatch(result.currencies[0].netLabel, /[,.]00/);
});

test("negative and fractional amounts are ignored, numeric strings are coerced", () => {
  const result = measureRevenue({
    invoices: [
      invoice({ amount_paid: -500 }),
      invoice({ amount_paid: "9900" }),
      invoice({ amount_paid: 1200.5 }),
      invoice({ amount_paid: 4200 }),
    ],
    refunds: [],
  });
  assert.equal(result.currencies[0].paidMinor, 14100);
});

test("the public projection hides amounts by default and keeps the state", () => {
  const measured = measureRevenue({ invoices: [invoice({ amount_paid: 9900 })] });
  const hidden = publicRevenueView(measured);
  assert.equal(hidden.state, REVENUE_STATE.MEASURED);
  assert.equal(hidden.amountsPublished, false);
  assert.deepEqual(hidden.currencies, []);
  assert.equal(hidden.paidInvoiceCount, 1);

  const published = publicRevenueView(measured, { exposeAmounts: true });
  assert.equal(published.amountsPublished, true);
  assert.equal(published.currencies[0].netMinor, 9900);
});

test("the public projection never publishes an amount for an unread ledger", () => {
  const view = publicRevenueView(
    { ...measureRevenue({ available: false }), reason: "REVENUE_STORE_NOT_CONFIGURED" },
    { exposeAmounts: true },
  );
  assert.equal(view.state, REVENUE_STATE.UNMEASURED);
  assert.equal(view.amountsPublished, false);
  assert.deepEqual(view.currencies, []);
  assert.equal(view.reason, "REVENUE_STORE_NOT_CONFIGURED");
});
