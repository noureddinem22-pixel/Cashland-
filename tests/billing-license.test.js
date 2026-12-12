import test from "node:test";
import assert from "node:assert/strict";
import { signLicense, verifyLicense } from "../lib/billing/license.js";

const SECRET = "l".repeat(40);

test("round-trips a license", () => {
  const token = signLicense({ subscriptionId: "sub_1" }, SECRET);
  assert.match(token, /^DAHKA-/);
  assert.deepEqual(verifyLicense(token, SECRET), { subscriptionId: "sub_1" });
});

test("rejects a tampered license", () => {
  const token = signLicense({ subscriptionId: "sub_1" }, SECRET);
  const signature = token.slice(token.lastIndexOf(".") + 1);
  const body = Buffer.from(
    JSON.stringify({ v: 1, s: "sub_2" })
  ).toString("base64url");
  assert.equal(verifyLicense(`DAHKA-${body}.${signature}`, SECRET), null);
});

test("rejects a license with the wrong prefix", () => {
  const token = signLicense({ subscriptionId: "sub_1" }, SECRET);
  assert.equal(
    verifyLicense(token.replace("DAHKA-", "OTHER-"), SECRET),
    null
  );
});

test("rejects a license signed with another secret", () => {
  const token = signLicense({ subscriptionId: "sub_1" }, SECRET);
  assert.equal(verifyLicense(token, "x".repeat(40)), null);
});

test("requires a long secret and a subscription id", () => {
  assert.throws(
    () => signLicense({ subscriptionId: "sub_1" }, "short"),
    /LICENSE_SECRET_TOO_SHORT/
  );
  assert.throws(() => signLicense({}, SECRET), /MISSING_SUBSCRIPTION/);
});
