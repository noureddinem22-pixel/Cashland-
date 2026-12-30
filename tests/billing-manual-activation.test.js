import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as activate } from "../app/api/billing/activate/route.js";
import { GET as license } from "../app/api/billing/license/route.js";
import {
  generateManualKeyPair,
  issueManualLicenseV2,
} from "../lib/billing/manual-license-v2.js";

const ENV_KEYS = [
  "MANUAL_LICENSES",
  "MANUAL_LICENSE_PUBLIC_KEY",
  "BILLING_ENABLED",
  "BILLING_COOKIE_SECRET",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

function configure(pair) {
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
}

function postActivate(body) {
  return activate(
    new Request("https://dahka.test/api/billing/activate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

function manualCookie(response) {
  const setCookies = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") || ""];
  const cookie = setCookies.find((value) => value.startsWith("dahka_manual_license="));
  assert.ok(cookie, "a manual license cookie must be set");
  return cookie.split(";")[0];
}

test("an Ed25519 key activates Pro through the real HTTP route", async () => {
  reset();
  const pair = generateManualKeyPair();
  configure(pair);
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
    nonce: "route-activation-1",
  });

  const response = await postActivate({ license: issued.license });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.plan, "pro");
  assert.equal(body.status, "active");
  assert.ok(body.currentPeriodEnd > Date.now());

  const cookie = manualCookie(response);
  const replay = await license(
    new Request("https://dahka.test/api/billing/license", {
      headers: { cookie },
    }),
  );
  assert.equal(replay.status, 200);
  const replayBody = await replay.json();
  assert.equal(replayBody.plan, "pro");
  assert.equal(replayBody.license, issued.license);
});

test("an expired Ed25519 key is rejected", async () => {
  reset();
  const pair = generateManualKeyPair();
  configure(pair);
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 1,
    privateKey: pair.privateKey,
    now: Date.now() - 3 * 86_400_000,
    nonce: "route-expired-1",
  });

  const response = await postActivate({ license: issued.license });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.code, "INVALID_LICENSE");
});

test("a foreign Ed25519 key is rejected", async () => {
  reset();
  const pair = generateManualKeyPair();
  const foreign = generateManualKeyPair();
  configure(pair);
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: foreign.privateKey,
    nonce: "route-foreign-1",
  });

  const response = await postActivate({ license: issued.license });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_LICENSE");
});

test("a valid key is refused when manual licenses are disabled", async () => {
  reset();
  const pair = generateManualKeyPair();
  // Public key present but MANUAL_LICENSES not true: the manual rail is closed.
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
    nonce: "route-disabled-1",
  });

  const response = await postActivate({ license: issued.license });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "BILLING_NOT_CONFIGURED");
});
