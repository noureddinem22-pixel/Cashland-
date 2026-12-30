import test from "node:test";
import assert from "node:assert/strict";
import { summarizeFinance } from "../lib/finance/summary.js";

test("an empty ledger proves no revenue", () => {
  const summary = summarizeFinance({});
  assert.deepEqual(summary.currencies, []);
  assert.equal(summary.proven, false);
  assert.equal(summary.mixedCurrencies, false);
  assert.deepEqual(summary.counts, {
    invoices: 0,
    refunds: 0,
    activeSubscriptions: 0,
    canceledSubscriptions: 0,
    subscriptions: 0,
  });
});

test("money is aggregated per currency and never summed across them", () => {
  const summary = summarizeFinance({
    invoices: [
      { currency: "eur", status: "paid", amount_paid: 4900, amount_due: 4900 },
      { currency: "usd", status: "paid", amount_paid: 5900, amount_due: 5900 },
      { currency: "eur", status: "open", amount_paid: 0, amount_due: 4900 },
    ],
  });

  assert.equal(summary.currencies.length, 2);
  assert.equal(summary.mixedCurrencies, true);
  const eur = summary.currencies.find((row) => row.currency === "EUR");
  const usd = summary.currencies.find((row) => row.currency === "USD");
  assert.deepEqual(
    {
      paid: eur.paidCents,
      billed: eur.billedCents,
      due: eur.dueCents,
      count: eur.invoiceCount,
    },
    { paid: 4900, billed: 9800, due: 4900, count: 2 },
  );
  assert.equal(usd.paidCents, 5900);
  assert.equal(summary.proven, true);
});

test("refunds reduce the net per currency", () => {
  const summary = summarizeFinance({
    invoices: [{ currency: "eur", status: "paid", amount_paid: 5000, amount_due: 5000 }],
    refunds: [
      { currency: "eur", amount: 5000, amount_refunded: 2500 },
      { currency: "eur", amount: 5000, amount_refunded: 1000 },
    ],
  });
  const eur = summary.currencies[0];
  assert.equal(eur.refundedCents, 3500);
  assert.equal(eur.netCents, 1500);
  assert.equal(eur.refundCount, 2);
  assert.equal(summary.counts.refunds, 2);
});

test("subscriptions are counted by status", () => {
  const summary = summarizeFinance({
    subscriptions: [
      { status: "active" },
      { status: "active" },
      { status: "canceled" },
      { status: "past_due" },
    ],
  });
  assert.equal(summary.counts.activeSubscriptions, 2);
  assert.equal(summary.counts.canceledSubscriptions, 1);
  assert.equal(summary.counts.subscriptions, 4);
});

test("invalid amounts and unknown currencies are neutralised", () => {
  const summary = summarizeFinance({
    invoices: [
      { currency: null, status: "paid", amount_paid: -5, amount_due: "abc" },
      { currency: "zz", status: "paid", amount_paid: 100, amount_due: 100 },
    ],
  });
  assert.equal(summary.currencies.length, 1);
  assert.equal(summary.currencies[0].currency, "UNKNOWN");
  assert.equal(summary.currencies[0].paidCents, 100);
  assert.equal(summary.proven, true);
});

test("aggregate subscription counts avoid per-row allocation", () => {
  const summary = summarizeFinance({
    subscriptionCounts: [
      { status: "active", count: 1200 },
      { status: "past_due", count: 3 },
      { status: "canceled", count: 40 },
    ],
  });
  assert.equal(summary.counts.activeSubscriptions, 1200);
  assert.equal(summary.counts.canceledSubscriptions, 40);
  assert.equal(summary.counts.subscriptions, 1243);
});
