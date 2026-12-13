import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  getBillingConfig,
} from "../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../lib/billing/entitlement.js";
import { getBillingProvider } from "../../../../lib/billing/provider.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

function redirect(baseUrl, path, cookie) {
  const headers = {
    location: new URL(path, baseUrl).toString(),
    "Cache-Control": "no-store",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
}

export async function GET(request) {
  const config = getBillingConfig();
  if (!config.ready) {
    return redirect(config.siteUrl, "/pricing?checkout=unavailable");
  }

  const provider = getBillingProvider(config);
  const checkoutId = provider.checkoutIdFromRequest(new URL(request.url));
  if (!checkoutId) {
    return redirect(config.siteUrl, "/pricing?checkout=invalid");
  }

  try {
    const session = await provider.retrieveCheckoutSession({
      sessionId: checkoutId,
    });
    if (!provider.isCheckoutPaid(session)) {
      return redirect(config.siteUrl, "/pricing?checkout=incomplete");
    }

    const subscriptionId = provider.checkoutSubscriptionId(session);
    if (!subscriptionId) {
      return redirect(config.siteUrl, "/pricing?checkout=invalid");
    }

    const subscription = await provider.retrieveSubscription({ subscriptionId });
    const currentPeriodEnd = provider.subscriptionPeriodEnd(subscription);
    if (
      !ACTIVE_SUBSCRIPTION_STATUSES.has(subscription?.status) ||
      !currentPeriodEnd ||
      currentPeriodEnd <= Date.now()
    ) {
      return redirect(config.siteUrl, "/pricing?checkout=inactive");
    }

    const customerId =
      provider.checkoutCustomerId(session) ||
      provider.subscriptionCustomerId(subscription);
    const cookie = entitlementCookie(
      {
        customerId,
        subscriptionId,
        plan: "pro",
        status: subscription.status,
        currentPeriodEnd,
      },
      config.entitlementSecret
    );

    return redirect(config.siteUrl, "/pricing?billing=success", cookie);
  } catch (error) {
    console.error(
      "billing return failed",
      config.provider,
      error?.name || "Error",
      error?.message || ""
    );
    return redirect(config.siteUrl, "/pricing?checkout=error");
  }
}
