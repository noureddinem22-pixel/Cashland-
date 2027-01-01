import { randomUUID } from "node:crypto";
import { readAttributionCookie } from "../../../../lib/attribution.js";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
import { PolarError } from "../../../../lib/billing/polar.js";
import { resolvePricingContext } from "../../../../lib/billing/pricing.js";
import { StripeError } from "../../../../lib/billing/stripe.js";
import { jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { getLegalConfig } from "../../../../lib/legal/config.js";
import { validateCheckoutConsent } from "../../../../lib/legal/consent.js";
import { isSameOrigin } from "../../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function POST(request) {
  const requestId = randomUUID();

  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN"
    );
  }

  const config = getBillingConfig();
  if (!config.ready) {
    return jsonError(
      "Le paiement n'est pas encore configuré.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED"
    );
  }

  const legal = getLegalConfig();
  if (!legal.configured) {
    return jsonError(
      "Les mentions légales et CGV ne sont pas encore configurées.",
      503,
      requestId,
      "LEGAL_NOT_CONFIGURED"
    );
  }

  if (
    legal.country.toLowerCase() === "france" &&
    !legal.consumerMediationConfigured
  ) {
    return jsonError(
      "Les coordonnées du médiateur de la consommation ne sont pas configurées.",
      503,
      requestId,
      "CONSUMER_MEDIATOR_NOT_CONFIGURED"
    );
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error?.code === "REQUEST_TOO_LARGE") {
      return jsonError(
        "Corps de requête trop volumineux.",
        413,
        requestId,
        "REQUEST_TOO_LARGE"
      );
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }

  const interval = body?.interval;
  if (interval !== "monthly" && interval !== "yearly") {
    return jsonError(
      "Intervalle d'abonnement invalide.",
      400,
      requestId,
      "INVALID_INTERVAL"
    );
  }

  const plan = typeof body?.plan === "string" ? body.plan : "pro";
  if (plan !== "pro") {
    return jsonError(
      "Cette formule n'est pas disponible au paiement en ligne.",
      400,
      requestId,
      "PLAN_NOT_AVAILABLE"
    );
  }

  const consentCheck = validateCheckoutConsent(body);
  if (!consentCheck.ok) {
    return jsonError(
      consentCheck.message,
      400,
      requestId,
      consentCheck.code
    );
  }

  const pricing = resolvePricingContext({
    headers: request.headers,
    cookies: request.headers.get("cookie"),
    env: process.env,
    provider: config.provider,
    plan,
    interval,
    requestedCurrency: body?.currency,
    country: body?.country,
  });
  const priceId = pricing.priceId || config.prices[interval];
  if (!priceId) {
    return jsonError(
      "Aucun tarif n'est configuré pour cette devise.",
      503,
      requestId,
      "PRICE_NOT_CONFIGURED",
      {
        currency: pricing.currency,
        chargeCurrency: pricing.chargeCurrency,
      }
    );
  }

  try {
    const provider = getBillingProvider(config);
    const session = await provider.createCheckoutSession({
      priceId,
      interval,
      plan,
      currency: pricing.chargeCurrency,
      country: pricing.country,
      product: "dahka-chat",
      siteUrl: config.siteUrl,
      trialDays: config.trialDays,
      locale: pricing.locale,
      attribution: readAttributionCookie(request.headers.get("cookie")),
      legalConsent: consentCheck.consent,
      ...(config.provider === "stripe"
        ? {
            taxIdCollection: config.taxIdCollection,
            billingAddressCollection: config.billingAddressCollection,
          }
        : {}),
    });
    if (typeof session?.url !== "string") {
      throw new Error("Missing checkout URL");
    }
    return jsonOk({
      url: session.url,
      requestId,
      provider: config.provider,
      currency: pricing.chargeCurrency,
      country: pricing.country,
      fallback: pricing.fallback,
    });
  } catch (error) {
    const known = error instanceof StripeError || error instanceof PolarError;
    console.error("billing checkout failed", requestId, {
      provider: config.provider,
      type: known ? error.type : undefined,
      status: known ? error.status : undefined,
    });
    return jsonError(
      "Impossible de créer la session de paiement.",
      502,
      requestId,
      "CHECKOUT_FAILED"
    );
  }
}
