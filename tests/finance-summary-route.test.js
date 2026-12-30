import test from "node:test";
import assert from "node:assert/strict";
import { createFinanceSummaryHandler } from "../app/api/finance/summary/route.js";

const TOKEN = "finance-admin-token-0123456789";

function fakeRepository() {
  return {
    async listInvoices() {
      return [{ currency: "eur", status: "paid", amount_paid: 4900, amount_due: 4900 }];
    },
    async listRefunds() {
      return [{ currency: "eur", amount: 4900, amount_refunded: 4900 }];
    },
    async countSubscriptionsByStatus() {
      return [
        { status: "active", count: 2 },
        { status: "canceled", count: 1 },
      ];
    },
  };
}

function request(token) {
  return new Request("http://localhost/api/finance/summary", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

test("requires the admin bearer token", async () => {
  const GET = createFinanceSummaryHandler({
    env: { LEADS_ADMIN_TOKEN: TOKEN },
    repository: fakeRepository(),
  });
  const response = await GET(request(""));
  assert.equal(response.status, 401);
});

test("returns a per-currency summary from the ledger", async () => {
  const GET = createFinanceSummaryHandler({
    env: { LEADS_ADMIN_TOKEN: TOKEN },
    repository: fakeRepository(),
  });
  const response = await GET(request(TOKEN));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.proven, true);
  assert.equal(body.currencies[0].currency, "EUR");
  assert.equal(body.currencies[0].netCents, 0);
  assert.equal(body.counts.activeSubscriptions, 2);
  assert.equal(body.counts.canceledSubscriptions, 1);
  assert.ok(body.generatedAt);
});

test("fails closed when the ledger is not configured", async () => {
  const GET = createFinanceSummaryHandler({
    env: { LEADS_ADMIN_TOKEN: TOKEN },
    repository: null,
  });
  const response = await GET(request(TOKEN));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, "FINANCE_NOT_CONFIGURED");
});
