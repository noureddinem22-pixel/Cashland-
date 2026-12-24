import { sanitizeAttribution } from "../attribution.js";
import { consentToMetadata } from "../legal/consent.js";
import * as polar from "./polar.js";
import * as stripe from "./stripe.js";

function baseLocale(value) {
  const base = String(value || "")
    .split(/[-_]/)[0]
    .toLowerCase();
  return ["fr", "en", "ar"].includes(base) ? base : "fr";
}

export function getBillingProvider(config) {
  if (config.provider === "polar") {
    return {
      name: "polar",
      createCheckoutSession: ({
        priceId,
        siteUrl,
        signal,
        trialDays = 0,
        attribution = {},
        locale = "fr",
        plan = "pro",
        interval,
        currency,
        country,
        product = "dahka-chat",
        legalConsent = null,
      }) =>
        polar.createCheckoutSession({
          token: config.polarToken,
          productId: priceId,
          siteUrl,
          apiBase: config.polarApiBase,
          signal,
          trialDays,
          locale,
          metadata: {
            plan,
            interval,
            currency,
            country,
            product,
            locale: baseLocale(locale),
            ...sanitizeAttribution(attribution),
            ...consentToMetadata(legalConsent),
          },
        }),
      retrieveCheckoutSession: ({ sessionId, signal }) =>
        polar.retrieveCheckoutSession({
          token: config.polarToken,
          checkoutId: sessionId,
          apiBase: config.polarApiBase,
          signal,
        }),
      retrieveSubscription: ({ subscriptionId, signal }) =>
        polar.retrieveSubscription({
          token: config.polarToken,
          subscriptionId,
          apiBase: config.polarApiBase,
          signal,
        }),
      subscriptionPeriodEnd: polar.subscriptionPeriodEnd,
      subscriptionCustomerId: polar.subscriptionCustomerId,
      createPortalSession: async ({ customerId, returnUrl, signal }) => {
        const session = await polar.createPortalSession({
          token: config.polarToken,
          customerId,
          returnUrl,
          apiBase: config.polarApiBase,
          signal,
        });
        return { url: session?.customer_portal_url || "" };
      },
      isCheckoutPaid: polar.isCheckoutPaid,
      checkoutSubscriptionId: polar.checkoutSubscriptionId,
      checkoutCustomerId: polar.checkoutCustomerId,
      checkoutIdFromRequest: (url) => url.searchParams.get("checkout_id"),
    };
  }

  return {
    name: "stripe",
    createCheckoutSession: ({ priceId, interval, siteUrl, signal, ...options }) =>
      stripe.createCheckoutSession({
        secretKey: config.secretKey,
        priceId,
        interval,
        siteUrl,
        automaticTax: config.automaticTax,
        signal,
        ...options,
      }),
    retrieveCheckoutSession: ({ sessionId, signal }) =>
      stripe.retrieveCheckoutSession({
        secretKey: config.secretKey,
        sessionId,
        signal,
      }),
    retrieveSubscription: ({ subscriptionId, signal }) =>
      stripe.retrieveSubscription({
        secretKey: config.secretKey,
        subscriptionId,
        signal,
      }),
    subscriptionPeriodEnd: stripe.subscriptionPeriodEnd,
    subscriptionCustomerId: stripe.subscriptionCustomerId,
    createPortalSession: ({ customerId, returnUrl, signal }) =>
      stripe.createPortalSession({
        secretKey: config.secretKey,
        customerId,
        returnUrl,
        signal,
      }),
    isCheckoutPaid: (session) =>
      session?.status === "complete" &&
      ["paid", "no_payment_required"].includes(session?.payment_status),
    checkoutSubscriptionId: (session) =>
      typeof session?.subscription === "string"
        ? session.subscription
        : session?.subscription?.id || "",
    checkoutCustomerId: (session) =>
      typeof session?.customer === "string"
        ? session.customer
        : session?.customer?.id || "",
    checkoutIdFromRequest: (url) => url.searchParams.get("session_id"),
  };
}
