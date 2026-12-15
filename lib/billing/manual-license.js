import { randomUUID } from "node:crypto";
import { signLicense, verifyLicense } from "./license.js";
import { PLAN_IDS } from "./plans.js";

const PREFIX = "manual:";
const DAY_MS = 86_400_000;
const MAX_DAYS = 3650;

export function issueManualLicense({
  plan = "pro",
  days = 365,
  secret,
  now = Date.now(),
  nonce = randomUUID(),
} = {}) {
  if (!PLAN_IDS.includes(plan) || plan === "free") {
    throw new Error("INVALID_PLAN");
  }
  const duration = Number(days);
  if (!Number.isInteger(duration) || duration < 1 || duration > MAX_DAYS) {
    throw new Error("INVALID_DAYS");
  }
  if (typeof nonce !== "string" || nonce.length < 8 || nonce.length > 64) {
    throw new Error("INVALID_NONCE");
  }
  const expiresAt = now + duration * DAY_MS;
  const subscriptionId = `${PREFIX}${plan}:${expiresAt}:${nonce}`;
  return {
    license: signLicense({ subscriptionId }, secret),
    subscriptionId,
    plan,
    expiresAt,
  };
}

export function parseManualLicense(subscriptionId, now = Date.now()) {
  if (typeof subscriptionId !== "string" || !subscriptionId.startsWith(PREFIX)) {
    return null;
  }
  const parts = subscriptionId.slice(PREFIX.length).split(":");
  if (parts.length !== 3) return null;
  const [plan, rawExpiry, nonce] = parts;
  if (!PLAN_IDS.includes(plan) || plan === "free") return null;
  if (!/^\d+$/.test(rawExpiry)) return null;
  const expiresAt = Number(rawExpiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;
  if (typeof nonce !== "string" || nonce.length < 8 || nonce.length > 64) {
    return null;
  }
  return { plan, expiresAt, nonce };
}

export function verifyManualLicense(token, secret, now = Date.now()) {
  const decoded = verifyLicense(token, secret);
  return decoded ? parseManualLicense(decoded.subscriptionId, now) : null;
}
