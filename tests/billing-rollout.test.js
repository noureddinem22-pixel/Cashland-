import test from "node:test";
import assert from "node:assert/strict";
import { planBillingRollout } from "../lib/billing/rollout.js";

test("stripe rollout is blocked without a secret key", () => {
  const plan = planBillingRollout({ env: {}, provider: "stripe" });
  assert.equal(plan.provider, "stripe");
  assert.equal(plan.tokenKey, "STRIPE_SECRET_KEY");
  assert.equal(plan.ready, false);
  assert.equal(plan.setupScript, "stripe:setup");
  assert.deepEqual(plan.setupArgs, ["--currencies=all", "--apply"]);
  assert.match(plan.setupCommand, /^npm run stripe:setup -- --currencies=all --apply$/);
});

test("stripe rollout honours a currency list", () => {
  const plan = planBillingRollout({
    env: { STRIPE_SECRET_KEY: "sk_test_123" },
    provider: "stripe",
    currencies: "eur,usd,dzd",
  });
  assert.equal(plan.ready, true);
  assert.deepEqual(plan.setupArgs, ["--currencies=eur,usd,dzd", "--apply"]);
});

test("polar rollout needs POLAR_ACCESS_TOKEN and sets up every currency", () => {
  const blocked = planBillingRollout({ env: {}, provider: "polar" });
  assert.equal(blocked.ready, false);
  assert.equal(blocked.tokenKey, "POLAR_ACCESS_TOKEN");

  const ready = planBillingRollout({
    env: { POLAR_ACCESS_TOKEN: "polar_oat_test" },
    provider: "polar",
  });
  assert.equal(ready.ready, true);
  assert.equal(ready.setupScript, "polar:setup");
  assert.deepEqual(ready.setupArgs, ["--all", "--apply"]);
  assert.match(ready.envHint, /POLAR_PRODUCT_PRO_/);
});

test("provider falls back to BILLING_PROVIDER, then stripe", () => {
  assert.equal(
    planBillingRollout({ env: { BILLING_PROVIDER: "polar" } }).provider,
    "polar",
  );
  assert.equal(planBillingRollout({ env: {} }).provider, "stripe");
  assert.equal(planBillingRollout({ env: {}, provider: "bogus" }).provider, "stripe");
});

test("preflight always asks the provider to verify IDs", () => {
  const plan = planBillingRollout({ env: {} });
  assert.equal(plan.preflightCommand, "npm run billing:preflight -- --check-provider");
});
