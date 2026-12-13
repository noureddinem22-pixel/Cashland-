import test from "node:test";
import assert from "node:assert/strict";
import {
  isAuthorizedInternalRequest,
  isUuid,
  safeEqual,
  validActorSubject,
  validTenantId,
} from "../lib/ai-core/auth.js";

function requestWith(authorization) {
  return new Request("https://example.test/", {
    headers: authorization ? { authorization } : {},
  });
}

test("safeEqual compares only equal-length strings", () => {
  assert.equal(safeEqual("token-value", "token-value"), true);
  assert.equal(safeEqual("token-value", "token-valuf"), false);
  assert.equal(safeEqual("short", "longer"), false);
  assert.equal(safeEqual(undefined, "x"), false);
  assert.equal(safeEqual("x", null), false);
});

test("internal requests require a configured token and matching bearer", () => {
  const env = { AI_CORE_INTERNAL_TOKEN: "server-secret" };
  assert.equal(
    isAuthorizedInternalRequest(requestWith("Bearer server-secret"), env),
    true,
  );
  assert.equal(isAuthorizedInternalRequest(requestWith("Bearer wrong"), env), false);
  assert.equal(isAuthorizedInternalRequest(requestWith(""), env), false);
  assert.equal(
    isAuthorizedInternalRequest(requestWith("Basic server-secret"), env),
    false,
  );
});

test("an unconfigured token never authorizes a request", () => {
  assert.equal(isAuthorizedInternalRequest(requestWith("Bearer anything"), {}), false);
});

test("tenant ids and actor subjects are validated strictly", () => {
  assert.equal(validTenantId("2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10"), true);
  assert.equal(validTenantId("not-a-uuid"), false);
  assert.equal(validTenantId(undefined), false);
  assert.equal(isUuid("2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10"), true);
  assert.equal(isUuid("2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e1"), false);

  assert.equal(validActorSubject("user:123"), true);
  assert.equal(validActorSubject("   "), false);
  assert.equal(validActorSubject(""), false);
  assert.equal(validActorSubject("x".repeat(256)), false);
  assert.equal(validActorSubject(null), false);
});
