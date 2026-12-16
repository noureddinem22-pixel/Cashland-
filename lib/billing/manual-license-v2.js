import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign,
  verify,
} from "node:crypto";
import { PLAN_IDS } from "./plans.js";

const PREFIX = "DAHKA2-";
const VERSION = 2;
const DAY_MS = 86_400_000;
const MAX_DAYS = 3650;

function toPublicKey(value) {
  const text = String(value || "").trim();
  if (!text) throw new Error("MISSING_PUBLIC_KEY");
  if (text.includes("BEGIN PUBLIC KEY")) return createPublicKey(text);
  return createPublicKey({
    key: Buffer.from(text, "base64url"),
    format: "der",
    type: "spki",
  });
}

function toPrivateKey(value) {
  const text = String(value || "").trim();
  if (!text) throw new Error("MISSING_PRIVATE_KEY");
  if (text.includes("BEGIN PRIVATE KEY")) return createPrivateKey(text);
  return createPrivateKey({
    key: Buffer.from(text, "base64url"),
    format: "der",
    type: "pkcs8",
  });
}

function subscriptionId(plan, expiresAt, nonce) {
  return `manual2:${plan}:${expiresAt}:${nonce}`;
}

export function generateManualKeyPair() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return {
    publicKey: publicKey
      .export({ type: "spki", format: "der" })
      .toString("base64url"),
    privateKey: privateKey
      .export({ type: "pkcs8", format: "der" })
      .toString("base64url"),
  };
}

export function isValidManualPublicKey(value) {
  try {
    toPublicKey(value);
    return true;
  } catch {
    return false;
  }
}

export function issueManualLicenseV2({
  plan = "pro",
  days = 365,
  privateKey,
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
  const body = Buffer.from(
    JSON.stringify({ v: VERSION, p: plan, e: expiresAt, n: nonce })
  ).toString("base64url");
  const signature = sign(
    null,
    Buffer.from(body),
    toPrivateKey(privateKey)
  ).toString("base64url");

  return {
    license: `${PREFIX}${body}.${signature}`,
    subscriptionId: subscriptionId(plan, expiresAt, nonce),
    plan,
    expiresAt,
  };
}

export function verifyManualLicenseV2(token, publicKey, now = Date.now()) {
  if (typeof token !== "string" || !token.startsWith(PREFIX)) return null;

  const raw = token.slice(PREFIX.length);
  const dot = raw.lastIndexOf(".");
  if (dot <= 0 || dot === raw.length - 1) return null;

  const body = raw.slice(0, dot);
  let valid = false;
  try {
    valid = verify(
      null,
      Buffer.from(body),
      toPublicKey(publicKey),
      Buffer.from(raw.slice(dot + 1), "base64url")
    );
  } catch {
    return null;
  }
  if (!valid) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || payload.v !== VERSION) return null;
  if (!PLAN_IDS.includes(payload.p) || payload.p === "free") return null;
  if (!Number.isSafeInteger(payload.e) || payload.e <= now) return null;
  if (
    typeof payload.n !== "string" ||
    payload.n.length < 8 ||
    payload.n.length > 64
  ) {
    return null;
  }

  return {
    plan: payload.p,
    expiresAt: payload.e,
    nonce: payload.n,
    subscriptionId: subscriptionId(payload.p, payload.e, payload.n),
  };
}
