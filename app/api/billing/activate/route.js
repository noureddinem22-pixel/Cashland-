import { randomUUID } from "node:crypto";
import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import {
  clearEntitlementCookie,
  entitlementCookie,
} from "../../../../lib/billing/entitlement.js";
import { deriveEntitlement } from "../../../../lib/billing/lifecycle.js";
import { verifyLicense } from "../../../../lib/billing/license.js";
import { parseManualLicense } from "../../../../lib/billing/manual-license.js";
import { verifyManualLicenseV2 } from "../../../../lib/billing/manual-license-v2.js";
import {
  manualEntitlement,
  manualLicenseCookie,
} from "../../../../lib/billing/manual-session.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
import { jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { linkPlanToAccount } from "../../../../lib/identity/plan-link.js";
import { isSameOrigin } from "../../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

async function respondWithEntitlement(
  request,
  entitlement,
  config,
  requestId,
  customerId = null,
  cookie = null,
) {
  await linkPlanToAccount({ request, plan: entitlement.plan, getPool: getAccountsPool });
  return entitlementResponse(entitlement, config, requestId, customerId, cookie);
}

function entitlementResponse(
  entitlement,
  config,
  requestId,
  customerId = null,
  cookie = null,
) {
  const payload = { ...entitlement, customerId };
  const response = jsonOk({
    plan: payload.plan,
    status: payload.status,
    currentPeriodEnd: payload.currentPeriodEnd,
    trialEnd: payload.trialEnd,
    graceUntil: payload.graceUntil,
    cancelAtPeriodEnd: payload.cancelAtPeriodEnd,
    interval: payload.interval,
    currency: payload.currency,
    country: payload.country,
    features: payload.features,
    limits: payload.limits,
    requestId,
  });
  response.headers.append(
    "Set-Cookie",
    cookie || entitlementCookie(payload, config.entitlementSecret),
  );
  return response;
}

export async function POST(request) {
  const requestId = randomUUID();

  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN",
    );
  }

  const config = getBillingConfig();
  if (!config.ready && !config.manualReady) {
    return jsonError(
      "L'activation n'est pas encore configurée.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED",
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
        "REQUEST_TOO_LARGE",
      );
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }

  const license = typeof body?.license === "string" ? body.license.trim() : "";
  if (!license) {
    return jsonError("Clé d'activation manquante.", 400, requestId, "MISSING_LICENSE");
  }

  const manualV2 = verifyManualLicenseV2(license, config.manualPublicKey);
  if (manualV2) {
    if (!config.manualLicenses) {
      return jsonError(
        "Les licences manuelles ne sont pas activées.",
        503,
        requestId,
        "MANUAL_LICENSE_DISABLED",
      );
    }
    const entitlement = manualEntitlement(manualV2, config);
    const response = await respondWithEntitlement(
      request,
      entitlement,
      config,
      requestId,
      null,
      manualLicenseCookie(license, manualV2.expiresAt),
    );
    response.headers.append("Set-Cookie", clearEntitlementCookie());
    return response;
  }

  const decoded = verifyLicense(license, config.entitlementSecret);
  if (!decoded) {
    return jsonError("Clé d'activation invalide.", 400, requestId, "INVALID_LICENSE");
  }

  if (decoded.subscriptionId.startsWith("manual:")) {
    if (!config.manualReady) {
      return jsonError(
        "Les licences manuelles ne sont pas activées.",
        503,
        requestId,
        "MANUAL_LICENSE_DISABLED",
      );
    }
    const manual = parseManualLicense(decoded.subscriptionId);
    if (!manual) {
      return jsonError(
        "Cette clé d'activation a expiré.",
        403,
        requestId,
        "LICENSE_EXPIRED",
      );
    }
    const entitlement = deriveEntitlement({
      subscription: {
        id: decoded.subscriptionId,
        status: "active",
        current_period_end: manual.expiresAt,
        metadata: {
          plan: manual.plan,
          product: "dahka-chat",
          interval: "manual",
        },
      },
      plan: manual.plan,
      product: "dahka-chat",
      interval: "manual",
      currency: config.currency,
      periodEnd: manual.expiresAt,
      now: Date.now(),
      graceDays: config.graceDays,
    });
    return await respondWithEntitlement(request, entitlement, config, requestId);
  }

  if (!config.ready) {
    return jsonError(
      "L'activation n'est pas encore configurée.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED",
    );
  }

  try {
    const provider = getBillingProvider(config);
    const subscription = await provider.retrieveSubscription({
      subscriptionId: decoded.subscriptionId,
    });
    const metadata = subscription?.metadata || {};
    const entitlement = deriveEntitlement({
      subscription,
      plan: metadata.plan || "pro",
      product: metadata.product || "dahka-chat",
      interval: metadata.interval,
      currency: metadata.currency || subscription?.currency,
      country: metadata.country,
      periodEnd: provider.subscriptionPeriodEnd(subscription),
      now: Date.now(),
      graceDays: config.graceDays,
    });
    entitlement.subscriptionId ||= decoded.subscriptionId;
    if (entitlement.plan === "free") {
      return jsonError(
        "Cet abonnement n'est plus actif.",
        403,
        requestId,
        "SUBSCRIPTION_INACTIVE",
      );
    }

    const customerId =
      provider.subscriptionCustomerId(subscription) || entitlement.customerId || null;
    return await respondWithEntitlement(
      request,
      entitlement,
      config,
      requestId,
      customerId,
    );
  } catch (error) {
    console.error("billing activation failed", requestId, error?.name || "Error");
    return jsonError(
      "Impossible de vérifier l'abonnement.",
      502,
      requestId,
      "ACTIVATION_FAILED",
    );
  }
}
