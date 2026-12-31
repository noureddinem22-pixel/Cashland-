import test from "node:test";
import assert from "node:assert/strict";
import {
  canAddSeat,
  normalizeEmail,
  seatsForPlan,
  sessionExpiry,
  invitationExpiry,
  validateApiKeyName,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "../lib/identity/policy.js";

test("e-mail normalisation lowercases and trims, then one shape is accepted", () => {
  assert.equal(normalizeEmail("  Nour@Example.COM "), "nour@example.com");
  assert.deepEqual(validateEmail(" Nour@Example.COM "), { ok: true, email: "nour@example.com" });
  assert.equal(validateEmail("nour@example.com").ok, true);
});

test("obvious e-mail mistakes are refused with a stable code", () => {
  assert.equal(validateEmail("").code, "EMAIL_REQUIRED");
  assert.equal(validateEmail(null).code, "EMAIL_REQUIRED");
  assert.equal(validateEmail("pas-une-adresse").code, "EMAIL_INVALID");
  assert.equal(validateEmail("a@b").code, "EMAIL_INVALID");
  assert.equal(validateEmail("a@b.c").code, "EMAIL_INVALID");
  assert.equal(validateEmail("a b@example.com").code, "EMAIL_INVALID");
  assert.equal(validateEmail(`${"a".repeat(250)}@example.com`).code, "EMAIL_TOO_LONG");
});

test("a password must be long, not a classic and not the e-mail local part", () => {
  assert.equal(validatePassword("").code, "PASSWORD_REQUIRED");
  assert.equal(validatePassword("court-2026").code, "PASSWORD_TOO_SHORT");
  assert.equal(validatePassword("x".repeat(201)).code, "PASSWORD_TOO_LONG");
  assert.equal(validatePassword("motdepasse123").code, "PASSWORD_TOO_WEAK");
  assert.equal(validatePassword("MotDePasse123").code, "PASSWORD_TOO_WEAK");
  assert.equal(
    validatePassword("nour-nour-nour-2026", { email: "nour@example.com" }).code,
    "PASSWORD_CONTAINS_EMAIL",
  );
  assert.deepEqual(validatePassword("un-mot-de-passe-solide-2026", { email: "nour@example.com" }), {
    ok: true,
  });
});

test("a display name is optional, trimmed and bounded", () => {
  assert.deepEqual(validateDisplayName(""), { ok: true, name: "" });
  assert.deepEqual(validateDisplayName("  Nour   Dahka "), { ok: true, name: "Nour Dahka" });
  assert.equal(validateDisplayName("x".repeat(81)).code, "NAME_TOO_LONG");
  assert.equal(validateDisplayName(42).code, "NAME_INVALID");
});

test("an API key name is presentable or refused", () => {
  assert.deepEqual(validateApiKeyName(undefined), { ok: true, name: "Clé par défaut" });
  assert.deepEqual(validateApiKeyName("  Production  "), { ok: true, name: "Production" });
  assert.equal(validateApiKeyName("   ").code, "API_KEY_NAME_INVALID");
  assert.equal(validateApiKeyName("x".repeat(81)).code, "API_KEY_NAME_INVALID");
});

test("seats come from the plan catalogue, never from a request", () => {
  assert.equal(seatsForPlan("free"), 1);
  assert.equal(seatsForPlan("pro"), 1);
  assert.equal(seatsForPlan("business"), 5);
  assert.equal(seatsForPlan("enterprise"), null);
  assert.equal(seatsForPlan("inconnu"), 1);
  assert.equal(canAddSeat({ planId: "business", currentMembers: 4 }), true);
  assert.equal(canAddSeat({ planId: "business", currentMembers: 5 }), false);
  assert.equal(canAddSeat({ planId: "enterprise", currentMembers: 500 }), true);
  assert.equal(canAddSeat({ planId: "pro", currentMembers: 1 }), false);
});

test("expiries are deterministic and in the future", () => {
  const now = Date.parse("2026-12-31T12:00:00.000Z");
  assert.equal(sessionExpiry(now).toISOString(), "2027-01-30T12:00:00.000Z");
  assert.equal(invitationExpiry(now).toISOString(), "2027-01-07T12:00:00.000Z");
  assert.ok(sessionExpiry().getTime() > Date.now());
});
