import { sanitizeAttribution } from "../attribution.js";
import { consentToMetadata } from "../legal/consent.js";

const STRIPE_CHECKOUT_LOCALES = new Set([
  "bg",
  "cs",
  "da",
  "de",
  "el",
  "en",
  "es",
  "et",
  "fi",
  "fil",
  "fr",
  "hr",
  "hu",
  "id",
  "it",
  "ja",
  "ko",
  "lt",
  "lv",
  "ms",
  "mt",
  "nb",
  "nl",
  "pl",
  "pt",
  "ro",
  "ru",
  "sk",
  "sl",
  "sv",
  "th",
  "tr",
  "vi",
  "zh",
]);

export class StripeError extends Error {
  constructor(message, { status, type, code } = {}) {
    super(message);
    this.name = "StripeError";
    this.status = status;
    this.type = type;
    this.code = code;
  }
}

export function encodeParams(params, prefix = "", out = new URLSearchParams()) {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) {
      value.forEach((item, index) => encodeParams({ [index]: item }, name, out));
    } else if (typeof value === "object") {
      encodeParams(value, name, out);
    } else {
      out.append(name, String(value));
    }
  }
  return out;
}

export async function stripeRequest({
  path,
  method = "POST",
  params,
  secretKey,
  idempotencyKey,
  signal,
}) {
  if (!secretKey) throw new StripeError("Stripe is not configured");

  const headers = {
    authorization: `Bearer ${secretKey}`,
    "content-type": "application/x-www-form-urlencoded",
  };
  if (idempotencyKey) headers["idempotency-key"] = idempotencyKey;

  const response = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers,
    body: params ? encodeParams(params).toString() : undefined,
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new StripeError(data?.error?.message || "Stripe request failed", {
      status: response.status,
      type: data?.error?.type,
      code: data?.error?.code,
    });
  }
  return data;
}

export function createCheckoutSession({
  secretKey,
  priceId,
  interval,
  siteUrl,
  automaticTax,
  signal,
  plan = "pro",
  currency = "eur",
  country = null,
  product = "dahka-chat",
  trialDays = 0,
  taxIdCollection = true,
  billingAddressCollection = "required",
  locale = "auto",
  attribution = {},
  legalConsent = null,
}) {
  const rawBase = String(locale).split(/[-_]/)[0].toLowerCase();
  const emailLocale = ["fr", "en", "ar"].includes(rawBase) ? rawBase : "fr";
  const checkoutLocale = STRIPE_CHECKOUT_LOCALES.has(rawBase)
    ? rawBase
    : "auto";
  const metadata = {
    interval,
    plan,
    currency,
    country,
    product,
    locale: emailLocale,
    ...sanitizeAttribution(attribution),
    ...consentToMetadata(legalConsent),
  };
  return stripeRequest({
    path: "/v1/checkout/sessions",
    params: {
      mode: "subscription",
      locale: checkoutLocale,
      allow_promotion_codes: true,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${siteUrl}/api/billing/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/pricing?checkout=canceled`,
      metadata,
      subscription_data: {
        metadata,
        ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
      },
      ...(automaticTax ? { automatic_tax: { enabled: true } } : {}),
      ...(taxIdCollection
        ? { tax_id_collection: { enabled: true } }
        : {}),
      ...(billingAddressCollection
        ? { billing_address_collection: billingAddressCollection }
        : {}),
    },
    secretKey,
    signal,
  });
}

export function retrieveCheckoutSession({ secretKey, sessionId, signal }) {
  return stripeRequest({
    path: `/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`,
    method: "GET",
    secretKey,
    signal,
  });
}

export function createPortalSession({
  secretKey,
  customerId,
  returnUrl,
  signal,
}) {
  return stripeRequest({
    path: "/v1/billing_portal/sessions",
    method: "POST",
    params: { customer: customerId, return_url: returnUrl },
    secretKey,
    signal,
  });
}

export function retrieveSubscription({ secretKey, subscriptionId, signal }) {
  return stripeRequest({
    path: `/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
    method: "GET",
    secretKey,
    signal,
  });
}

export function retrieveCustomer({ secretKey, customerId, signal }) {
  return stripeRequest({
    path: `/v1/customers/${encodeURIComponent(customerId)}`,
    method: "GET",
    secretKey,
    signal,
  });
}

export function listInvoices({
  secretKey,
  customerId,
  limit = 12,
  signal,
}) {
  const parsed = Number.parseInt(limit, 10);
  const safeLimit = Number.isFinite(parsed)
    ? Math.min(100, Math.max(1, parsed))
    : 12;
  return stripeRequest({
    path: `/v1/invoices?customer=${encodeURIComponent(customerId)}&limit=${safeLimit}`,
    method: "GET",
    secretKey,
    signal,
  });
}

export function subscriptionPeriodEnd(subscription) {
  const direct = Number(subscription?.current_period_end);
  if (Number.isFinite(direct) && direct > 0) return direct * 1000;
  const item = subscription?.items?.data?.[0];
  const itemEnd = Number(item?.current_period_end);
  return Number.isFinite(itemEnd) && itemEnd > 0 ? itemEnd * 1000 : 0;
}

export function subscriptionCustomerId(subscription) {
  if (typeof subscription?.customer === "string") return subscription.customer;
  return typeof subscription?.customer?.id === "string"
    ? subscription.customer.id
    : "";
}
