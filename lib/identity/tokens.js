// Bearer material for DAHKA OS: session tokens and API keys.
//
// Same rule as access recovery: the database stores a SHA-256 digest, never the
// token. A dump cannot be replayed. The API key keeps a clear prefix so a key
// can be found without scanning every row, and the full key is shown once.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_TOKEN_BYTES = 32;
export const API_KEY_PREFIX_BYTES = 6;
export const API_KEY_SECRET_BYTES = 32;
export const API_KEY_NAMESPACE = "dk_live";

const BASE64URL = /^[A-Za-z0-9_-]+$/;
const API_KEY_PATTERN = /^dk_live_([A-Za-z0-9_-]{8})_([A-Za-z0-9_-]{43})$/;
const PREFIX_PATTERN = /^[A-Za-z0-9_-]{8}$/;

function base64url(buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// SHA-256 on purpose: these are 256-bit CSPRNG tokens, not human passwords, so a
// slow KDF would only cost ~50 ms of CPU per API call and hand a DoS lever to an
// unauthenticated caller. Passwords use scrypt (lib/identity/password.js).
// CodeQL's js/insufficient-password-hash does not make that distinction; see
// docs/IDENTITE.md for the documented risk acceptance.
export function hashToken(token) {
  return createHash("sha256").update(String(token), "utf8").digest("hex");
}

export function createSessionToken() {
  const token = base64url(randomBytes(SESSION_TOKEN_BYTES));
  return { token, hash: hashToken(token) };
}

export function createApiKey() {
  const prefix = base64url(randomBytes(API_KEY_PREFIX_BYTES));
  const secret = base64url(randomBytes(API_KEY_SECRET_BYTES));
  const key = `${API_KEY_NAMESPACE}_${prefix}_${secret}`;
  return { key, prefix, hash: hashToken(key), last4: secret.slice(-4) };
}

export function parseApiKey(value) {
  const match = API_KEY_PATTERN.exec(typeof value === "string" ? value.trim() : "");
  if (!match) return null;
  return { prefix: match[1], secret: match[2] };
}

export function isApiKeyPrefix(value) {
  return typeof value === "string" && PREFIX_PATTERN.test(value);
}

// Extracts a presentable key from `Authorization: Bearer <key>` or from a
// dedicated header, so a server-to-server caller never has to fake a bearer.
export function extractApiKey(request) {
  const header = request?.headers?.get?.("authorization") || "";
  if (header.startsWith("Bearer ")) {
    const value = header.slice(7).trim();
    if (value.startsWith(`${API_KEY_NAMESPACE}_`)) return value;
  }
  const direct = request?.headers?.get?.("x-api-key") || "";
  return direct.trim();
}

export function safeEqualText(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

// Verifies a presented API key against the stored digest. The lookup already
// matched on prefix; this comparison is constant-time on the digest.
export function apiKeyMatches(presentedKey, storedHash) {
  if (typeof presentedKey !== "string" || typeof storedHash !== "string") return false;
  if (!BASE64URL.test(presentedKey.replace(/^dk_live_/, "").replace("_", "")))
    return false;
  return safeEqualText(hashToken(presentedKey), storedHash);
}
