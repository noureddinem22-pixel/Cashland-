import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../lib/accounts/flags.js";
import { createAccountsRepository } from "../../../../lib/accounts/repository.js";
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

function periodEndMs(value) {
  if (value === null || value === undefined) return 0;
  const parsed = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function durableAccess({ env, config, entitlement, getPool, now }) {
  if (!isAccountsEnabled(env)) return null;
  try {
    const repository = createAccountsRepository({ getPool });
    const row = await repository.getSubscriptionAccess({
      provider: config.provider,
      providerSubscriptionId: entitlement.subscriptionId,
    });
    if (!row) return null;
    const currentPeriodEnd = periodEndMs(row.current_period_end);
    if (
      !ACTIVE_SUBSCRIPTION_STATUSES.has(row.status) ||
      currentPeriodEnd <= now
    ) {
      return null;
    }
    return { row, currentPeriodEnd };
  } catch {
    // The provider remains the source of truth; a database miss just means no
    // durable fallback for this request.
    return null;
  }
}

export function createBillingStatusHandler({
  env = process.env,
  getPool = getAccountsPool,
} = {}) {
  return async function GET(request) {
    const config = getBillingConfig(env);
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
        plan: entitlement.plan,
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
            plan: entitlement.plan,
            status: subscription.status,
            currentPeriodEnd,
          },
          config.entitlementSecret
        )
      );
      return response;
    } catch (error) {
      // When the provider is unreachable, a webhook-written subscription row can
      // keep a paying customer working. It never overrides a verified provider
      // answer, and it never grants a plan the signed cookie did not carry.
      const durable = await durableAccess({
        env,
        config,
        entitlement,
        getPool,
        now: Date.now(),
      });
      if (durable) {
        const response = jsonOk({
          plan: entitlement.plan,
          status: durable.row.status,
          currentPeriodEnd: durable.currentPeriodEnd,
          source: "accounts",
        });
        response.headers.append(
          "Set-Cookie",
          entitlementCookie(
            {
              customerId: entitlement.customerId || null,
              subscriptionId: entitlement.subscriptionId,
              plan: entitlement.plan,
              status: durable.row.status,
              currentPeriodEnd: durable.currentPeriodEnd,
            },
            config.entitlementSecret
          )
        );
        return response;
      }

      // Never grant Pro from a stale cookie when the subscription cannot be
      // verified. Keep the cookie so a later successful check can restore
      // access without forcing another checkout.
      console.error(
        "billing status verification failed",
        error?.name || "Error"
      );
      return jsonOk({ plan: "free", status: "verification_unavailable" });
    }
  };
}

export const GET = createBillingStatusHandler();
