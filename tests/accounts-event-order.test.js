import test from "node:test";
import assert from "node:assert/strict";
import { projectStripeEvent } from "../lib/accounts/projection.js";

function fakeRepository({ upsert = null } = {}) {
  const calls = [];
  return {
    calls,
    async upsertCustomer(args) {
      calls.push(["upsertCustomer", args]);
      return { id: "cust_row_1", ...args };
    },
    async upsertSubscription(args) {
      calls.push(["upsertSubscription", args]);
      return upsert;
    },
    async updateSubscriptionStatus(args) {
      calls.push(["updateSubscriptionStatus", args]);
      return null;
    },
  };
}

const subscriptionEvent = {
  id: "evt_sub",
  type: "customer.subscription.updated",
  created: 1_780_000_000,
  data: {
    object: {
      id: "sub_123",
      customer: "cus_123",
      status: "active",
      customer_email: "buyer@example.com",
    },
  },
};

const mapping = {
  entitlement: {
    plan: "pro",
    status: "active",
    subscriptionId: "sub_123",
    customerId: "cus_123",
    currentPeriodEnd: Date.parse("2027-01-14T00:00:00.000Z"),
  },
};

test("a subscription event passes the provider timestamp to the store", async () => {
  const repository = fakeRepository({ upsert: { id: "sub_row_1" } });
  const outcome = await projectStripeEvent({
    repository,
    event: subscriptionEvent,
    mapped: mapping,
  });

  assert.equal(outcome.projected, true);
  const call = repository.calls.find(([name]) => name === "upsertSubscription");
  assert.equal(call[1].lastEventAt, new Date(1_780_000_000 * 1000).toISOString());
});

test("a stale subscription event is skipped instead of overwriting newer state", async () => {
  const repository = fakeRepository({ upsert: null });
  const outcome = await projectStripeEvent({
    repository,
    event: subscriptionEvent,
    mapped: mapping,
  });

  assert.equal(outcome.projected, false);
  assert.equal(outcome.reason, "STALE_EVENT");
  assert.deepEqual(outcome.entities, ["customer"]);
});
