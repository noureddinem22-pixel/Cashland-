import { randomUUID } from "node:crypto";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getEntitlement } from "../../../../lib/billing/entitlement.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";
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
      "La gestion d'abonnement n'est pas encore configurée.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED"
    );
  }

  const entitlement = getEntitlement(request, config.entitlementSecret);
  if (!entitlement) {
    return jsonError(
      "Aucun abonnement actif sur cet appareil.",
      401,
      requestId,
      "NO_ENTITLEMENT"
    );
  }

  if (!entitlement.customerId || typeof entitlement.customerId !== "string") {
    return jsonError(
      `Aucun client ${config.provider === "polar" ? "Polar" : "Stripe"} n'est associé à cet abonnement.`,
      400,
      requestId,
      "NO_CUSTOMER"
    );
  }

  try {
    const provider = getBillingProvider(config);
    const session = await provider.createPortalSession({
      customerId: entitlement.customerId,
      returnUrl: `${config.siteUrl}/pricing`,
    });
    if (!session?.url) {
      return jsonError(
        "Portail de gestion indisponible.",
        502,
        requestId,
        "PORTAL_FAILED"
      );
    }
    return jsonOk({ url: session.url, requestId });
  } catch (error) {
    console.error("billing portal failed", requestId, error?.name || "Error");
    return jsonError(
      "Impossible d'ouvrir le portail de gestion.",
      502,
      requestId,
      "PORTAL_FAILED"
    );
  }
}
