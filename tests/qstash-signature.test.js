import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, createHash } from "node:crypto";
import {
  QSTASH_ERRORS,
  bodyDigest,
  getQstashConfig,
  verifyQstashSignature,
} from "../lib/qstash/signature.js";

const CURRENT = "sig_current_test_key_0123456789";
const NEXT = "sig_next_test_key_9876543210";
const ENV = { QSTASH_CURRENT_SIGNING_KEY: CURRENT, QSTASH_NEXT_SIGNING_KEY: NEXT };
const DESTINATION = "https://dahka-chatbot-repaired.vercel.app/api/cron/dunning";
const NOW = 1_767_000_000_000;

const b64url = (value) => Buffer.from(value).toString("base64url");

function token({
  key = CURRENT,
  claims = {},
  header = { alg: "HS256", typ: "JWT" },
  body = "",
} = {}) {
  const iat = Math.floor(NOW / 1000);
  const payload = {
    iss: "Upstash",
    sub: DESTINATION,
    exp: iat + 300,
    nbf: iat,
    iat,
    jti: "jwt_test",
    body: bodyDigest(body),
    ...claims,
  };
  const head = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = createHmac("sha256", key).update(head).digest("base64url");
  return `${head}.${signature}`;
}

test("a genuine QStash delivery is accepted", () => {
  const result = verifyQstashSignature({
    signature: token(),
    body: "",
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.ok, true);
  assert.equal(result.claims.jti, "jwt_test");
});

test("the next signing key is accepted so a rotation does not drop deliveries", () => {
  const result = verifyQstashSignature({
    signature: token({ key: NEXT }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.ok, true);
});

test("without signing keys nothing is trusted", () => {
  const result = verifyQstashSignature({
    signature: token(),
    url: DESTINATION,
    env: {},
    now: NOW,
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, QSTASH_ERRORS.NOT_CONFIGURED);
});

test("a missing header is refused", () => {
  const result = verifyQstashSignature({
    signature: "",
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.MISSING);
});

test("a forged signature is refused", () => {
  const result = verifyQstashSignature({
    signature: token({ key: "attacker_key_that_is_not_ours" }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.BAD_SIGNATURE);
});

test("a tampered payload is refused even with a valid-looking shape", () => {
  const good = token();
  const [head, , sig] = good.split(".");
  const forged = `${head}.${b64url(JSON.stringify({ iss: "Upstash", sub: "https://evil.test" }))}.${sig}`;
  const result = verifyQstashSignature({
    signature: forged,
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.BAD_SIGNATURE);
});

test("an expired token is refused", () => {
  const iat = Math.floor(NOW / 1000);
  const result = verifyQstashSignature({
    signature: token({ claims: { exp: iat - 10 } }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.EXPIRED);
});

test("a token used before its nbf is refused", () => {
  const iat = Math.floor(NOW / 1000);
  const result = verifyQstashSignature({
    signature: token({ claims: { nbf: iat + 600, exp: iat + 900 } }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.NOT_YET_VALID);
});

test("a delivery aimed at another endpoint is refused", () => {
  const result = verifyQstashSignature({
    signature: token({ claims: { sub: "https://other.test/api/cron/dunning" } }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.WRONG_DESTINATION);
});

test("a body that does not match the claim is refused", () => {
  const body = JSON.stringify({ job: "dunning" });
  const result = verifyQstashSignature({
    signature: token({ body }),
    body: JSON.stringify({ job: "dunning", extra: "injected" }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.BODY_MISMATCH);
});

test("a body that matches the claim is accepted", () => {
  const body = JSON.stringify({ job: "dunning" });
  const result = verifyQstashSignature({
    signature: token({ body }),
    body,
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.ok, true);
});

test("a foreign issuer is refused", () => {
  const result = verifyQstashSignature({
    signature: token({ claims: { iss: "SomeoneElse" } }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.BAD_ISSUER);
});

test("a non-HS256 token is refused instead of being downgraded", () => {
  const result = verifyQstashSignature({
    signature: token({ header: { alg: "none", typ: "JWT" } }),
    url: DESTINATION,
    env: ENV,
    now: NOW,
  });
  assert.equal(result.code, QSTASH_ERRORS.MALFORMED);
});

test("garbage in the header is refused, never thrown", () => {
  for (const signature of ["abc", "a.b.c", "..", "%%%.%%%.%%%"]) {
    const result = verifyQstashSignature({
      signature,
      url: DESTINATION,
      env: ENV,
      now: NOW,
    });
    assert.equal(result.ok, false);
    assert.ok(
      [QSTASH_ERRORS.MALFORMED, QSTASH_ERRORS.BAD_SIGNATURE].includes(result.code),
      `unexpected code ${result.code}`,
    );
  }
});

test("the configuration reports presence, and no verdict ever echoes a key", () => {
  assert.equal(getQstashConfig(ENV).configured, true);
  assert.equal(getQstashConfig({}).configured, false);
  for (const signature of [token({ key: "wrong_key" }), token(), "not-a-token"]) {
    const serialized = JSON.stringify(
      verifyQstashSignature({ signature, url: DESTINATION, env: ENV, now: NOW }),
    );
    assert.equal(serialized.includes(CURRENT), false);
    assert.equal(serialized.includes(NEXT), false);
  }
});

test("the body digest is the base64url sha256 of the raw body", () => {
  const body = "{}";
  assert.equal(bodyDigest(body), createHash("sha256").update(body).digest("base64url"));
});
