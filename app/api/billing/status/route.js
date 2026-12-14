import { getBillingConfig } from "../../../../lib/billing/config.js";
import {
  clearEntitlementCookie,
  entitlementCookie,
  getEntitlement,
} from "../../../../lib/billing/entitlement.js";
import { deriveEntitlement } from "../../../../lib/billing/lifecycle.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";
import { jsonOk } from "../../../../lib/http.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET(request) {
  const config = getBillingConfig();
  if (!config.ready) return jsonOk({ plan: "free", billing: "disabled" });

  const entitlement = getEntitlement(request, config.entitlementSecret);
  if (!entitlement) return jsonOk({ plan: "free" });

  const provider = getBillingProvider(config);

  try {
    const subscription = await provider.retrieveSubscription({
      subscriptionId: entitlement.subscriptionId,
    });
    const refreshed = deriveEntitlement({
      subscription,
      plan: entitlement.plan === "free" ? "pro" : entitlement.plan,
      product: entitlement.product || "dahka-chat",
      interval: entitlement.v === 2 ? entitlement.interval : undefined,
      currency: entitlement.v === 2 ? entitlement.currency : undefined,
      country: entitlement.v === 2 ? entitlement.country : undefined,
      periodEnd: provider.subscriptionPeriodEnd(subscription),
      now: Date.now(),
      graceDays: config.graceDays,
    });

    if (refreshed.plan === "free") {
      const response = jsonOk({
        plan: "free",
        status: subscription?.status || "inactive",
      });
      response.headers.append("Set-Cookie", clearEntitlementCookie());
      return response;
    }

    const fallbackCustomerId =
      typeof entitlement.customerId === "string"
        ? entitlement.customerId
        : null;
    const customerId =
      provider.subscriptionCustomerId(subscription) ||
      refreshed.customerId ||
      fallbackCustomerId ||
      null;
    const response = jsonOk({
      plan: refreshed.plan,
      status: refreshed.status,
      currentPeriodEnd: refreshed.currentPeriodEnd,
      trialEnd: refreshed.trialEnd,
      graceUntil: refreshed.graceUntil,
      cancelAtPeriodEnd: refreshed.cancelAtPeriodEnd,
      interval: refreshed.interval,
      currency: refreshed.currency,
      country: refreshed.country,
      features: refreshed.features,
      limits: refreshed.limits,
    });
    response.headers.append(
      "Set-Cookie",
      entitlementCookie({ ...refreshed, customerId }, config.entitlementSecret)
    );
    return response;
  } catch (error) {
    // The provider is the source of truth: never grant Pro from a stale cookie
    // when the subscription cannot be verified. Keep the cookie so a later
    // successful check can restore access without forcing another checkout.
    console.error(
      "billing status verification failed",
      error?.name || "Error"
    );
    return jsonOk({ plan: "free", status: "verification_unavailable" });
  }
}
