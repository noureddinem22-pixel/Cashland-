import { getBillingConfig } from "../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../lib/billing/entitlement.js";
import { deriveEntitlement } from "../../../../lib/billing/lifecycle.js";
import {
  retrieveCheckoutSession,
  retrieveSubscription,
} from "../../../../lib/billing/stripe.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

function redirect(request, path, cookie) {
  const headers = {
    location: new URL(path, request.url).toString(),
    "Cache-Control": "no-store",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
}

export async function GET(request) {
  const config = getBillingConfig();
  if (!config.ready) return redirect(request, "/pricing?checkout=unavailable");

  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId) return redirect(request, "/pricing?checkout=invalid");

  try {
    const session = await retrieveCheckoutSession({
      secretKey: config.secretKey,
      sessionId,
    });
    const paid =
      session?.status === "complete" &&
      ["paid", "no_payment_required"].includes(session?.payment_status);
    if (!paid) return redirect(request, "/pricing?checkout=incomplete");

    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;
    if (!subscriptionId) return redirect(request, "/pricing?checkout=invalid");

    const subscription = await retrieveSubscription({
      secretKey: config.secretKey,
      subscriptionId,
    });
    const metadata = {
      ...(subscription?.metadata || {}),
      ...(session?.metadata || {}),
    };
    const entitlement = deriveEntitlement({
      subscription: {
        ...subscription,
        customer:
          subscription?.customer ||
          (typeof session.customer === "string"
            ? session.customer
            : session.customer?.id),
      },
      plan: metadata.plan || "pro",
      product: metadata.product || "dahka-chat",
      interval: metadata.interval,
      currency: metadata.currency || subscription?.currency,
      country: metadata.country,
      now: Date.now(),
      graceDays: config.graceDays,
    });
    if (entitlement.plan === "free" || !entitlement.subscriptionId) {
      return redirect(request, "/pricing?checkout=inactive");
    }

    const cookie = entitlementCookie(entitlement, config.entitlementSecret);

    const response = redirect(request, "/pricing?billing=success", cookie);
    return response;
  } catch (error) {
    console.error(
      "billing return failed",
      error?.name || "Error",
      error?.message || ""
    );
    return redirect(request, "/pricing?checkout=error");
  }
}
