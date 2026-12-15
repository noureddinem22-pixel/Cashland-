import { getBillingConfig } from "../billing/config.js";
import { retrieveCustomer } from "../billing/stripe.js";
import { getSiteUrl } from "../site.js";
import { getEmailConfig } from "./config.js";
import { normalizeEmailLocale, renderEmail } from "./messages.js";

const DELIVERY_TIMEOUT_MS = 3000;

function text(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function metadataOf(object) {
  return object?.metadata && typeof object.metadata === "object"
    ? object.metadata
    : {};
}

function dateLabel(value, locale) {
  if (value === null || value === undefined || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const tag = locale === "ar" ? "ar" : locale === "en" ? "en-GB" : "fr-FR";
  try {
    return new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function buildPayload({ to, template, locale, data, emailConfig, billingConfig, env }) {
  const siteUrl = (billingConfig?.siteUrl || getSiteUrl(env)).replace(/\/+$/, "");
  const rendered = renderEmail({
    template,
    locale,
    data: {
      ...data,
      pricingUrl: `${siteUrl}/pricing`,
      salesEmail:
        billingConfig?.salesEmail || emailConfig.replyTo || emailConfig.from || "",
    },
  });
  if (!rendered) return null;
  return {
    to,
    from: emailConfig.from,
    ...(emailConfig.replyTo ? { replyTo: emailConfig.replyTo } : {}),
    subject: rendered.subject,
    text: rendered.text,
    template: rendered.template,
    locale: rendered.locale,
    metadata: {
      plan: data?.plan || "pro",
      interval: data?.interval || null,
      currency: data?.currency || null,
    },
  };
}

export async function buildStripeNotification({
  event,
  mapped,
  billingConfig,
  emailConfig,
  env = process.env,
}) {
  const object = event?.data?.object || {};
  const metadata = metadataOf(object);
  const locale = normalizeEmailLocale(metadata.locale);
  let to = text(
    object.customer_details?.email,
    object.customer_email,
    metadata.email,
    mapped?.email,
  );

  if (
    !to &&
    mapped?.customerId &&
    billingConfig?.secretKey &&
    ["customer.subscription.trial_will_end", "customer.subscription.deleted"].includes(
      event?.type,
    )
  ) {
    try {
      const customer = await retrieveCustomer({
        secretKey: billingConfig.secretKey,
        customerId: mapped.customerId,
        signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
      });
      to = text(customer?.email);
    } catch {
      // A missing customer lookup must never turn a valid webhook into a retry loop.
    }
  }

  if (!to) return null;

  const paymentStatus = String(object.payment_status || "").toLowerCase();
  if (
    mapped?.action === "checkout_completed" &&
    paymentStatus &&
    !["paid", "no_payment_required"].includes(paymentStatus)
  ) {
    return null;
  }

  switch (mapped?.action) {
    case "checkout_completed":
      return buildPayload({
        to,
        template: "welcome",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: {
          plan: mapped.plan,
          interval: mapped.interval,
          currency: mapped.currency,
        },
      });

    case "payment_failed":
      return buildPayload({
        to,
        template: "payment_failed",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: {
          graceDays: Math.max(0, Number(billingConfig?.graceDays) || 0),
          nextAttempt: mapped.nextPaymentAttempt
            ? dateLabel(mapped.nextPaymentAttempt * 1000, locale)
            : "",
        },
      });

    case "trial_will_end":
      return buildPayload({
        to,
        template: "trial_ending",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: { trialEnd: dateLabel(mapped.trialEnd, locale) },
      });

    case "subscription_deleted":
      return buildPayload({
        to,
        template: "winback",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: {},
      });

    default:
      return null;
  }
}

export function buildPolarNotification({
  event,
  billingConfig,
  emailConfig,
  env = process.env,
}) {
  const data = event?.data && typeof event.data === "object" ? event.data : {};
  const metadata = metadataOf(data);
  const locale = normalizeEmailLocale(
    metadata.locale || data.customer?.locale || data.customer?.language,
  );
  const to = text(
    data.customer?.email,
    data.customer_email,
    data.user?.email,
    data.order?.customer?.email,
  );
  if (!to) return null;

  switch (event?.type) {
    case "order.paid": {
      const renewal = [
        "subscription_cycle",
        "subscription_update",
        "subscription_meter_cycle",
      ].includes(data.billing_reason);
      if (renewal) return null;
      return buildPayload({
        to,
        template: "welcome",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: { plan: "pro" },
      });
    }

    case "subscription.past_due":
    case "subscription.unpaid":
      return buildPayload({
        to,
        template: "payment_failed",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: {
          graceDays: Math.max(0, Number(billingConfig?.graceDays) || 0),
          nextAttempt: "",
        },
      });

    case "subscription.revoked":
      return buildPayload({
        to,
        template: "winback",
        locale,
        emailConfig,
        billingConfig,
        env,
        data: {},
      });

    default:
      return null;
  }
}

export async function sendEmail({
  payload,
  config,
  fetchImpl = globalThis.fetch,
}) {
  if (!config?.configured || !payload) {
    return { status: "skipped", reason: "not_configured" };
  }
  try {
    const response = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(config.token ? { authorization: `Bearer ${config.token}` } : {}),
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error("billing email delivery failed", { status: response.status });
      return { status: "failed", reason: "delivery_failed" };
    }
    return { status: "sent" };
  } catch {
    console.error("billing email delivery error");
    return { status: "failed", reason: "delivery_failed" };
  }
}

export async function notifyStripeEvent({
  event,
  mapped,
  env = process.env,
  billingConfig = getBillingConfig(env),
  emailConfig = getEmailConfig(env),
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!emailConfig.configured) {
    return { status: "skipped", reason: "not_configured" };
  }
  try {
    const payload = await buildStripeNotification({
      event,
      mapped,
      billingConfig,
      emailConfig,
      env,
    });
    if (!payload) return { status: "skipped", reason: "no_recipient" };
    return await sendEmail({ payload, config: emailConfig, fetchImpl });
  } catch {
    return { status: "failed", reason: "builder_error" };
  }
}

export async function notifyPolarEvent({
  event,
  env = process.env,
  billingConfig = getBillingConfig(env),
  emailConfig = getEmailConfig(env),
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!emailConfig.configured) {
    return { status: "skipped", reason: "not_configured" };
  }
  try {
    const payload = buildPolarNotification({
      event,
      billingConfig,
      emailConfig,
      env,
    });
    if (!payload) return { status: "skipped", reason: "no_recipient" };
    return await sendEmail({ payload, config: emailConfig, fetchImpl });
  } catch {
    return { status: "failed", reason: "builder_error" };
  }
}
