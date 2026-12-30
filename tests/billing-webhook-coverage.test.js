import test from "node:test";
import assert from "node:assert/strict";
import { mapStripeEvent } from "../lib/billing/webhooks.js";

function event(type, object) {
  return { id: `evt_${type}`, type, data: { object } };
}

test("checkout.session.expired maps to a distinct action", () => {
  const mapped = mapStripeEvent(
    event("checkout.session.expired", {
      id: "cs_1",
      customer: "cus_1",
      currency: "eur",
      metadata: { plan: "pro", interval: "yearly" },
    }),
  );
  assert.equal(mapped.action, "checkout_expired");
  assert.equal(mapped.sessionId, "cs_1");
  assert.equal(mapped.customerId, "cus_1");
  assert.equal(mapped.interval, "yearly");
});

test("payment_intent.succeeded maps the captured amount", () => {
  const mapped = mapStripeEvent(
    event("payment_intent.succeeded", {
      id: "pi_1",
      customer: "cus_1",
      amount: 1200,
      amount_received: 1000,
      currency: "usd",
      metadata: { plan: "pro", interval: "monthly" },
    }),
  );
  assert.equal(mapped.action, "payment_succeeded");
  assert.equal(mapped.paymentIntentId, "pi_1");
  assert.equal(mapped.amount, 1000);
  assert.equal(mapped.currency, "usd");
});

test("payment_intent.payment_failed carries the decline code", () => {
  const mapped = mapStripeEvent(
    event("payment_intent.payment_failed", {
      id: "pi_2",
      customer: { id: "cus_2" },
      amount: 900,
      currency: "eur",
      last_payment_error: { decline_code: "insufficient_funds" },
    }),
  );
  assert.equal(mapped.action, "payment_intent_failed");
  assert.equal(mapped.customerId, "cus_2");
  assert.equal(mapped.declineCode, "insufficient_funds");
});

test("invoice.payment_action_required maps to a distinct action", () => {
  const mapped = mapStripeEvent(
    event("invoice.payment_action_required", {
      id: "in_1",
      customer: "cus_1",
      amount_due: 4900,
      currency: "eur",
    }),
  );
  assert.equal(mapped.action, "payment_action_required");
  assert.equal(mapped.amountDue, 4900);
});

test("charge.refunded exposes the customer and the cumulative refunded amount", () => {
  const mapped = mapStripeEvent(
    event("charge.refunded", {
      id: "ch_1",
      customer: "cus_1",
      amount: 5000,
      amount_refunded: 5000,
      currency: "eur",
      refunds: { data: [{ id: "re_1" }] },
    }),
  );
  assert.equal(mapped.action, "charge_refunded");
  assert.equal(mapped.chargeId, "ch_1");
  assert.equal(mapped.customerId, "cus_1");
  assert.equal(mapped.amountRefunded, 5000);
  assert.equal(mapped.fullRefund, true);
});

test("an unknown event type is ignored, never treated as an error", () => {
  const mapped = mapStripeEvent(event("customer.updated", { id: "cus_1" }));
  assert.equal(mapped.action, "ignored");
});
