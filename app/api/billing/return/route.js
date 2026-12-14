import { getBillingConfig } from "../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../lib/billing/entitlement.js";
import { deriveEntitlement } from "../../../../lib/billing/lifecycle.js";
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
    const customerId =
      provider.checkoutCustomerId(session) ||
      provider.subscriptionCustomerId(subscription);
    const metadata = {
      ...(subscription?.metadata || {}),
      ...(session?.metadata || {}),
    };
    const entitlement = deriveEntitlement({
      subscription: {
        ...subscription,
        customer: customerId || subscription?.customer || subscription?.customer_id,
      },
      plan: metadata.plan || "pro",
      product: metadata.product || "dahka-chat",
      interval: metadata.interval,
      currency: metadata.currency || subscription?.currency,
      country: metadata.country,
      periodEnd: provider.subscriptionPeriodEnd(subscription),
      now: Date.now(),
      graceDays: config.graceDays,
    });
    if (entitlement.plan === "free" || !entitlement.subscriptionId) {
      return redirect(config.siteUrl, "/pricing?checkout=inactive");
    }

    const cookie = entitlementCookie(entitlement, config.entitlementSecret);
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
