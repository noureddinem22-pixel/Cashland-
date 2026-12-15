import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_API_BASE = "https://api.polar.sh";
const API_VERSION = "2026-10";
const REQUEST_TIMEOUT_MS = 8000;

export class PolarError extends Error {
  constructor(message, { status, type, code } = {}) {
    super(message);
    this.name = "PolarError";
    this.status = status;
    this.type = type;
    this.code = code;
  }
}

export function normalizeApiBase(value) {
  return (value || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
}

export async function polarRequest({
  path,
  method = "GET",
  body,
  token,
  apiBase,
  signal,
}) {
  if (!token) throw new PolarError("Polar is not configured");

  const response = await fetch(`${normalizeApiBase(apiBase)}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      "polar-version": API_VERSION,
      accept: "application/json",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new PolarError(
      typeof data?.detail === "string"
        ? data.detail
        : data?.error?.message || "Polar request failed",
      {
        status: response.status,
        type: data?.type,
        code: data?.code,
      }
    );
  }
  return data;
}

export function createCheckoutSession({
  token,
  productId,
  siteUrl,
  apiBase,
  signal,
  trialDays = 0,
  locale,
  metadata = {},
}) {
  return polarRequest({
    path: "/v1/checkouts/",
    method: "POST",
    token,
    apiBase,
    signal,
    body: {
      products: [productId],
      success_url: `${siteUrl}/api/billing/return?checkout_id={CHECKOUT_ID}`,
      return_url: `${siteUrl}/pricing`,
      allow_discount_codes: true,
      ...(locale ? { locale } : {}),
      ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
      ...(trialDays > 0
        ? { trial_interval: "day", trial_interval_count: trialDays }
        : {}),
    },
  });
}

export function retrieveCheckoutSession({
  token,
  checkoutId,
  apiBase,
  signal,
}) {
  return polarRequest({
    path: `/v1/checkouts/${encodeURIComponent(checkoutId)}`,
    token,
    apiBase,
    signal,
  });
}

export function retrieveSubscription({
  token,
  subscriptionId,
  apiBase,
  signal,
}) {
  return polarRequest({
    path: `/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
    token,
    apiBase,
    signal,
  });
}

export function createPortalSession({
  token,
  customerId,
  returnUrl,
  apiBase,
  signal,
}) {
  return polarRequest({
    path: "/v1/customer-sessions/",
    method: "POST",
    token,
    apiBase,
    signal,
    body: { customer_id: customerId, return_url: returnUrl },
  });
}

export function subscriptionPeriodEnd(subscription) {
  const end = Date.parse(subscription?.current_period_end || "");
  return Number.isFinite(end) && end > 0 ? end : 0;
}

export function isCheckoutPaid(checkout) {
  return checkout?.status === "succeeded";
}

export function checkoutSubscriptionId(checkout) {
  return typeof checkout?.subscription_id === "string"
    ? checkout.subscription_id
    : "";
}

export function checkoutCustomerId(checkout) {
  return typeof checkout?.customer_id === "string" ? checkout.customer_id : "";
}

export function subscriptionCustomerId(subscription) {
  if (typeof subscription?.customer_id === "string") {
    return subscription.customer_id;
  }
  return typeof subscription?.customer?.id === "string"
    ? subscription.customer.id
    : "";
}

function headerValue(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) || "";
  return headers[name] || headers[name.toLowerCase()] || "";
}

function decodeSecret(secret) {
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(raw, "base64");
  return key.length >= 16 ? key : null;
}

export function verifyWebhookSignature({
  rawBody,
  headers,
  secret,
  toleranceSeconds = 300,
  now = Date.now(),
}) {
  const id = headerValue(headers, "webhook-id");
  const timestamp = headerValue(headers, "webhook-timestamp");
  const signature = headerValue(headers, "webhook-signature");
  if (!id || !timestamp || !signature || !secret) return false;

  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return false;
  if (Math.abs(now / 1000 - seconds) > toleranceSeconds) return false;

  const key = decodeSecret(secret);
  if (!key) return false;

  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest("base64");

  return signature.split(" ").some((entry) => {
    const [version, value] = entry.split(",");
    if (version !== "v1" || !value) return false;
    const provided = Buffer.from(value);
    const wanted = Buffer.from(expected);
    return (
      provided.length === wanted.length && timingSafeEqual(provided, wanted)
    );
  });
}
