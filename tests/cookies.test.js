import test from "node:test";
import assert from "node:assert/strict";
import { readCookie, serializeCookie } from "../lib/cookies.js";

function withCookie(value) {
  return new Request("https://example.test/", {
    headers: { cookie: value },
  });
}

test("reads a decoded cookie value", () => {
  assert.equal(
    readCookie(withCookie("a=1; dahka_entitlement=hello%20world"), "dahka_entitlement"),
    "hello world"
  );
});

test("returns null instead of throwing on malformed percent escapes", () => {
  assert.equal(
    readCookie(withCookie("dahka_entitlement=%E0%A4%A"), "dahka_entitlement"),
    null
  );
});

test("matches the exact cookie name", () => {
  assert.equal(readCookie(withCookie("dahka_entitlement_old=x"), "dahka_entitlement"), null);
});

test("serializes HttpOnly, Secure, SameSite and Max-Age", () => {
  const cookie = serializeCookie("dahka_entitlement", "abc", {
    maxAge: 60,
    secure: true,
  });
  assert.match(cookie, /^dahka_entitlement=abc; Path=\//);
  assert.match(cookie, /Max-Age=60/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
});
