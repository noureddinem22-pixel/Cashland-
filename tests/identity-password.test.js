import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, needsRehash, verifyPassword, PASSWORD_HASH_PREFIX } from "../lib/identity/password.js";

test("a hash is self-describing and never contains the password", async () => {
  const hash = await hashPassword("un-mot-de-passe-solide-2026");
  assert.ok(hash.startsWith(PASSWORD_HASH_PREFIX));
  assert.equal(hash.includes("un-mot-de-passe-solide-2026"), false);
  assert.equal(hash.split("$").length, 6);
});

test("the same password hashes differently every time", async () => {
  const [a, b] = await Promise.all([
    hashPassword("un-mot-de-passe-solide-2026"),
    hashPassword("un-mot-de-passe-solide-2026"),
  ]);
  assert.notEqual(a, b);
  assert.equal(await verifyPassword("un-mot-de-passe-solide-2026", a), true);
  assert.equal(await verifyPassword("un-mot-de-passe-solide-2026", b), true);
});

test("a wrong password, an empty one and a truncated one are refused", async () => {
  const hash = await hashPassword("un-mot-de-passe-solide-2026");
  assert.equal(await verifyPassword("un-mot-de-passe-solide-2027", hash), false);
  assert.equal(await verifyPassword("", hash), false);
  assert.equal(await verifyPassword("un-mot-de-passe-solide-202", hash), false);
  assert.equal(await verifyPassword("un-mot-de-passe-solide-2026!", hash), false);
});

test("accents and unicode are normalised, so the same text verifies", async () => {
  const hash = await hashPassword("Préférence-Élève-2026");
  assert.equal(await verifyPassword("Préférence-Élève-2026", hash), true);
});

test("a malformed or hostile stored hash fails closed instead of throwing", async () => {
  const cases = [
    "",
    "garbage",
    "scrypt$16384$8$1$onlyfive",
    "bcrypt$16384$8$1$c2FsdA==$aGFzaA==",
    "scrypt$999999999$8$1$c2FsdA==$aGFzaA==",
    "scrypt$notanumber$8$1$c2FsdA==$aGFzaA==",
    "scrypt$16384$0$1$c2FsdA==$aGFzaA==",
    "scrypt$16384$8$1$$",
    null,
    undefined,
    42,
  ];
  for (const stored of cases) {
    assert.equal(await verifyPassword("nimporte-quoi-2026", stored), false, String(stored));
  }
});

test("a weaker legacy parameter set is flagged for rehash", async () => {
  const current = await hashPassword("un-mot-de-passe-solide-2026");
  assert.equal(needsRehash(current), false);
  assert.equal(needsRehash("scrypt$4096$8$1$c2FsdA==$aGFzaA=="), true);
  assert.equal(needsRehash(null), true);
});

test("an empty password is not hashable", async () => {
  await assert.rejects(() => hashPassword(""), TypeError);
  await assert.rejects(() => hashPassword(null), TypeError);
});
