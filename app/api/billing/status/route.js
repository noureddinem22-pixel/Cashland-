import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  getBillingConfig,
} from "../../../../lib/billing/config.js";
import {
  clearEntitlementCookie,
  entitlementCookie,
  getEntitlement,
} from "../../../../lib/billing/entitlement.js";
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
    const currentPeriodEnd = provider.subscriptionPeriodEnd(subscription);
    const active =
      ACTIVE_SUBSCRIPTION_STATUSES.has(subscription?.status) &&
      currentPeriodEnd > Date.now();

    if (!active) {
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
    const response = jsonOk({
      plan: "pro",
      status: subscription.status,
      currentPeriodEnd,
    });
    response.headers.append(
      "Set-Cookie",
      entitlementCookie(
        {
          customerId:
            provider.subscriptionCustomerId(subscription) ||
            fallbackCustomerId ||
            null,
          subscriptionId: entitlement.subscriptionId,
          plan: "pro",
          status: subscription.status,
          currentPeriodEnd,
        },
        config.entitlementSecret
      )
    );
    return response;
  } catch (error) {
    // Stripe is the source of truth: never grant Pro from a stale cookie
    // when the subscription cannot be verified. Keep the cookie so a later
    // successful check can restore access without forcing another checkout.
    console.error(
      "billing status verification failed",
      error?.name || "Error"
    );
    return jsonOk({ plan: "free", status: "verification_unavailable" });
  }
}
