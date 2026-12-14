import { ACTIVE_SUBSCRIPTION_STATUSES } from "./config.js";
import { getPlan, planFeatures, planLimits } from "./plans.js";
import { subscriptionPeriodEnd } from "./stripe.js";

const DAY_MS = 86_400_000;

function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function graceDeadline(now, graceDays) {
  return now + Math.max(0, finite(graceDays)) * DAY_MS;
}

export function deriveEntitlement({
  subscription,
  plan = "pro",
  product = "dahka-chat",
  interval,
  currency,
  country,
  seats,
  now = Date.now(),
  graceDays = 3,
} = {}) {
  const status = subscription?.status || "inactive";
  const currentPeriodEnd = subscriptionPeriodEnd(subscription);
  const trialEnd =
    finite(subscription?.trial_end) > 0
      ? finite(subscription.trial_end) * 1000
      : null;
  const graceUntil =
    status === "past_due"
      ? Math.max(currentPeriodEnd, graceDeadline(now, graceDays))
      : null;
  const accessUntil = Math.max(
    currentPeriodEnd,
    graceUntil || 0,
    trialEnd || 0
  );
  const active =
    ACTIVE_SUBSCRIPTION_STATUSES.has(status) && accessUntil > now;
  const effectivePlan = active ? plan : "free";
  const metadata = subscription?.metadata || {};
  const metadataSeats = Number.parseInt(metadata.seats || "", 10);

  return {
    v: 2,
    product,
    plan: effectivePlan,
    status,
    subscriptionId: subscription?.id || "",
    customerId:
      typeof subscription?.customer === "string"
        ? subscription.customer
        : subscription?.customer?.id || "",
    currentPeriodEnd,
    trialEnd,
    graceUntil,
    cancelAtPeriodEnd: Boolean(subscription?.cancel_at_period_end),
    interval: interval || metadata.interval || null,
    currency: currency || subscription?.currency || metadata.currency || "eur",
    country: country || metadata.country || null,
    seats:
      Number.isInteger(seats) && seats > 0
        ? seats
        : Number.isInteger(metadataSeats) && metadataSeats > 0
          ? metadataSeats
          : getPlan(effectivePlan).limits.seats || 1,
    features: planFeatures(effectivePlan),
    limits: planLimits(effectivePlan),
  };
}

export function dunningStage({ subscription, now = Date.now(), graceDays = 3 } = {}) {
  const status = subscription?.status;
  if (status === "active" || status === "trialing") return "ok";
  if (status === "past_due") {
    const currentPeriodEnd = subscriptionPeriodEnd(subscription);
    return Math.max(currentPeriodEnd, graceDeadline(now, graceDays)) > now
      ? "grace"
      : "expired";
  }
  return "expired";
}

export function refundImpact({ chargeAmount, refundAmount } = {}) {
  const charge = finite(chargeAmount);
  const refund = finite(refundAmount);
  if (charge <= 0 || refund <= 0) return { action: "none", full: false };
  if (refund >= charge) return { action: "revoke", full: true };
  return { action: "partial", full: false };
}

export function nextBillingDate(subscription) {
  const periodEnd = subscriptionPeriodEnd(subscription);
  return periodEnd > 0 ? new Date(periodEnd).toISOString() : null;
}

export function trialDaysRemaining(subscription, now = Date.now()) {
  const trialEnd = finite(subscription?.trial_end) * 1000;
  if (trialEnd <= now) return 0;
  return Math.ceil((trialEnd - now) / DAY_MS);
}
