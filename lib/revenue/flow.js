// DAHKA FLUX FINANCIER — one deterministic view of the money path.
//
// Merges the existing readiness report (lib/revenue/readiness.js) with the
// per-application monetization map (lib/global-revenue-engine.js) into a single
// structure that answers three questions with evidence, not forecasts:
//   * which currencies can be charged right now, and how,
//   * which application earns through which channel and whether it is live,
//   * what blocks the first euro and who owns the next gesture.
//
// Pure: reads only the passed env object plus an optional measured revenue
// snapshot (lib/revenue/measured.js). A target is never reported as revenue: the
// proven block carries the measurement state, and an unread ledger is
// `unmeasured`, not zero.

import { revenueReadiness } from "./readiness.js";
import { ENGINE_PRODUCTS } from "../global-revenue-engine.js";
import { formatAmount } from "../billing/format.js";
import { REVENUE_STATE, measureRevenue } from "./measured.js";
import { revenueByMarket } from "./by-market.js";

export const FLOW_PATH = "/flux-financier";

// checkout = provider price configured, chargeable online now.
// manual   = price-book amount + manual channel live, chargeable offline now.
// prepared = price-book amount exists but no live payment path yet.
// blocked  = no price-book amount for that currency.
export const CURRENCY_STATUS = Object.freeze({
  CHECKOUT: "checkout",
  MANUAL: "manual",
  PREPARED: "prepared",
  BLOCKED: "blocked",
});

// Which readiness flag makes each monetization channel live. Keeping this in
// one table stops a channel from claiming "live" while its prerequisite is off.
const CHANNEL_GATE = Object.freeze({
  quote: (r) => r.b2b.leadsWebhook && r.legal.ready,
  usage: (r) => r.b2b.leadsWebhook && r.legal.ready,
  freemium: (r) => r.funnel.enforcement,
  commission: (r) => r.affiliate.feedConfigured,
  licence: (r) => r.payment.manualReady || r.payment.checkoutReady,
});

function currencyStatus(row, { manualLive, issueBlocked }) {
  if (row.sellable) return CURRENCY_STATUS.CHECKOUT;
  if (row.manualSellable && manualLive && !issueBlocked) return CURRENCY_STATUS.MANUAL;
  if (row.manualSellable) return CURRENCY_STATUS.PREPARED;
  return CURRENCY_STATUS.BLOCKED;
}

function nextActionFor(status, row, { provider, issueBlocked }) {
  const monthly = formatAmount(row.monthlyAmount, row.currency);
  const yearly = formatAmount(row.yearlyAmount, row.currency);
  switch (status) {
    case CURRENCY_STATUS.CHECKOUT:
      return `Charge online through ${provider}.`;
    case CURRENCY_STATUS.MANUAL:
      return `Charge ${monthly}/mo or ${yearly}/yr offline, then issue the key with npm run license:issue.`;
    case CURRENCY_STATUS.PREPARED:
      return issueBlocked
        ? "Restore the offline private key or rotate the pair (npm run license:keygen -- --force)."
        : "Enable MANUAL_LICENSES with a key and an order channel, or add a provider price ID.";
    default:
      return "Add a price-book amount for this currency.";
  }
}

function buildBlockers(readiness, summary) {
  const blockers = [];
  if (!readiness.legal.ready) {
    blockers.push({
      code: "LEGAL_NOT_CONFIGURED",
      severity: "blocker",
      owner: "owner",
      nextAction: "Set the six LEGAL_* values together (npm run check:env), then deploy.",
    });
  }
  if (readiness.manualKey && !readiness.manualKey.matches) {
    blockers.push({
      code: readiness.manualKey.code || "MANUAL_KEY_UNUSABLE",
      severity: "blocker",
      owner: "owner",
      nextAction:
        "Restore the offline private key or rotate deliberately with npm run license:keygen -- --force and deploy the printed public key.",
    });
  }
  if (!readiness.payment.checkoutReady) {
    blockers.push({
      code: "CHECKOUT_NOT_CONFIGURED",
      severity: summary.manual > 0 ? "warning" : "blocker",
      owner: "owner",
      nextAction:
        "Add STRIPE_PRICE_PRO_* / POLAR_PRODUCT_PRO_* IDs, or keep selling on the manual path.",
    });
  }
  if (!readiness.retention.emailsEnabled) {
    blockers.push({
      code: "EMAILS_NOT_CONFIGURED",
      severity: "warning",
      owner: "owner",
      nextAction:
        "Set EMAILS_ENABLED=true, EMAIL_WEBHOOK_URL and EMAIL_FROM for welcome, dunning and winback.",
    });
  }
  if (!readiness.b2b.leadsWebhook) {
    blockers.push({
      code: "LEADS_NOT_CONFIGURED",
      severity: "warning",
      owner: "owner",
      nextAction: "Set LEADS_WEBHOOK_URL to accept B2B quote requests.",
    });
  }
  if (!readiness.affiliate.feedConfigured) {
    blockers.push({
      code: "AFFILIATE_FEED_NOT_CONFIGURED",
      severity: "warning",
      owner: "owner",
      nextAction: "Set CLIC_DINO_FEED_URL to publish the affiliate catalogue.",
    });
  }
  return blockers;
}

function buildApplications(readiness, { issueBlocked = false } = {}) {
  return ENGINE_PRODUCTS.map((product) => {
    const gate = CHANNEL_GATE[product.monetization];
    // A licence channel is not live when the operator cannot sign a key: the
    // currency table already refuses to call that path sellable, and the
    // application map must not contradict it.
    const licenceBlocked = product.monetization === "licence" && issueBlocked;
    const live = !licenceBlocked && (typeof gate === "function" ? Boolean(gate(readiness)) : false);
    return {
      id: product.id,
      path: product.path,
      monetization: product.monetization,
      productStatus: product.status,
      status: live ? "ready" : "prepared",
      blockedBy: licenceBlocked ? "MANUAL_KEY_UNUSABLE" : null,
    };
  });
}

export function buildFinancialFlow({
  env = process.env,
  currencies,
  keyState = null,
  now = () => new Date().toISOString(),
  measured = null,
} = {}) {
  const readiness = revenueReadiness({ env, currencies, keyState });
  const manualLive = readiness.payment.manualReady;
  // keyState is operator context (a CLI can read the offline private key). The
  // server never holds that key, so an absent keyState must not downgrade a
  // path that is genuinely sellable offline.
  const issueBlocked = Boolean(keyState && !keyState.matches);

  const rows = readiness.coverageAll.rows.map((row) => {
    const status = currencyStatus(row, { manualLive, issueBlocked });
    return {
      currency: row.currency,
      monthlyAmount: row.monthlyAmount,
      yearlyAmount: row.yearlyAmount,
      monthlyLabel: formatAmount(row.monthlyAmount, row.currency),
      yearlyLabel: formatAmount(row.yearlyAmount, row.currency),
      status,
      sellable: status === CURRENCY_STATUS.CHECKOUT || status === CURRENCY_STATUS.MANUAL,
      onlineSellable: row.sellable,
      manualCapable: row.manualSellable,
      missingKeys: row.missingKeys,
      nextAction: nextActionFor(status, row, {
        provider: readiness.provider,
        issueBlocked,
      }),
    };
  });

  const count = (status) => rows.filter((row) => row.status === status).length;
  const proven = measured ?? measureRevenue({ available: false });
  const summary = {
    totalCurrencies: rows.length,
    checkout: count(CURRENCY_STATUS.CHECKOUT),
    manual: count(CURRENCY_STATUS.MANUAL),
    prepared: count(CURRENCY_STATUS.PREPARED),
    blocked: count(CURRENCY_STATUS.BLOCKED),
    sellableCurrencies: rows.filter((row) => row.sellable).length,
    revenuePath:
      count(CURRENCY_STATUS.CHECKOUT) > 0
        ? CURRENCY_STATUS.CHECKOUT
        : count(CURRENCY_STATUS.MANUAL) > 0
          ? CURRENCY_STATUS.MANUAL
          : "blocked",
    // The measurement, with its state. `provenRevenueCents` only carries a
    // number for a single measured currency; a multi-currency ledger is never
    // summed into one figure, and an unread ledger stays null.
    provenRevenue: {
      state: proven.state,
      source: proven.source,
      reason: proven.reason ?? null,
      currencies: proven.currencies,
      netMinor: proven.state === REVENUE_STATE.UNMEASURED ? null : proven.netMinor,
      netCurrency: proven.state === REVENUE_STATE.UNMEASURED ? null : proven.netCurrency,
      netLabel: proven.state === REVENUE_STATE.UNMEASURED ? null : proven.netLabel,
      paidInvoiceCount: proven.paidInvoiceCount,
      invoiceCount: proven.invoiceCount,
      refundCount: proven.refundCount,
    },
    provenRevenueCents:
      proven.state === REVENUE_STATE.UNMEASURED ? null : proven.netMinor,
  };

  const applications = buildApplications(readiness, { issueBlocked });
  const blockers = buildBlockers(readiness, summary);
  const generatedAt = typeof now === "function" ? now() : now;

  return {
    generatedAt,
    provider: readiness.provider,
    summary,
    currencies: rows,
    // Sellability and measured earnings per rollout wave, so "encaissable" and
    // "encaisse" are read side by side instead of being assumed equal.
    revenueByMarket: revenueByMarket(proven, { rows }),
    applications,
    applicationsReady: applications.filter((a) => a.status === "ready").length,
    blockers,
    fastestPath: readiness.fastestPath,
    payment: readiness.payment,
    legal: readiness.legal,
    funnel: readiness.funnel,
    manualIssueBlocked: issueBlocked,
  };
}
