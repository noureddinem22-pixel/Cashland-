import { createHmac, timingSafeEqual } from "node:crypto";
import { deriveEntitlement } from "./lifecycle.js";

const DAY_MS = 86_400_000;
const DEFAULT_TOLERANCE_SECONDS = 300;

function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function verifyStripeSignature({
  payload,
  signatureHeader,
  secret,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
  now = Date.now(),
} = {}) {
  if (
    typeof payload !== "string" ||
    typeof signatureHeader !== "string" ||
    typeof secret !== "string" ||
    !secret
  ) {
    return { valid: false, reason: "malformed" };
  }

  let timestamp = null;
  const signatures = [];
  for (const part of signatureHeader.split(",")) {
    const [key, value] = part.trim().split("=");
    if (key === "t" && /^\d+$/.test(value || "")) timestamp = value;
    if (key === "v1" && value) signatures.push(value);
  }
  if (!timestamp || signatures.length === 0) {
    return { valid: false, reason: "malformed" };
  }

  if (Math.abs(now / 1000 - Number(timestamp)) > toleranceSeconds) {
    return { valid: false, reason: "expired" };
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);
  for (const signature of signatures) {
    const provided = Buffer.from(signature);
    if (
      provided.length === expectedBuffer.length &&
      timingSafeEqual(provided, expectedBuffer)
    ) {
      return { valid: true, timestamp: Number(timestamp) };
    }
  }
  return { valid: false, reason: "mismatch" };
}

export function parseStripeEvent(payload) {
  let event;
  try {
    event = JSON.parse(payload);
  } catch {
    return null;
  }
  if (
    !event ||
    typeof event.id !== "string" ||
    !event.id ||
    typeof event.type !== "string" ||
    !event.type ||
    !event.data ||
    typeof event.data.object !== "object" ||
    !event.data.object
  ) {
    return null;
  }
  return event;
}

function metadataOf(object) {
  return object?.metadata && typeof object.metadata === "object" ? object.metadata : {};
}

function customerIdOf(object) {
  return typeof object?.customer === "string"
    ? object.customer
    : object?.customer?.id || null;
}

function subscriptionEntitlement(object, now, graceDays) {
  const metadata = metadataOf(object);
  const seats = Number.parseInt(metadata.seats || "", 10);
  return deriveEntitlement({
    subscription: object,
    plan: metadata.plan || "pro",
    product: metadata.product || "dahka-chat",
    interval: metadata.interval,
    currency: object.currency,
    country: metadata.country,
    seats: Number.isInteger(seats) && seats > 0 ? seats : undefined,
    now,
    graceDays,
  });
}

export function mapStripeEvent(event, { now = Date.now(), graceDays = 3 } = {}) {
  const object = event?.data?.object || {};
  const metadata = metadataOf(object);

  switch (event?.type) {
    case "checkout.session.completed":
      return {
        action: "checkout_completed",
        sessionId: object.id || null,
        customerId:
          typeof object.customer === "string"
            ? object.customer
            : object.customer?.id || null,
        subscriptionId:
          typeof object.subscription === "string"
            ? object.subscription
            : object.subscription?.id || null,
        plan: metadata.plan || "pro",
        interval: metadata.interval || null,
        currency: metadata.currency || null,
        country: metadata.country || null,
        product: metadata.product || "dahka-chat",
      };

    case "customer.subscription.created":
    case "customer.subscription.updated":
      return {
        action: "subscription_updated",
        subscriptionId: object.id || null,
        entitlement: subscriptionEntitlement(object, now, graceDays),
      };

    case "customer.subscription.deleted":
      return {
        action: "subscription_deleted",
        subscriptionId: object.id || null,
        customerId: customerIdOf(object),
        entitlement: subscriptionEntitlement(
          { ...object, status: "canceled" },
          now,
          graceDays,
        ),
      };

    case "customer.subscription.paused":
      return {
        action: "subscription_paused",
        subscriptionId: object.id || null,
        entitlement: subscriptionEntitlement(
          { ...object, status: "paused" },
          now,
          graceDays,
        ),
      };

    case "invoice.paid":
      return {
        action: "invoice_paid",
        invoiceId: object.id || null,
        subscriptionId:
          typeof object.subscription === "string"
            ? object.subscription
            : object.subscription?.id || null,
        customerId:
          typeof object.customer === "string"
            ? object.customer
            : object.customer?.id || null,
        email: object.customer_email || object.customer?.email || metadata.email || null,
        amountPaid: finite(object.amount_paid),
        amountDue: finite(object.amount_due),
        currency: object.currency || null,
        periodEnd: finite(object.period_end),
        status: object.status || null,
      };

    case "invoice.payment_failed":
      return {
        action: "payment_failed",
        invoiceId: object.id || null,
        subscriptionId:
          typeof object.subscription === "string"
            ? object.subscription
            : object.subscription?.id || null,
        customerId:
          typeof object.customer === "string"
            ? object.customer
            : object.customer?.id || null,
        email: object.customer_email || object.customer?.email || metadata.email || null,
        amountDue: finite(object.amount_due),
        currency: object.currency || null,
        attemptCount: finite(object.attempt_count),
        nextPaymentAttempt: finite(object.next_payment_attempt),
        graceUntil: now + Math.max(0, finite(graceDays)) * DAY_MS,
      };

    case "charge.refunded": {
      const amount = finite(object.amount);
      const amountRefunded = finite(object.amount_refunded);
      return {
        action: "charge_refunded",
        chargeId: object.id || null,
        customerId: customerIdOf(object),
        amount,
        amountRefunded,
        currency: object.currency || null,
        fullRefund: amount > 0 && amountRefunded >= amount,
      };
    }

    case "checkout.session.expired":
      return {
        action: "checkout_expired",
        sessionId: object.id || null,
        customerId:
          typeof object.customer === "string"
            ? object.customer
            : object.customer?.id || null,
        plan: metadata.plan || "pro",
        interval: metadata.interval || null,
        currency: metadata.currency || object.currency || null,
      };

    case "payment_intent.succeeded":
      return {
        action: "payment_succeeded",
        paymentIntentId: object.id || null,
        customerId: customerIdOf(object),
        amount: finite(object.amount_received ?? object.amount),
        currency: object.currency || null,
        plan: metadata.plan || null,
        interval: metadata.interval || null,
      };

    case "payment_intent.payment_failed":
      return {
        action: "payment_intent_failed",
        paymentIntentId: object.id || null,
        customerId: customerIdOf(object),
        amount: finite(object.amount),
        currency: object.currency || null,
        declineCode: object.last_payment_error?.decline_code || null,
      };

    case "invoice.payment_action_required":
      return {
        action: "payment_action_required",
        invoiceId: object.id || null,
        customerId: customerIdOf(object),
        amountDue: finite(object.amount_due),
        currency: object.currency || null,
      };

    case "customer.subscription.trial_will_end":
      return {
        action: "trial_will_end",
        subscriptionId: object.id || null,
        customerId: customerIdOf(object),
        trialEnd: finite(object.trial_end) * 1000,
      };

    default:
      return { action: "ignored", type: event?.type || null };
  }
}

export function verifyAndMapWebhook({
  payload,
  signatureHeader,
  secret,
  now = Date.now(),
  graceDays = 3,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
} = {}) {
  const verification = verifyStripeSignature({
    payload,
    signatureHeader,
    secret,
    now,
    toleranceSeconds,
  });
  if (!verification.valid) {
    return { ok: false, code: "INVALID_SIGNATURE", reason: verification.reason };
  }

  const event = parseStripeEvent(payload);
  if (!event) return { ok: false, code: "INVALID_PAYLOAD" };

  return {
    ok: true,
    event,
    result: mapStripeEvent(event, { now, graceDays }),
  };
}
