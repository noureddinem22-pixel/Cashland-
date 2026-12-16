import { randomUUID } from "node:crypto";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getEntitlement } from "../../../../lib/billing/entitlement.js";
import { signLicense } from "../../../../lib/billing/license.js";
import { readManualLicense } from "../../../../lib/billing/manual-session.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const requestId = randomUUID();
  const config = getBillingConfig();

  if (!config.ready && !config.manualReady) {
    return jsonError(
      "La monétisation n'est pas encore configurée.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED"
    );
  }

  const manual = readManualLicense(request, config);
  if (manual) {
    return jsonOk({
      license: manual.token,
      plan: manual.plan,
      currentPeriodEnd: manual.expiresAt,
      requestId,
    });
  }

  if (!config.ready) {
    return jsonError(
      "La monétisation n'est pas encore configurée.",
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

  return jsonOk({
    license: signLicense(
      { subscriptionId: entitlement.subscriptionId },
      config.entitlementSecret
    ),
    plan: entitlement.plan,
    currentPeriodEnd: entitlement.currentPeriodEnd,
    requestId,
  });
}
