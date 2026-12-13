import { randomUUID } from "node:crypto";
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  getBillingConfig,
} from "../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../lib/billing/entitlement.js";
import { verifyLicense } from "../../../../lib/billing/license.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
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
      "L'activation n'est pas encore configurée.",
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

  const license = typeof body?.license === "string" ? body.license.trim() : "";
  if (!license) {
    return jsonError(
      "Clé d'activation manquante.",
      400,
      requestId,
      "MISSING_LICENSE"
    );
  }

  const decoded = verifyLicense(license, config.entitlementSecret);
  if (!decoded) {
    return jsonError(
      "Clé d'activation invalide.",
      400,
      requestId,
      "INVALID_LICENSE"
    );
  }

  try {
    const provider = getBillingProvider(config);
    const subscription = await provider.retrieveSubscription({
      subscriptionId: decoded.subscriptionId,
    });
    const currentPeriodEnd = provider.subscriptionPeriodEnd(subscription);
    if (
      !ACTIVE_SUBSCRIPTION_STATUSES.has(subscription?.status) ||
      !currentPeriodEnd ||
      currentPeriodEnd <= Date.now()
    ) {
      return jsonError(
        "Cet abonnement n'est plus actif.",
        403,
        requestId,
        "SUBSCRIPTION_INACTIVE"
      );
    }

    const response = jsonOk({
      plan: "pro",
      status: subscription.status,
      currentPeriodEnd,
      requestId,
    });
    response.headers.append(
      "Set-Cookie",
      entitlementCookie(
        {
          subscriptionId: decoded.subscriptionId,
          customerId: provider.subscriptionCustomerId(subscription) || null,
          plan: "pro",
          status: subscription.status,
          currentPeriodEnd,
        },
        config.entitlementSecret
      )
    );
    return response;
  } catch (error) {
    console.error(
      "billing activation failed",
      requestId,
      error?.name || "Error"
    );
    return jsonError(
      "Impossible de vérifier l'abonnement.",
      502,
      requestId,
      "ACTIVATION_FAILED"
    );
  }
}
