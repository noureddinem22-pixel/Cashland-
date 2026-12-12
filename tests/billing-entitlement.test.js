import test from "node:test";
import assert from "node:assert/strict";
import {
  entitlementCookie,
  getEntitlement,
  signEntitlement,
  verifyEntitlement,
} from "../lib/billing/entitlement.js";

const SECRET = "s".repeat(40);
const payload = {
  customerId: "cus_1",
  subscriptionId: "sub_1",
  plan: "pro",
  status: "active",
  currentPeriodEnd: Date.now() + 86400000,
};

test("round-trips a valid entitlement", () => {
  const verified = verifyEntitlement(signEntitlement(payload, SECRET), SECRET);
  assert.equal(verified.subscriptionId, "sub_1");
  assert.equal(verified.plan, "pro");
});

test("rejects a tampered payload", () => {
  const token = signEntitlement(payload, SECRET);
  const signature = token.slice(token.lastIndexOf(".") + 1);
  const body = Buffer.from(
    JSON.stringify({ v: 1, ...payload, subscriptionId: "sub_2" })
  ).toString("base64url");
  assert.equal(verifyEntitlement(`${body}.${signature}`, SECRET), null);
});

test("rejects a signature made with another secret", () => {
  const token = signEntitlement(payload, SECRET);
  assert.equal(verifyEntitlement(token, "x".repeat(40)), null);
});

test("rejects an expired entitlement", () => {
  const token = signEntitlement(
    { ...payload, currentPeriodEnd: Date.now() - 1000 },
    SECRET
  );
  assert.equal(verifyEntitlement(token, SECRET), null);
});

test("rejects an inactive subscription", () => {
  const token = signEntitlement({ ...payload, status: "canceled" }, SECRET);
  assert.equal(verifyEntitlement(token, SECRET), null);
});

test("requires a long signing secret", () => {
  assert.throws(() => signEntitlement(payload, "short"), /TOO_SHORT/);
});

test("reads the entitlement from a signed cookie", () => {
  const cookie = entitlementCookie(payload, SECRET);
  const request = new Request("https://dahka.test/", {
    headers: { cookie: cookie.split(";")[0] },
  });
  assert.equal(getEntitlement(request, SECRET).plan, "pro");
});
