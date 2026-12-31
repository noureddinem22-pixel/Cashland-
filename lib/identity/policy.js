// Validation and limits for DAHKA OS identity. Pure: no I/O, no environment
// read except when a caller passes one.

import { planLimits } from "../billing/plans.js";

export const SESSION_TTL_DAYS = 30;
export const INVITATION_TTL_DAYS = 7;
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 200;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_NAME_LENGTH = 80;
export const MAX_API_KEYS_PER_ACCOUNT = 10;

// Deliberately small and short: this is a floor, not a password dictionary.
const WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "motdepasse",
  "motdepasse123",
  "azertyuiop",
  "qwertyuiop",
  "123456789012",
  "000000000000",
  "dahka",
  "dahkachatbot",
  "administrateur",
  "administrator",
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/;

export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return { ok: false, code: "EMAIL_REQUIRED" };
  if (email.length > MAX_EMAIL_LENGTH) return { ok: false, code: "EMAIL_TOO_LONG" };
  if (!EMAIL_PATTERN.test(email)) return { ok: false, code: "EMAIL_INVALID" };
  return { ok: true, email };
}

export function validatePassword(value, { email = "" } = {}) {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, code: "PASSWORD_REQUIRED" };
  }
  if (value.length < MIN_PASSWORD_LENGTH) return { ok: false, code: "PASSWORD_TOO_SHORT" };
  if (value.length > MAX_PASSWORD_LENGTH) return { ok: false, code: "PASSWORD_TOO_LONG" };
  const lowered = value.toLowerCase();
  if (WEAK_PASSWORDS.has(lowered)) return { ok: false, code: "PASSWORD_TOO_WEAK" };
  const localPart = normalizeEmail(email).split("@")[0];
  if (localPart && localPart.length >= 3 && lowered.includes(localPart)) {
    return { ok: false, code: "PASSWORD_CONTAINS_EMAIL" };
  }
  return { ok: true };
}

export function validateDisplayName(value) {
  if (value === undefined || value === null || value === "") return { ok: true, name: "" };
  if (typeof value !== "string") return { ok: false, code: "NAME_INVALID" };
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length > MAX_NAME_LENGTH) return { ok: false, code: "NAME_TOO_LONG" };
  return { ok: true, name };
}

export function validateApiKeyName(value) {
  if (value === undefined || value === null || value === "") return { ok: true, name: "Clé par défaut" };
  if (typeof value !== "string") return { ok: false, code: "API_KEY_NAME_INVALID" };
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    return { ok: false, code: "API_KEY_NAME_INVALID" };
  }
  return { ok: true, name };
}

// Seats come from the plan catalogue, never from a request value.
export function seatsForPlan(planId) {
  const seats = planLimits(planId).seats;
  return seats === null ? null : Number(seats);
}

export function canAddSeat({ planId, currentMembers }) {
  const seats = seatsForPlan(planId);
  if (seats === null) return true;
  return Number(currentMembers) < seats;
}

export function sessionExpiry(now = Date.now()) {
  return new Date(now + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

export function invitationExpiry(now = Date.now()) {
  return new Date(now + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
}
