import assert from "node:assert/strict";
import test from "node:test";
import { projectPolarEvent, projectStripeEvent } from "../lib/accounts/projection.js";

function fakeRepository(overrides = {}) {
  const calls = [];
  return {
    calls,
    async upsertCustomer(args) {
      calls.push(["upsertCustomer", args]);
      return overrides.customer === undefined
        ? { id: "cust_row_1", ...args }
        : overrides.customer;
    },
    async getCustomerByProviderId(args) {
      calls.push(["getCustomerByProviderId", args]);
      return overrides.lookupCustomer ?? null;
    },
    async upsertSubscription(args) {
      calls.push(["upsertSubscription", args]);
      return { id: "sub_row_1", ...args };
    },
    async updateSubscriptionStatus(args) {
      calls.push(["updateSubscriptionStatus", args]);
      return overrides.updated ?? null;
    },
    async upsertLicenseKey(args) {
      calls.push(["upsertLicenseKey", args]);
      return { id: "key_row_1", ...args };
    },
    async recordInvoice(args) {
      calls.push(["recordInvoice", args]);
      return overrides.invoice === undefined
        ? { invoice: { id: "inv_row_1", ...args }, created: true }
        : overrides.invoice;
    },
  };
}

const subscriptionEvent = {
  type: "customer.subscription.created",
  data: {
    object: {
      id: "sub_123",
      customer: "cus_123",
      status: "active",
      items: { data: [{ price: { id: "price_monthly" } }] },
      customer_email: "buyer@example.com",
    },
  },
};

const subscriptionMapping = {
  entitlement: {
    plan: "pro",
    status: "active",
    subscriptionId: "sub_123",
    customerId: "cus_123",
    currentPeriodEnd: Date.parse("2027-01-14T00:00:00.000Z"),
  },
};

test("stripe subscription events upsert the customer and the subscription", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: subscriptionEvent,
    mapped: subscriptionMapping,
  });

  assert.equal(outcome.projected, true);
  assert.deepEqual(outcome.entities, ["customer", "subscription"]);
  assert.deepEqual(repository.calls[0], [
    "upsertCustomer",
    {
      email: "buyer@example.com",
      provider: "stripe",
      providerCustomerId: "cus_123",
    },
  ]);
  const [, subscription] = repository.calls[1];
  assert.equal(subscription.customerId, "cust_row_1");
  assert.equal(subscription.providerSubscriptionId, "sub_123");
  assert.equal(subscription.status, "active");
  assert.equal(subscription.priceId, "price_monthly");
  assert.equal(subscription.currentPeriodEnd, "2027-01-14T00:00:00.000Z");
});

test("a subscription without an email resolves the stored customer", async () => {
  const repository = fakeRepository({ lookupCustomer: { id: "cust_row_9" } });
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "customer.subscription.updated",
      data: { object: { id: "sub_123", customer: "cus_123", status: "past_due" } },
    },
    mapped: subscriptionMapping,
  });

  assert.equal(outcome.projected, true);
  assert.deepEqual(repository.calls[0], [
    "getCustomerByProviderId",
    { provider: "stripe", providerCustomerId: "cus_123" },
  ]);
  assert.equal(repository.calls[1][1].customerId, "cust_row_9");
});

test("an unknown customer is skipped instead of inventing a row", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_123", customer: "cus_123", status: "canceled" } },
    },
    mapped: subscriptionMapping,
  });

  assert.equal(outcome.projected, false);
  assert.equal(outcome.reason, "CUSTOMER_UNRESOLVED");
  assert.equal(repository.calls.length, 1);
});

test("a paid invoice creates the subscription row when it does not exist yet", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "invoice.paid",
      data: {
        object: {
          customer: "cus_123",
          subscription: "sub_123",
          customer_email: "buyer@example.com",
          period_end: 1_800_000_000,
        },
      },
    },
    mapped: {
      action: "payment_succeeded",
      subscriptionId: "sub_123",
      customerId: "cus_123",
      email: "buyer@example.com",
      periodEnd: 1_800_000_000,
    },
  });

  assert.equal(outcome.projected, true);
  assert.equal(repository.calls[1][0], "updateSubscriptionStatus");
  assert.equal(repository.calls[1][1].status, "active");
  assert.equal(repository.calls[2][0], "upsertSubscription");
  assert.equal(repository.calls[2][1].status, "active");
  assert.equal(
    repository.calls[2][1].currentPeriodEnd,
    new Date(1_800_000_000 * 1000).toISOString(),
  );
});

test("a paid invoice is archived in the local ledger", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "invoice.paid",
      data: {
        object: {
          customer: "cus_123",
          subscription: "sub_123",
          customer_email: "buyer@example.com",
          created: 1_800_000_000,
          status: "paid",
        },
      },
    },
    mapped: {
      action: "invoice_paid",
      invoiceId: "in_123",
      subscriptionId: "sub_123",
      customerId: "cus_123",
      email: "buyer@example.com",
      amountPaid: 1200,
      amountDue: 1200,
      currency: "eur",
      periodEnd: 1_800_000_000,
      status: "paid",
    },
  });

  assert.deepEqual(outcome.entities, ["customer", "subscription", "invoice"]);
  const call = repository.calls.find(([name]) => name === "recordInvoice");
  assert.equal(call[1].providerInvoiceId, "in_123");
  assert.equal(call[1].customerId, "cust_row_1");
  assert.equal(call[1].amountPaid, 1200);
  assert.equal(call[1].currency, "eur");
  assert.equal(call[1].status, "paid");
});

test("a one-off invoice is archived without a subscription row", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "invoice.paid",
      data: {
        object: {
          customer: "cus_1",
          customer_email: "buyer@example.com",
          created: 1_800_000_000,
          status: "paid",
        },
      },
    },
    mapped: {
      action: "invoice_paid",
      invoiceId: "in_9",
      customerId: "cus_1",
      email: "buyer@example.com",
      amountPaid: 49000,
      amountDue: 49000,
      currency: "eur",
      status: "paid",
    },
  });

  assert.deepEqual(outcome.entities, ["customer", "invoice"]);
  assert.equal(
    repository.calls.some(([name]) => name === "updateSubscriptionStatus"),
    false,
  );
  const call = repository.calls.find(([name]) => name === "recordInvoice");
  assert.equal(call[1].amountPaid, 49000);
});

test("a failed invoice marks the subscription past due without erasing the period", async () => {
  const repository = fakeRepository({ updated: { id: "sub_row_1" } });
  await projectStripeEvent({
    repository,
    event: {
      type: "invoice.payment_failed",
      data: { object: { customer: "cus_123", subscription: "sub_123" } },
    },
    mapped: {
      action: "payment_failed",
      subscriptionId: "sub_123",
      customerId: "cus_123",
      email: "buyer@example.com",
      periodEnd: null,
    },
  });

  const [, args] = repository.calls[1];
  assert.equal(args.status, "past_due");
  assert.equal(args.currentPeriodEnd, null);
  assert.equal(repository.calls.length, 2);
});

test("checkout completion stores the customer only", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: {
      type: "checkout.session.completed",
      data: {
        object: {
          customer: "cus_123",
          customer_details: { email: "buyer@example.com" },
        },
      },
    },
    mapped: { customerId: "cus_123", subscriptionId: "sub_123" },
  });

  assert.equal(outcome.projected, true);
  assert.deepEqual(outcome.entities, ["customer"]);
  assert.equal(repository.calls.length, 1);
});

test("unmapped stripe events are reported, not guessed", async () => {
  const repository = fakeRepository();
  const outcome = await projectStripeEvent({
    repository,
    event: { type: "customer.created", data: { object: {} } },
    mapped: {},
  });

  assert.deepEqual(outcome, {
    projected: false,
    entities: [],
    reason: "EVENT_NOT_PROJECTED",
  });
});

test("polar subscriptions are projected from the nested customer object", async () => {
  const repository = fakeRepository();
  const outcome = await projectPolarEvent({
    repository,
    event: {
      type: "subscription.updated",
      data: {
        id: "polar_sub_1",
        status: "active",
        customer_id: "polar_cus_1",
        customer: { email: "buyer@example.com" },
        product_id: "prod_1",
        current_period_end: "2027-02-01T00:00:00Z",
      },
    },
  });

  assert.equal(outcome.projected, true);
  const [, subscription] = repository.calls[1];
  assert.equal(subscription.provider, "polar");
  assert.equal(subscription.status, "active");
  assert.equal(subscription.priceId, "prod_1");
  assert.equal(subscription.currentPeriodEnd, "2027-02-01T00:00:00.000Z");
});

test("a paid polar order reactivates the subscription", async () => {
  const repository = fakeRepository({ lookupCustomer: { id: "cust_row_1" } });
  const outcome = await projectPolarEvent({
    repository,
    event: {
      type: "order.paid",
      data: {
        customer_id: "polar_cus_1",
        subscription_id: "polar_sub_1",
        product_id: "prod_1",
      },
    },
  });

  assert.equal(outcome.projected, true);
  assert.equal(repository.calls[1][0], "updateSubscriptionStatus");
  assert.equal(repository.calls[1][1].status, "active");
  assert.equal(repository.calls[2][0], "upsertSubscription");
});

test("polar license grants store only a key prefix", async () => {
  const repository = fakeRepository();
  const fullKey = "DAHKA-PRO-1234-5678-ABCD";
  const outcome = await projectPolarEvent({
    repository,
    event: {
      type: "benefit_grant.created",
      data: {
        id: "grant_1",
        customer_id: "polar_cus_1",
        customer: { email: "buyer@example.com" },
        properties: { key: fullKey },
      },
    },
  });

  assert.equal(outcome.projected, true);
  const [, key] = repository.calls[1];
  assert.equal(key.status, "granted");
  assert.equal(key.keyPrefix, fullKey.slice(0, 12));
  assert.ok(!JSON.stringify(repository.calls).includes(fullKey));
});

test("a revoked polar grant is recorded with its revocation date", async () => {
  const repository = fakeRepository({ lookupCustomer: { id: "cust_row_1" } });
  await projectPolarEvent({
    repository,
    event: {
      type: "benefit_grant.revoked",
      data: {
        id: "grant_1",
        customer_id: "polar_cus_1",
        revoked_at: "2026-12-14T10:00:00Z",
      },
    },
  });

  const [, key] = repository.calls[1];
  assert.equal(key.status, "revoked");
  assert.equal(key.revokedAt, "2026-12-14T10:00:00.000Z");
});

test("a grant without a key or a revocation is skipped", async () => {
  const repository = fakeRepository();
  const outcome = await projectPolarEvent({
    repository,
    event: {
      type: "benefit_grant.created",
      data: { id: "grant_1", customer_id: "polar_cus_1" },
    },
  });

  assert.equal(outcome.projected, false);
  assert.equal(outcome.reason, "MISSING_LICENSE_KEY");
});
