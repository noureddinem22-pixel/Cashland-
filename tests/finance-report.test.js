import test from "node:test";
import assert from "node:assert/strict";
import { formatFinanceReport } from "../lib/finance/report.js";
import { summarizeFinance } from "../lib/finance/summary.js";

test("an empty ledger report says the revenue is not proven", () => {
  const report = formatFinanceReport(summarizeFinance({}));
  assert.match(report, /Aucune facture/);
  assert.match(report, /Revenu prouvé : non/);
  assert.match(report, /Factures : 0/);
});

test("the report prints one line per currency and keeps them separate", () => {
  const summary = summarizeFinance({
    invoices: [
      { currency: "eur", status: "paid", amount_paid: 14700, amount_due: 14700 },
      { currency: "usd", status: "paid", amount_paid: 5900, amount_due: 5900 },
    ],
    refunds: [{ currency: "eur", amount: 14700, amount_refunded: 2000 }],
    subscriptionCounts: [
      { status: "active", count: 2 },
      { status: "canceled", count: 1 },
    ],
  });
  const report = formatFinanceReport(summary);

  assert.match(report, /^Devise/m);
  assert.match(report, /EUR\s+1\s+147,00/);
  assert.match(report, /USD\s+1\s+59,00/);
  assert.match(report, /aucune somme croisée/);
  assert.match(report, /Revenu prouvé : oui/);
  assert.match(report, /2 actifs, 1 annulés, 3 au total/);
});

test("zero-decimal and three-decimal currencies keep their own scale", () => {
  const summary = summarizeFinance({
    invoices: [
      { currency: "xof", status: "paid", amount_paid: 5000, amount_due: 5000 },
      { currency: "kwd", status: "paid", amount_paid: 3500, amount_due: 3500 },
    ],
  });
  const report = formatFinanceReport(summary);
  // 5000 XOF is 5000 units (no minor unit), 3500 KWD is 3.500 dinars.
  assert.match(report, /XOF\s+1\s+5[\s\u202f\u00a0]?000/);
  assert.match(report, /KWD\s+1\s+3,500/);
});
