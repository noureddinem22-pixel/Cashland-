import { createHmac, timingSafeEqual } from "node:crypto";
import { readCookie, serializeCookie } from "../cookies.js";
import { ENTITLEMENT_COOKIE } from "./config.js";

const VERSION = 1;
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

function sign(body, secret) {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function signEntitlement(payload, secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("ENTITLEMENT_SECRET_TOO_SHORT");
  }
  const body = Buffer.from(
    JSON.stringify({ v: VERSION, ...payload })
  ).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyEntitlement(token, secret, now = Date.now()) {
  if (
    typeof token !== "string" ||
    typeof secret !== "string" ||
    secret.length < 32
  ) {
    return null;
  }
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;

  const body = token.slice(0, dot);
  const provided = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(body, secret));
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (!payload || payload.v !== VERSION || payload.plan !== "pro") return null;
  if (typeof payload.subscriptionId !== "string" || !payload.subscriptionId) {
    return null;
  }
  if (!Number.isFinite(payload.currentPeriodEnd) || payload.currentPeriodEnd <= now) {
    return null;
  }
  if (!ACTIVE_STATUSES.has(payload.status)) return null;
  return payload;
}

export function getEntitlement(request, secret, now = Date.now()) {
  const token = readCookie(request, ENTITLEMENT_COOKIE);
  return token ? verifyEntitlement(token, secret, now) : null;
}

export function entitlementCookie(payload, secret, now = Date.now()) {
  const token = signEntitlement(payload, secret);
  const seconds = Math.max(
    60,
    Math.ceil((payload.currentPeriodEnd - now) / 1000) + 86400
  );
  return serializeCookie(ENTITLEMENT_COOKIE, token, { maxAge: seconds });
}

export function clearEntitlementCookie() {
  return serializeCookie(ENTITLEMENT_COOKIE, "", { maxAge: 0 });
}
