import { getBillingConfig } from "../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../lib/billing/entitlement.js";
import {
  retrieveCheckoutSession,
  retrieveSubscription,
  subscriptionPeriodEnd,
} from "../../../../lib/billing/stripe.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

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
    const currentPeriodEnd = subscriptionPeriodEnd(subscription);
    if (
      !ACTIVE_STATUSES.has(subscription?.status) ||
      !currentPeriodEnd ||
      currentPeriodEnd <= Date.now()
    ) {
      return redirect(request, "/pricing?checkout=inactive");
    }

    const customerId =
      typeof session.customer === "string"
        ? session.customer
        : session.customer?.id || "";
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
