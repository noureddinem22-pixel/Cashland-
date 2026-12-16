import test from "node:test";
import assert from "node:assert/strict";
import {
  getPlan,
  hasPlanFeature,
  isPaidPlan,
  planFeatures,
  planLimits,
  publicPlans,
  validatePlans,
} from "../lib/billing/plans.js";

test("the plan catalogue is internally consistent", () => {
  const result = validatePlans();
  assert.equal(result.ok, true, result.errors.join("; "));
});

test("an unknown plan falls back to free", () => {
  assert.equal(getPlan("unknown").id, "free");
  assert.equal(getPlan(undefined).id, "free");
});

test("paid plans expose their features and limits", () => {
  assert.equal(hasPlanFeature("free", "chat"), true);
  assert.equal(hasPlanFeature("free", "api"), false);
  assert.equal(hasPlanFeature("pro", "proModels"), true);
  assert.equal(hasPlanFeature("business", "api"), false);
  assert.equal(hasPlanFeature("enterprise", "sso"), false);
  assert.equal(planLimits("pro").dailyMessages, 100);
  assert.equal(planLimits("business").seats, 5);
  assert.equal(planLimits("enterprise").dailyMessages, null);
  assert.equal(isPaidPlan("pro"), true);
  assert.equal(isPaidPlan("free"), false);
});

test("no plan promises a capability the product does not ship", () => {
  // There is no customer-facing API and no SSO. Granting either would turn a
  // paid entitlement into a promise the product cannot keep.
  for (const plan of publicPlans()) {
    assert.equal(plan.features.api, false, `${plan.id} promises an API`);
    assert.equal(plan.features.sso, false, `${plan.id} promises SSO`);
  }
});

test("features and limits are defensive copies", () => {
  const features = planFeatures("pro");
  features.api = true;
  assert.equal(planFeatures("pro").api, false);
});

test("public plans include free, pro, business and enterprise", () => {
  assert.deepEqual(
    publicPlans().map((plan) => plan.id),
    ["free", "pro", "business", "enterprise"]
  );
});

test("the validator rejects a paid free plan", () => {
  const result = validatePlans({
    free: { ...getPlan("free"), paid: true },
    pro: getPlan("pro"),
    business: getPlan("business"),
    enterprise: getPlan("enterprise"),
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("free plan")));
});
