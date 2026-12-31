import { getAccountsPool } from "../../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../../lib/accounts/flags.js";
import {
  hashRecoveryToken,
  isValidRecoveryToken,
} from "../../../../../lib/accounts/recovery.js";
import { createAccountsRepository } from "../../../../../lib/accounts/repository.js";
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  getBillingConfig,
} from "../../../../../lib/billing/config.js";
import { entitlementCookie } from "../../../../../lib/billing/entitlement.js";
import { deriveEntitlement } from "../../../../../lib/billing/lifecycle.js";
import { listConfiguredPrices } from "../../../../../lib/billing/pricing.js";
import { getBillingProvider } from "../../../../../lib/billing/provider.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const PRICING_PATH = "/pricing";

function redirectTo(origin, outcome, cookie = null) {
  const headers = {
    Location: new URL(`${PRICING_PATH}?recovery=${outcome}`, origin).toString(),
    "Cache-Control": "no-store",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
}

function configuredOffer(env, provider, priceId) {
  if (!priceId) return null;
  return (
    listConfiguredPrices(env, provider, "pro").find(
      (entry) => entry.priceId === priceId,
    ) || null
  );
}

export function createRecoveryVerifyHandler({
  env = process.env,
  getPool = getAccountsPool,
  repository = null,
  getProvider = getBillingProvider,
  now = Date.now,
} = {}) {
  return async function GET(request) {
    const url = new URL(request.url);
    const origin = url.origin;
    const token = url.searchParams.get("token") || "";

    if (!isAccountsEnabled(env)) return redirectTo(origin, "unavailable");
    if (!isValidRecoveryToken(token)) return redirectTo(origin, "invalid");

    const repo = repository || createAccountsRepository({ getPool });

    let customerId;
    let access;
    try {
      customerId = await repo.consumeRecoveryToken({
        tokenHash: hashRecoveryToken(token),
      });
      if (!customerId) return redirectTo(origin, "invalid");
      access = await repo.getAccessByCustomerId({ customerId });
    } catch {
      return redirectTo(origin, "unavailable");
    }
    if (!access) return redirectTo(origin, "invalid");

    const config = getBillingConfig(env);
    // Manually issued keys are signed offline and cannot be re-sent by the
    // server, so a manual buyer gets the support path instead of a dead end.
    if (!config.ready) return redirectTo(origin, "manual");

    const stored = (access.subscriptions || []).find((row) =>
      ACTIVE_SUBSCRIPTION_STATUSES.has(row.status),
    );
    if (!stored) return redirectTo(origin, "expired");

    const offer = configuredOffer(env, config.provider, stored.price_id);
    if (!offer) return redirectTo(origin, "manual");

    let subscription;
    let currentPeriodEnd;
    try {
      const provider = getProvider(config);
      subscription = await provider.retrieveSubscription({
        subscriptionId: stored.provider_subscription_id,
      });
      currentPeriodEnd = provider.subscriptionPeriodEnd(subscription);
    } catch {
      return redirectTo(origin, "unavailable");
    }

    const active =
      ACTIVE_SUBSCRIPTION_STATUSES.has(subscription?.status) && currentPeriodEnd > now();
    if (!active) return redirectTo(origin, "expired");

    const entitlement = deriveEntitlement({
      subscription: { ...subscription, customer: customerId },
      plan: offer.plan,
      interval: offer.interval,
      currency: offer.currency,
      country: subscription?.country || null,
      periodEnd: currentPeriodEnd,
      now: now(),
      graceDays: config.graceDays,
    });
    entitlement.subscriptionId ||= stored.provider_subscription_id;

    return redirectTo(
      origin,
      "ok",
      entitlementCookie({ ...entitlement, customerId }, config.entitlementSecret),
    );
  };
}

export const GET = createRecoveryVerifyHandler();
