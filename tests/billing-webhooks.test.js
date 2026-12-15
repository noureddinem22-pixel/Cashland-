import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  mapStripeEvent,
  parseStripeEvent,
  verifyAndMapWebhook,
  verifyStripeSignature,
} from "../lib/billing/webhooks.js";

const SECRET = "whsec_test";
const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
const futureSeconds = Math.floor((NOW + 86_400_000) / 1000);

function signature(payload, secret = SECRET, timestamp = Math.floor(NOW / 1000)) {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

function event(type, object) {
  return { id: "evt_1", type, data: { object } };
}

test("a valid Stripe signature is accepted", () => {
  const payload = JSON.stringify(event("checkout.session.completed", {}));
  const result = verifyStripeSignature({
    payload,
    signatureHeader: signature(payload),
    secret: SECRET,
    now: NOW,
  });
  assert.equal(result.valid, true);
});

test("tampered, expired and malformed signatures are rejected", () => {
  const payload = JSON.stringify(event("checkout.session.completed", {}));
  assert.equal(
    verifyStripeSignature({
      payload: `${payload} `,
      signatureHeader: signature(payload),
      secret: SECRET,
      now: NOW,
    }).reason,
    "mismatch"
  );
  assert.equal(
    verifyStripeSignature({
      payload,
      signatureHeader: signature(payload, SECRET, Math.floor(NOW / 1000) - 600),
      secret: SECRET,
      now: NOW,
    }).reason,
    "expired"
  );
  assert.equal(
    verifyStripeSignature({
      payload,
      signatureHeader: "nope",
      secret: SECRET,
      now: NOW,
    }).reason,
    "malformed"
  );
});

test("invalid event payloads are rejected", () => {
  assert.equal(parseStripeEvent("not json"), null);
  assert.equal(parseStripeEvent(JSON.stringify({ id: "evt_1" })), null);
});

test("checkout completion exposes plan and geography metadata", () => {
  const result = mapStripeEvent(
    event("checkout.session.completed", {
      id: "cs_1",
      customer: "cus_1",
      subscription: "sub_1",
      metadata: {
        plan: "pro",
        interval: "yearly",
        currency: "usd",
        country: "US",
        product: "dahka-chat",
      },
    }),
    { now: NOW }
  );
  assert.equal(result.action, "checkout_completed");
  assert.equal(result.plan, "pro");
  assert.equal(result.interval, "yearly");
  assert.equal(result.currency, "usd");
  assert.equal(result.country, "US");
});

test("subscription updates derive a v2 entitlement", () => {
  const result = mapStripeEvent(
    event("customer.subscription.updated", {
      id: "sub_1",
      status: "active",
      current_period_end: futureSeconds,
      currency: "usd",
      metadata: { plan: "pro", interval: "monthly", country: "US" },
    }),
    { now: NOW }
  );
  assert.equal(result.action, "subscription_updated");
  assert.equal(result.entitlement.plan, "pro");
  assert.equal(result.entitlement.currency, "usd");
  assert.equal(result.entitlement.country, "US");
});

test("subscription deletion revokes access", () => {
  const result = mapStripeEvent(
    event("customer.subscription.deleted", {
      id: "sub_1",
      customer: "cus_1",
      status: "canceled",
      current_period_end: futureSeconds,
    }),
    { now: NOW }
  );
  assert.equal(result.action, "subscription_deleted");
  assert.equal(result.customerId, "cus_1");
  assert.equal(result.entitlement.plan, "free");
});

test("invoice and dunning events expose billing amounts", () => {
  const paid = mapStripeEvent(
    event("invoice.paid", {
      id: "in_1",
      subscription: "sub_1",
      customer: "cus_1",
      amount_paid: 1099,
      amount_due: 1099,
      currency: "usd",
      period_end: futureSeconds,
      status: "paid",
    }),
    { now: NOW }
  );
  assert.equal(paid.action, "invoice_paid");
  assert.equal(paid.amountPaid, 1099);

  const failed = mapStripeEvent(
    event("invoice.payment_failed", {
      id: "in_2",
      subscription: "sub_1",
      amount_due: 1099,
      currency: "usd",
      attempt_count: 1,
    }),
    { now: NOW, graceDays: 3 }
  );
  assert.equal(failed.action, "payment_failed");
  assert.ok(failed.graceUntil > NOW);
});

test("refunds distinguish full and partial amounts", () => {
  const full = mapStripeEvent(
    event("charge.refunded", {
      id: "ch_1",
      amount: 1099,
      amount_refunded: 1099,
      currency: "usd",
    }),
    { now: NOW }
  );
  assert.equal(full.fullRefund, true);

  const partial = mapStripeEvent(
    event("charge.refunded", {
      id: "ch_2",
      amount: 1099,
      amount_refunded: 500,
      currency: "usd",
    }),
    { now: NOW }
  );
  assert.equal(partial.fullRefund, false);
});

test("trial reminders and unknown events are mapped safely", () => {
  const trial = mapStripeEvent(
    event("customer.subscription.trial_will_end", {
      id: "sub_1",
      customer: "cus_1",
      trial_end: futureSeconds,
    }),
    { now: NOW }
  );
  assert.equal(trial.action, "trial_will_end");
  assert.equal(trial.customerId, "cus_1");
  assert.ok(trial.trialEnd > NOW);

  const unknown = mapStripeEvent(event("customer.created", { id: "cus_1" }), {
    now: NOW,
  });
  assert.equal(unknown.action, "ignored");
});

test("verifyAndMapWebhook combines verification and mapping", () => {
  const payload = JSON.stringify(
    event("invoice.paid", {
      id: "in_1",
      subscription: "sub_1",
      amount_paid: 999,
      currency: "eur",
    })
  );
  const ok = verifyAndMapWebhook({
    payload,
    signatureHeader: signature(payload),
    secret: SECRET,
    now: NOW,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.result.action, "invoice_paid");

  const bad = verifyAndMapWebhook({
    payload,
    signatureHeader: "t=1,v1=deadbeef",
    secret: SECRET,
    now: NOW,
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.code, "INVALID_SIGNATURE");
});
