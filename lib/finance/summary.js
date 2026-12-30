// Pure finance aggregation over the billing ledger. Money is kept in the exact
// minor unit of each provider currency and never summed across currencies: a
// cross-currency total would require an FX rate, and inventing one is forbidden.
function minor(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

function currencyCode(value) {
  const code = String(value || "")
    .trim()
    .toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : "UNKNOWN";
}

function bucket(map, currency) {
  if (!map.has(currency)) {
    map.set(currency, {
      currency,
      invoiceCount: 0,
      billedCents: 0,
      paidCents: 0,
      dueCents: 0,
      refundCount: 0,
      refundedCents: 0,
      netCents: 0,
    });
  }
  return map.get(currency);
}

export function summarizeFinance({
  invoices = [],
  refunds = [],
  subscriptions = [],
  subscriptionCounts = null,
} = {}) {
  const byCurrency = new Map();
  for (const invoice of invoices) {
    const row = bucket(byCurrency, currencyCode(invoice.currency));
    row.invoiceCount += 1;
    row.billedCents += minor(invoice.amount_due);
    row.paidCents += minor(invoice.amount_paid);
    if (invoice.status !== "paid") row.dueCents += minor(invoice.amount_due);
  }
  for (const refund of refunds) {
    const row = bucket(byCurrency, currencyCode(refund.currency));
    row.refundCount += 1;
    row.refundedCents += minor(refund.amount_refunded);
  }

  const currencies = [...byCurrency.values()]
    .map((row) => ({ ...row, netCents: row.paidCents - row.refundedCents }))
    .sort((a, b) => b.paidCents - a.paidCents || a.currency.localeCompare(b.currency));

  // Aggregate rows are preferred: expanding a status count into one object per
  // subscription would allocate memory proportional to the customer base.
  const statusRows =
    subscriptionCounts ?? subscriptions.map((sub) => ({ status: sub.status, count: 1 }));

  let activeSubscriptions = 0;
  let canceledSubscriptions = 0;
  let subscriptionTotal = 0;
  for (const row of statusRows) {
    const count = Number(row.count) || 0;
    if (count <= 0) continue;
    subscriptionTotal += count;
    if (row.status === "active") activeSubscriptions += count;
    else if (row.status === "canceled" || row.status === "inactive") {
      canceledSubscriptions += count;
    }
  }

  return {
    currencies,
    counts: {
      invoices: invoices.length,
      refunds: refunds.length,
      activeSubscriptions,
      canceledSubscriptions,
      subscriptions: subscriptionTotal,
    },
    // True only when a real, non-zero paid amount exists in some currency.
    proven: currencies.some((row) => row.paidCents > 0),
    mixedCurrencies: currencies.length > 1,
  };
}
