import { randomUUID } from "node:crypto";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
import { PolarError } from "../../../../lib/billing/polar.js";
import { StripeError } from "../../../../lib/billing/stripe.js";
import { jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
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

  try {
    const provider = getBillingProvider(config);
    const session = await provider.createCheckoutSession({
      priceId: config.prices[interval],
      interval,
      siteUrl: config.siteUrl,
    });
    if (typeof session?.url !== "string") {
      throw new Error("Missing checkout URL");
    }
    return jsonOk({ url: session.url, requestId });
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
