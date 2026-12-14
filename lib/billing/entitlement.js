import { createHmac, timingSafeEqual } from "node:crypto";
import { readCookie, serializeCookie } from "../cookies.js";
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  ENTITLEMENT_COOKIE,
} from "./config.js";
import {
  getPlan,
  planFeatures,
  planLimits,
  PLAN_IDS,
} from "./plans.js";

const V1 = 1;
const V2 = 2;

function sign(body, secret) {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function accessUntil(payload) {
  return Math.max(
    finite(payload.currentPeriodEnd),
    finite(payload.graceUntil),
    finite(payload.trialEnd)
  );
}

export function signEntitlement(payload, secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("ENTITLEMENT_SECRET_TOO_SHORT");
  }
  const version = payload?.v === V2 ? V2 : V1;
  const body = Buffer.from(
    JSON.stringify({ ...payload, v: version })
  ).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

function normalizeEntitlement(payload) {
  const plan = payload.plan;
  return {
    ...payload,
    product: payload.product || "dahka-chat",
    features: planFeatures(plan),
    limits: planLimits(plan),
    seats:
      Number.isInteger(payload.seats) && payload.seats > 0
        ? payload.seats
        : getPlan(plan).limits.seats || 1,
    currency: payload.currency || "eur",
    country: payload.country || null,
    interval: payload.interval || null,
  };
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

  if (!payload || typeof payload.subscriptionId !== "string" || !payload.subscriptionId) {
    return null;
  }
  if (!ACTIVE_SUBSCRIPTION_STATUSES.has(payload.status)) return null;

  if (payload.v === V1) {
    if (payload.plan !== "pro") return null;
    if (finite(payload.currentPeriodEnd) <= now) return null;
    return normalizeEntitlement(payload);
  }

  if (payload.v === V2) {
    if (!PLAN_IDS.includes(payload.plan)) return null;
    if (accessUntil(payload) <= now) return null;
    if (
      payload.status === "past_due" &&
      finite(payload.graceUntil) > 0 &&
      finite(payload.graceUntil) <= now
    ) {
      return null;
    }
    return normalizeEntitlement(payload);
  }

  return null;
}

export function getEntitlement(request, secret, now = Date.now()) {
  const token = readCookie(request, ENTITLEMENT_COOKIE);
  return token ? verifyEntitlement(token, secret, now) : null;
}

export function entitlementCookie(payload, secret, now = Date.now()) {
  const token = signEntitlement(payload, secret);
  const seconds = Math.max(
    60,
    Math.ceil((accessUntil(payload) - now) / 1000) + 86400
  );
  return serializeCookie(ENTITLEMENT_COOKIE, token, { maxAge: seconds });
}

export function clearEntitlementCookie() {
  return serializeCookie(ENTITLEMENT_COOKIE, "", { maxAge: 0 });
}

export function isEntitlementActive(entitlement, now = Date.now()) {
  if (!entitlement || entitlement.plan === "free") return false;
  return (
    ACTIVE_SUBSCRIPTION_STATUSES.has(entitlement.status) &&
    accessUntil(entitlement) > now
  );
}

export function hasFeature(entitlement, feature) {
  if (!entitlement) return false;
  return (
    entitlement.features?.[feature] ??
    planFeatures(entitlement.plan)?.[feature] ??
    false
  );
}

export function getLimit(entitlement, limit) {
  if (!entitlement) return 0;
  return entitlement.limits?.[limit] ?? planLimits(entitlement.plan)?.[limit] ?? 0;
}
