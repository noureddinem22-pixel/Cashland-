import test from "node:test";
import assert from "node:assert/strict";
import { projectStripeEvent } from "../lib/accounts/projection.js";

function fakeRepository(overrides = {}) {
  const calls = [];
  return {
    calls,
    async upsertCustomer(args) {
      calls.push(["upsertCustomer", args]);
      return { id: "cust_row_1", ...args };
    },
    async getCustomerByProviderId(args) {
      calls.push(["getCustomerByProviderId", args]);
      return overrides.lookupCustomer ?? null;
    },
    async recordRefund(args) {
      calls.push(["recordRefund", args]);
      return overrides.refund === undefined
        ? { refund: { id: "refund_row_1", ...args }, created: true }
        : overrides.refund;
    },
  };
}

const refundEvent = {
  id: "evt_charge_refunded",
  type: "charge.refunded",
  created: 1_780_000_000,
  data: {
    object: {
      id: "ch_123",
      customer: "cus_123",
      billing_details: { email: "buyer@example.com" },
      amount: 5000,
      amount_refunded: 2500,
      currency: "eur",
      refunds: { data: [{ id: "re_123" }] },
    },
  },
};

const refundMapping = {
  action: "charge_refunded",
  chargeId: "ch_123",
  customerId: "cus_123",
  amount: 5000,
  amountRefunded: 2500,
  currency: "eur",
  fullRefund: false,
};

test("charge.refunded records an idempotent refund row", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: refundEvent,
    mapped: refundMapping,
  });

  assert.equal(outcome.projected, true);
  assert.deepEqual(outcome.entities, ["customer", "refund"]);

  const record = repository.calls.find((call) => call[0] === "recordRefund");
  assert.ok(record, "recordRefund must be called");
  assert.deepEqual(record[1], {
    provider: "stripe",
    providerChargeId: "ch_123",
    providerRefundId: "re_123",
    customerId: "cust_row_1",
    amount: 5000,
    amountRefunded: 2500,
    currency: "eur",
    fullRefund: false,
    providerCreatedAt: new Date(1_780_000_000 * 1000).toISOString(),
  });
});

test("a refund with no customer still records without inventing one", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      ...refundEvent,
      data: { object: { ...refundEvent.data.object, customer: null } },
    },
    mapped: { ...refundMapping, customerId: null },
  });

  assert.equal(outcome.projected, true);
  assert.deepEqual(outcome.entities, ["refund"]);
  const record = repository.calls.find((call) => call[0] === "recordRefund");
  assert.equal(record[1].customerId, null);
});

test("a missing charge id is not projected", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: { ...refundEvent, data: { object: { ...refundEvent.data.object, id: null } } },
    mapped: { ...refundMapping, chargeId: null },
  });
  assert.equal(outcome.projected, false);
  assert.equal(outcome.reason, "INCOMPLETE_REFUND");
});

test("a store failure is reported without throwing", async () => {
  const repository = fakeRepository({ refund: { refund: null, created: false } });
  const outcome = await projectStripeEvent({
    repository,
    event: refundEvent,
    mapped: refundMapping,
  });
  assert.equal(outcome.projected, false);
  assert.equal(outcome.reason, "REFUND_NOT_STORED");
});
