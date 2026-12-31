import test from "node:test";
import assert from "node:assert/strict";
import {
  apiKeyMatches,
  createApiKey,
  createSessionToken,
  extractApiKey,
  hashToken,
  isApiKeyPrefix,
  parseApiKey,
  safeEqualText,
} from "../lib/identity/tokens.js";

test("a session token is 256 bits of base64url and only its digest is stored", () => {
  const { token, hash } = createSessionToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(hashToken(token), hash);
  assert.equal(token.includes(hash), false);
  assert.notEqual(createSessionToken().token, token);
});

test("an API key is minted once with a clear prefix and a digest", () => {
  const minted = createApiKey();
  assert.match(minted.key, /^dk_live_[A-Za-z0-9_-]{8}_[A-Za-z0-9_-]{43}$/);
  assert.equal(minted.key.startsWith(`dk_live_${minted.prefix}_`), true);
  assert.equal(minted.hash, hashToken(minted.key));
  assert.equal(minted.last4.length, 4);
  assert.equal(minted.key.endsWith(minted.last4), true);
  assert.equal(isApiKeyPrefix(minted.prefix), true);
});

test("parsing recovers the prefix and rejects lookalikes", () => {
  const minted = createApiKey();
  const secret = minted.key.slice(`dk_live_${minted.prefix}_`.length);
  assert.deepEqual(parseApiKey(minted.key), { prefix: minted.prefix, secret });
  for (const bad of ["", "dk_live_", "dk_test_abcdefgh_" + "x".repeat(43), minted.key + "x", null, 42]) {
    assert.equal(parseApiKey(bad), null, String(bad));
  }
});

test("a key matches only its own digest", () => {
  const first = createApiKey();
  const second = createApiKey();
  assert.equal(apiKeyMatches(first.key, first.hash), true);
  assert.equal(apiKeyMatches(first.key, second.hash), false);
  assert.equal(apiKeyMatches(second.key, first.hash), false);
  assert.equal(apiKeyMatches("dk_live_aaaaaaaa_bbbb", first.hash), false);
  assert.equal(apiKeyMatches(null, first.hash), false);
});

test("constant-time comparison never says equal for different lengths", () => {
  assert.equal(safeEqualText("abcdef", "abcdef"), true);
  assert.equal(safeEqualText("abcdef", "abcde"), false);
  assert.equal(safeEqualText("", ""), false);
  assert.equal(safeEqualText(null, "a"), false);
});

test("the key is read from Bearer or x-api-key, never from a query string", () => {
  const minted = createApiKey();
  const viaBearer = new Request("http://localhost/x", {
    headers: { authorization: `Bearer ${minted.key}` },
  });
  assert.equal(extractApiKey(viaBearer), minted.key);

  const viaHeader = new Request("http://localhost/x", { headers: { "x-api-key": minted.key } });
  assert.equal(extractApiKey(viaHeader), minted.key);

  // A session cookie or an unrelated bearer token is not an API key.
  const unrelated = new Request("http://localhost/x", {
    headers: { authorization: "Bearer some-session-token" },
  });
  assert.equal(extractApiKey(unrelated), "");

  const missing = new Request("http://localhost/x?key=dk_live_aaaaaaaa_bbbb");
  assert.equal(extractApiKey(missing), "");
});
