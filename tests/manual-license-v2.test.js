import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as activate } from "../app/api/billing/activate/route.js";
import { GET as billingStatus } from "../app/api/billing/status/route.js";
import {
  generateManualKeyPair,
  isValidManualPublicKey,
  issueManualLicenseV2,
  verifyManualLicenseV2,
} from "../lib/billing/manual-license-v2.js";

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

const NOW = Date.parse("2026-12-16T12:00:00.000Z");
const pair = generateManualKeyPair();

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

test("an Ed25519 manual license round-trips without a server secret", () => {
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
    now: NOW,
    nonce: "manual-v2-test-1",
  });
  assert.equal(issued.expiresAt, NOW + 30 * 86_400_000);
  assert.match(issued.license, /^DAHKA2-/);
  assert.deepEqual(verifyManualLicenseV2(issued.license, pair.publicKey, NOW), {
    plan: "pro",
    expiresAt: issued.expiresAt,
    nonce: "manual-v2-test-1",
    subscriptionId: issued.subscriptionId,
  });
  assert.equal(isValidManualPublicKey(pair.publicKey), true);
  assert.equal(isValidManualPublicKey("not-a-key"), false);
});

test("a tampered or foreign Ed25519 license is rejected", () => {
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
    now: NOW,
    nonce: "manual-v2-test-2",
  });
  const tampered = issued.license.slice(0, -2) + "aa";
  assert.equal(verifyManualLicenseV2(tampered, pair.publicKey, NOW), null);

  const other = generateManualKeyPair();
  assert.equal(verifyManualLicenseV2(issued.license, other.publicKey, NOW), null);
});

test("an expired Ed25519 license is rejected", () => {
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 1,
    privateKey: pair.privateKey,
    now: NOW,
    nonce: "manual-v2-test-3",
  });
  assert.equal(
    verifyManualLicenseV2(issued.license, pair.publicKey, NOW + 2 * 86_400_000),
    null
  );
});

test("Ed25519 issuance rejects unsupported plans and durations", () => {
  assert.throws(
    () =>
      issueManualLicenseV2({
        plan: "free",
        privateKey: pair.privateKey,
        now: NOW,
      }),
    /INVALID_PLAN/
  );
  assert.throws(
    () =>
      issueManualLicenseV2({
        plan: "pro",
        days: 0,
        privateKey: pair.privateKey,
        now: NOW,
      }),
    /INVALID_DAYS/
  );
});

test("activation works with a public key and no HMAC secret", async () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.interval, "manual");

  const cookies = response.headers.getSetCookie();
  assert.ok(cookies.some((value) => value.startsWith("dahka_manual_license=")));
  const stale = cookies.find((value) => value.startsWith("dahka_entitlement="));
  assert.ok(stale?.includes("Max-Age=0"));

  const cookie = cookies
    .find((value) => value.startsWith("dahka_manual_license="))
    .split(";")[0];
  const status = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie },
    })
  );
  const statusBody = await status.json();
  assert.equal(statusBody.plan, "pro");
  assert.equal(statusBody.source, "manual");
  assert.equal(statusBody.limits.dailyMessages, 100);
});

test("activation rejects an expired Ed25519 license", async () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 1,
    privateKey: pair.privateKey,
    now: Date.now() - 2 * 86_400_000,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_LICENSE");
});

test("Ed25519 keys are refused when manual licenses are disabled", async () => {
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
  });

  const response = await activate(jsonRequest({ license: issued.license }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "MANUAL_LICENSE_DISABLED");
});

test("a tampered manual cookie does not grant Pro", async () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
  });
  const tampered = issued.license.slice(0, -2) + "aa";
  const status = await billingStatus(
    new Request("https://dahka.test/api/billing/status", {
      headers: { cookie: `dahka_manual_license=${encodeURIComponent(tampered)}` },
    })
  );
  assert.equal((await status.json()).plan, "free");
});
