import test from "node:test";
import assert from "node:assert/strict";
import {
  deriveEntitlement,
  dunningStage,
  nextBillingDate,
  refundImpact,
  trialDaysRemaining,
} from "../lib/billing/lifecycle.js";

const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
const DAY = 86_400_000;
const futureSeconds = Math.floor((NOW + DAY) / 1000);
const pastSeconds = Math.floor((NOW - DAY) / 1000);

function subscription(overrides = {}) {
  return {
    id: "sub_1",
    status: "active",
    current_period_end: futureSeconds,
    metadata: {
      plan: "pro",
      interval: "monthly",
      currency: "usd",
      country: "US",
    },
    ...overrides,
  };
}

test("an active subscription derives a Pro entitlement", () => {
  const entitlement = deriveEntitlement({
    subscription: subscription(),
    now: NOW,
    graceDays: 3,
  });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.status, "active");
  assert.equal(entitlement.currency, "usd");
  assert.equal(entitlement.country, "US");
  assert.equal(entitlement.features.proModels, true);
  assert.equal(entitlement.limits.dailyMessages, 100);
  assert.ok(entitlement.currentPeriodEnd > NOW);
});

test("a trial is active until its trial end", () => {
  const entitlement = deriveEntitlement({
    subscription: subscription({
      status: "trialing",
      current_period_end: 0,
      trial_end: Math.floor((NOW + 2 * DAY) / 1000),
    }),
    now: NOW,
  });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.status, "trialing");
  assert.ok(entitlement.trialEnd > NOW);
});

test("past_due keeps access during the grace period", () => {
  const entitlement = deriveEntitlement({
    subscription: subscription({
      status: "past_due",
      current_period_end: pastSeconds,
    }),
    now: NOW,
    graceDays: 3,
  });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.status, "past_due");
  assert.ok(entitlement.graceUntil > NOW);
});

test("past_due expires when no grace remains", () => {
  const entitlement = deriveEntitlement({
    subscription: subscription({
      status: "past_due",
      current_period_end: pastSeconds,
    }),
    now: NOW,
    graceDays: 0,
  });
  assert.equal(entitlement.plan, "free");
  assert.equal(entitlement.features.api, false);
});

test("a canceled subscription is free even before the period end", () => {
  const entitlement = deriveEntitlement({
    subscription: subscription({ status: "canceled" }),
    now: NOW,
  });
  assert.equal(entitlement.plan, "free");
  assert.equal(entitlement.limits.dailyMessages, 5);
});

test("Polar ISO period ends and customer ids derive a Pro entitlement", () => {
  const periodEnd = NOW + DAY;
  const entitlement = deriveEntitlement({
    subscription: {
      id: "sub_polar",
      status: "active",
      current_period_end: new Date(periodEnd).toISOString(),
      customer_id: "cus_polar",
      metadata: {
        plan: "pro",
        interval: "yearly",
        currency: "usd",
        country: "US",
      },
    },
    periodEnd,
    now: NOW,
  });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.customerId, "cus_polar");
  assert.equal(entitlement.currentPeriodEnd, periodEnd);
  assert.equal(entitlement.interval, "yearly");
});

test("Polar ISO period ends are parsed without an explicit override", () => {
  const periodEnd = NOW + DAY;
  const entitlement = deriveEntitlement({
    subscription: {
      id: "sub_polar",
      status: "active",
      current_period_end: new Date(periodEnd).toISOString(),
      customer_id: "cus_polar",
    },
    now: NOW,
  });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.currentPeriodEnd, periodEnd);
});

test("dunning stages are explicit", () => {
  assert.equal(dunningStage({ subscription: subscription(), now: NOW }), "ok");
  assert.equal(
    dunningStage({
      subscription: subscription({
        status: "past_due",
        current_period_end: pastSeconds,
      }),
      now: NOW,
      graceDays: 3,
    }),
    "grace"
  );
  assert.equal(
    dunningStage({
      subscription: subscription({ status: "canceled" }),
      now: NOW,
    }),
    "expired"
  );
});

test("refunds distinguish full revocation from a partial credit", () => {
  assert.deepEqual(refundImpact({ chargeAmount: 1000, refundAmount: 1000 }), {
    action: "revoke",
    full: true,
  });
  assert.deepEqual(refundImpact({ chargeAmount: 1000, refundAmount: 400 }), {
    action: "partial",
    full: false,
  });
  assert.deepEqual(refundImpact({ chargeAmount: 1000, refundAmount: 0 }), {
    action: "none",
    full: false,
  });
});

test("billing dates and trial days are derived from Stripe timestamps", () => {
  assert.equal(
    nextBillingDate({ current_period_end: futureSeconds }),
    new Date(futureSeconds * 1000).toISOString()
  );
  assert.equal(
    trialDaysRemaining(
      { trial_end: Math.floor((NOW + 2.5 * DAY) / 1000) },
      NOW
    ),
    3
  );
});
