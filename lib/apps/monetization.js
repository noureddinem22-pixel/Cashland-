// Per-application revenue core: what each deterministic engine can sell,
// through which channel, in which currency, and what still blocks it.
//
// Pure: reads only the environment it is given and a financial-flow snapshot.
// No price is invented here. A quote channel borrows the real reference prices
// from `lib/services/offers.js`, a usage channel borrows the real quotas from
// `lib/api-products/registry.js`, and a channel that cannot take money says so.

import { API_PRODUCTS } from "../api-products/registry.js";
import { formatAmount } from "../billing/format.js";
import { isDatabaseConfigured } from "../db/connection.js";
import { getCounterBackends } from "../kv/counters.js";
import { buildFinancialFlow } from "../revenue/flow.js";
import { REVENUE_STATE } from "../revenue/measured.js";
import { revenueReadiness } from "../revenue/readiness.js";
import { getServiceOffer } from "../services/offers.js";
import { APP_SLUGS } from "./registry.js";
import {
  APP_CHANNELS,
  APP_CHANNEL_STATUS,
  APP_REVENUE_MODELS,
  CHANNEL_BLOCKER,
  CHANNEL_NEXT_ACTION,
} from "./revenue-model.js";

export {
  APP_CHANNELS,
  APP_CHANNEL_STATUS,
  APP_REVENUE_MODELS,
  CHANNEL_NEXT_ACTION,
  appValueUnits,
  getAppRevenueModel,
} from "./revenue-model.js";

const USAGE_PRODUCT_ID = "apps";

function quoteChannel(offerId) {
  const offer = offerId ? getServiceOffer(offerId) : null;
  if (!offer) return null;
  const prices = Object.entries(offer.referencePrices).map(([currency, amountCents]) => ({
    currency,
    amountCents,
    label: formatAmount(amountCents, currency),
  }));
  return { offerId: offer.id, cadence: offer.cadence, prices };
}

function usageChannel() {
  const product = API_PRODUCTS[USAGE_PRODUCT_ID];
  if (!product) return null;
  return {
    productId: product.id,
    path: product.path,
    quotas: { ...product.quotas },
    overageAllowedFor: [...product.overageAllowedFor],
  };
}

function channelState(id, { readiness, env, counters, entry, storeReachable }) {
  switch (id) {
    case "quote": {
      const leads = Boolean(readiness.b2b.leadsWebhook);
      const legal = Boolean(readiness.legal.ready);
      const live = leads && legal;
      const blockedBy = live
        ? null
        : !leads
          ? CHANNEL_BLOCKER.quote.leads
          : CHANNEL_BLOCKER.quote.legal;
      return {
        id,
        status: live ? APP_CHANNEL_STATUS.LIVE : APP_CHANNEL_STATUS.PREPARED,
        blockedBy,
        quote: quoteChannel(entry.offer),
      };
    }
    case "usage": {
      const store = isDatabaseConfigured(env);
      // `null` = non sondé (CLI hors ligne) : une URL configurée suffit à dire
      // « canal ouvert », mais une sonde qui échoue interdit de le prétendre.
      const unreachable = store && storeReachable === false;
      const status = !store
        ? APP_CHANNEL_STATUS.PREPARED
        : unreachable
          ? APP_CHANNEL_STATUS.DEGRADED
          : APP_CHANNEL_STATUS.LIVE;
      return {
        id,
        status,
        blockedBy: !store
          ? CHANNEL_BLOCKER.usage.store
          : unreachable
            ? CHANNEL_BLOCKER.usage.unreachable
            : null,
        reachable: store ? storeReachable : null,
        usage: usageChannel(),
        // A missing counter degrades the quota, it does not remove it: the
        // report says so instead of showing a decorative cap.
        metering: counters.redis.configured
          ? "redis"
          : counters.postgres.configured
            ? "postgres"
            : "none",
      };
    }
    case "commission": {
      const feed = Boolean(readiness.affiliate.feedConfigured);
      return {
        id,
        status: feed ? APP_CHANNEL_STATUS.LIVE : APP_CHANNEL_STATUS.PREPARED,
        blockedBy: feed ? null : CHANNEL_BLOCKER.commission.feed,
      };
    }
    default:
      return null;
  }
}

function firstBlocker(channels) {
  for (const channel of channels) {
    if (channel.blockedBy) return channel.blockedBy;
  }
  return null;
}

export function buildAppRevenue({
  env = process.env,
  keyState = null,
  flow = null,
  readiness = null,
  // `true`/`false` quand une sonde réelle a répondu, `null` hors ligne.
  storeReachable = null,
  now = () => new Date().toISOString(),
} = {}) {
  const report = readiness ?? revenueReadiness({ env, keyState });
  const money = flow ?? buildFinancialFlow({ env, keyState });
  const counters = getCounterBackends(env);

  const apps = APP_SLUGS.map((slug) => {
    const entry = APP_REVENUE_MODELS[slug];
    const channels = entry.channels
      .map((id) =>
        channelState(id, {
          readiness: report,
          env,
          counters,
          entry,
          storeReachable,
        }),
      )
      .filter(Boolean);
    const live = channels.filter((channel) => channel.status === APP_CHANNEL_STATUS.LIVE);
    const degraded = channels.some(
      (channel) => channel.status === APP_CHANNEL_STATUS.DEGRADED,
    );
    const blocker = live.length === 0 ? firstBlocker(channels) : null;
    return {
      slug,
      channels,
      status: live.length > 0
        ? APP_CHANNEL_STATUS.LIVE
        : degraded
          ? APP_CHANNEL_STATUS.DEGRADED
          : APP_CHANNEL_STATUS.PREPARED,
      liveChannels: live.map((channel) => channel.id),
      valueUnit: entry.valueUnit,
      blockedBy: blocker,
      nextAction: blocker ? CHANNEL_NEXT_ACTION[blocker] ?? null : null,
    };
  });

  const byChannel = {};
  for (const id of APP_CHANNELS) {
    const rows = apps.flatMap((app) => app.channels.filter((channel) => channel.id === id));
    byChannel[id] = {
      live: rows.filter((channel) => channel.status === APP_CHANNEL_STATUS.LIVE).length,
      prepared: rows.filter((channel) => channel.status === APP_CHANNEL_STATUS.PREPARED)
        .length,
    };
  }

  const quotedCurrencies = [
    ...new Set(
      apps.flatMap((app) =>
        app.channels
          .filter((channel) => channel.id === "quote" && channel.quote)
          .flatMap((channel) => channel.quote.prices.map((price) => price.currency)),
      ),
    ),
  ].sort();

  return {
    generatedAt: typeof now === "function" ? now() : now,
    apps,
    summary: {
      apps: apps.length,
      live: apps.filter((app) => app.status === APP_CHANNEL_STATUS.LIVE).length,
      degraded: apps.filter((app) => app.status === APP_CHANNEL_STATUS.DEGRADED).length,
      prepared: apps.filter((app) => app.status === APP_CHANNEL_STATUS.PREPARED).length,
      byChannel,
      quotedCurrencies,
      storeReachable: storeReachable === true ? true : storeReachable === false ? false : null,
      metering: counters.redis.configured
        ? "redis"
        : counters.postgres.configured
          ? "postgres"
          : "none",
      // The payment path is shared by every application: it is measured once
      // and inherited, never copied currency by currency.
      payment: {
        sellableCurrencies: money.summary.sellableCurrencies,
        totalCurrencies: money.summary.totalCurrencies,
        revenuePath: money.summary.revenuePath,
      },
    },
    // The billing ledger has no application column: attributing a payment to an
    // application would be an invention.
    attribution: {
      perApp: false,
      state: REVENUE_STATE.UNMEASURED,
      reason: "NO_PER_APP_ATTRIBUTION",
      netMinor: null,
    },
  };
}
