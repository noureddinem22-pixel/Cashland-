import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as activate } from "../app/api/billing/activate/route.js";
import { GET as billingStatus } from "../app/api/billing/status/route.js";
import { verifyLicense } from "../lib/billing/license.js";
import {
  issueManualLicense,
  parseManualLicense,
  verifyManualLicense,
} from "../lib/billing/manual-license.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "BILLING_COOKIE_SECRET",
  "MANUAL_LICENSES",
  "MANUAL_LICENSE_PUBLIC_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
];

const SECRET = "m".repeat(40);
const NOW = Date.parse("2026-12-15T12:00:00.000Z");

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

function jsonRequest(value) {
  return new Request("https://dahka.test/api/billing/activate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}

test("a manual license round-trips and carries its plan and expiry", () => {
  const issued = issueManualLicense({
    plan: "pro",
    days: 30,
    secret: SECRET,
    now: NOW,
    nonce: "manual-test-1",
  });
  assert.equal(issued.expiresAt, NOW + 30 * 86_400_000);
  assert.deepEqual(parseManualLicense(issued.subscriptionId, NOW), {
    plan: "pro",
    expiresAt: issued.expiresAt,
    nonce: "manual-test-1",
  });
  assert.deepEqual(verifyLicense(issued.license, SECRET), {
    subscriptionId: issued.subscriptionId,
  });
  assert.ok(verifyManualLicense(issued.license, SECRET, NOW));
});

test("an expired manual license is rejected", () => {
  const issued = issueManualLicense({
    plan: "pro",
    days: 1,
    secret: SECRET,
    now: NOW,
    nonce: "manual-test-2",
  });
  assert.equal(
    parseManualLicense(issued.subscriptionId, NOW + 2 * 86_400_000),
    null,
  );
  assert.equal(
    verifyManualLicense(issued.license, SECRET, NOW + 2 * 86_400_000),
    null,
  );
});

test("manual license issuance rejects unsupported plans and durations", () => {
  assert.throws(
    () => issueManualLicense({ plan: "free", secret: SECRET, now: NOW }),
    /INVALID_PLAN/,
  );
  assert.throws(
    () => issueManualLicense({ plan: "pro", days: 0, secret: SECRET, now: NOW }),
    /INVALID_DAYS/,
  );
  assert.throws(
    () =>
      issueManualLicense({
        plan: "pro",
        days: 365,
        secret: SECRET,
        now: NOW,
        nonce: "short",
      }),
    /INVALID_NONCE/,
  );
});

test("a tampered manual license fails verification", () => {
  const issued = issueManualLicense({
    plan: "pro",
    days: 30,
    secret: SECRET,
    now: NOW,
    nonce: "manual-test-3",
  });
  const tampered = issued.license.slice(0, -2) + "aa";
  assert.equal(verifyManualLicense(tampered, SECRET, NOW), null);
});

test("manual activation works without a provider", async () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  const issued = issueManualLicense({
    plan: "pro",
    days: 30,
    secret: SECRET,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.interval, "manual");
  assert.match(response.headers.get("set-cookie"), /dahka_entitlement=/);

  const cookie = response.headers.get("set-cookie").split(";")[0];
  const status = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie },
    }),
  );
  const statusBody = await status.json();
  assert.equal(statusBody.plan, "pro");
  assert.equal(statusBody.source, "manual");
});

test("manual activation rejects an expired key", async () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  const issued = issueManualLicense({
    plan: "pro",
    days: 1,
    secret: SECRET,
    now: Date.now() - 2 * 86_400_000,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "LICENSE_EXPIRED");
});

test("manual keys are refused when manual licenses are disabled", async () => {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_COOKIE_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  const issued = issueManualLicense({
    plan: "pro",
    days: 30,
    secret: SECRET,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "MANUAL_LICENSE_DISABLED");
});
