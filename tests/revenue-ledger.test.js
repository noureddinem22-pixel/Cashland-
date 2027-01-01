import test from "node:test";
import assert from "node:assert/strict";
import {
  LEDGER_SOURCE,
  REVENUE_STORE_NOT_CONFIGURED,
  REVENUE_STORE_UNAVAILABLE,
  readMeasuredRevenue,
} from "../lib/revenue/ledger.js";
import { REVENUE_STATE } from "../lib/revenue/measured.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";

function fakeRepository({ invoices = [], refunds = [], error = null } = {}) {
  return {
    async listInvoices() {
      if (error) throw error;
      return invoices;
    },
    async listRefunds() {
      if (error) throw error;
      return refunds;
    },
  };
}

test("without a configured store the revenue is unmeasured, not zero", async () => {
  const result = await readMeasuredRevenue({ env: {} });
  assert.equal(result.state, REVENUE_STATE.UNMEASURED);
  assert.equal(result.reason, REVENUE_STORE_NOT_CONFIGURED);
  assert.equal(result.netMinor, null);
  assert.equal(result.source, LEDGER_SOURCE);
});

test("an injected repository is read even when the flags are off", async () => {
  const result = await readMeasuredRevenue({
    env: {},
    repository: fakeRepository({
      invoices: [{ status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 }],
    }),
  });
  assert.equal(result.state, REVENUE_STATE.MEASURED);
  assert.equal(result.netMinor, 9900);
});

test("a failing store degrades to unmeasured with a stable reason", async () => {
  const result = await readMeasuredRevenue({
    env: {},
    repository: fakeRepository({ error: new Error("connection refused") }),
  });
  assert.equal(result.state, REVENUE_STATE.UNMEASURED);
  assert.equal(result.reason, REVENUE_STORE_UNAVAILABLE);
  assert.equal(result.netMinor, null);
});

test("the flow carries the measurement state and never a target", async () => {
  const measured = await readMeasuredRevenue({
    env: {},
    repository: fakeRepository({
      invoices: [{ status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 }],
    }),
  });
  const flow = buildFinancialFlow({
    env: {},
    measured,
    now: () => "2026-01-01T00:00:00.000Z",
  });
  assert.equal(flow.summary.provenRevenue.state, REVENUE_STATE.MEASURED);
  assert.equal(flow.summary.provenRevenueCents, 9900);
  assert.equal(flow.summary.provenRevenue.paidInvoiceCount, 1);
  assert.equal(flow.summary.provenRevenue.source, LEDGER_SOURCE);
});

test("a multi-currency ledger leaves provenRevenueCents null instead of a sum", async () => {
  const measured = await readMeasuredRevenue({
    env: {},
    repository: fakeRepository({
      invoices: [
        { status: "paid", currency: "EUR", amount_paid: 9900, amount_due: 9900 },
        { status: "paid", currency: "USD", amount_paid: 4900, amount_due: 4900 },
      ],
    }),
  });
  const flow = buildFinancialFlow({ env: {}, measured });
  assert.equal(flow.summary.provenRevenue.state, REVENUE_STATE.MEASURED);
  assert.equal(flow.summary.provenRevenueCents, null);
  assert.equal(flow.summary.provenRevenue.currencies.length, 2);
});
