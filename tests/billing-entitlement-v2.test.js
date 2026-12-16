import test from "node:test";
import assert from "node:assert/strict";
import {
  entitlementCookie,
  getLimit,
  getEntitlement,
  hasFeature,
  isEntitlementActive,
  signEntitlement,
  verifyEntitlement,
} from "../lib/billing/entitlement.js";

const SECRET = "e".repeat(40);
const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
const future = NOW + 86_400_000;

function v2(overrides = {}) {
  return {
    v: 2,
    customerId: "cus_1",
    subscriptionId: "sub_1",
    plan: "pro",
    status: "active",
    currentPeriodEnd: future,
    interval: "monthly",
    currency: "usd",
    country: "US",
    ...overrides,
  };
}

test("v1 entitlements remain valid and receive the Pro feature set", () => {
  const verified = verifyEntitlement(
    signEntitlement(
      {
        customerId: "cus_1",
        subscriptionId: "sub_1",
        plan: "pro",
        status: "active",
        currentPeriodEnd: future,
      },
      SECRET
    ),
    SECRET,
    NOW
  );
  assert.equal(verified.plan, "pro");
  assert.equal(verified.features.proModels, true);
  assert.equal(verified.limits.dailyMessages, 100);
});

test("v2 entitlements carry plan, features, limits and geography", () => {
  const verified = verifyEntitlement(
    signEntitlement(v2(), SECRET),
    SECRET,
    NOW
  );
  assert.equal(verified.plan, "pro");
  assert.equal(verified.currency, "usd");
  assert.equal(verified.country, "US");
  assert.equal(verified.features.memory, true);
  assert.equal(verified.limits.dailyMessages, 100);
});

test("business entitlements expose team features and seats, not an API", () => {
  const verified = verifyEntitlement(
    signEntitlement(v2({ plan: "business", seats: 5 }), SECRET),
    SECRET,
    NOW
  );
  assert.equal(verified.features.api, false);
  assert.equal(verified.features.team, true);
  assert.equal(verified.seats, 5);
  assert.equal(verified.limits.seats, 5);
});

test("past_due remains active inside the grace window", () => {
  const verified = verifyEntitlement(
    signEntitlement(
      v2({
        status: "past_due",
        currentPeriodEnd: NOW - 1000,
        graceUntil: NOW + 60_000,
      }),
      SECRET
    ),
    SECRET,
    NOW
  );
  assert.equal(verified.plan, "pro");
  assert.equal(verified.status, "past_due");
});

test("past_due expires after the grace window", () => {
  assert.equal(
    verifyEntitlement(
      signEntitlement(
        v2({
          status: "past_due",
          currentPeriodEnd: NOW - 1000,
          graceUntil: NOW - 1,
        }),
        SECRET
      ),
      SECRET,
      NOW
    ),
    null
  );
});

test("a trial remains active until its trial end", () => {
  const verified = verifyEntitlement(
    signEntitlement(
      v2({
        status: "trialing",
        currentPeriodEnd: 0,
        trialEnd: NOW + 3_600_000,
      }),
      SECRET
    ),
    SECRET,
    NOW
  );
  assert.equal(verified.plan, "pro");
  assert.equal(verified.trialEnd, NOW + 3_600_000);
});

test("expired and unknown-plan entitlements are rejected", () => {
  assert.equal(
    verifyEntitlement(
      signEntitlement(v2({ currentPeriodEnd: NOW - 1 }), SECRET),
      SECRET,
      NOW
    ),
    null
  );
  assert.equal(
    verifyEntitlement(
      signEntitlement(v2({ plan: "platinum" }), SECRET),
      SECRET,
      NOW
    ),
    null
  );
});

test("feature and limit helpers read the server-side plan catalogue", () => {
  const entitlement = verifyEntitlement(
    signEntitlement(v2(), SECRET),
    SECRET,
    NOW
  );
  assert.equal(hasFeature(entitlement, "proModels"), true);
  assert.equal(hasFeature(entitlement, "api"), false);
  assert.equal(getLimit(entitlement, "dailyMessages"), 100);
  assert.equal(isEntitlementActive(entitlement, NOW), true);
  assert.equal(isEntitlementActive(null, NOW), false);
});

test("the cookie round-trips a v2 entitlement", () => {
  const cookie = entitlementCookie(v2(), SECRET, NOW);
  const request = new Request("https://dahka.test/", {
    headers: { cookie: cookie.split(";")[0] },
  });
  assert.equal(getEntitlement(request, SECRET, NOW).currency, "usd");
});
