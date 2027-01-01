// Per-market launch gates for the international price book.
//
// docs/MONETIZATION-ROLLOUT.md describes five waves in prose. This module turns
// them into an executable gate per currency: what is already chargeable, which
// provider key is missing, and the exact ordered steps left. Pure: reads only the
// passed env object. Proven revenue is 0 by definition — a gate is not a sale.

import { getBillingConfig } from "./config.js";
import { coverageReport } from "./coverage.js";
import { getPrice, PRICE_BOOK, normalizeCurrency } from "./pricing.js";
import { hasManualOrderChannel } from "./readiness.js";
import { getLegalConfig } from "../legal/config.js";

export const MARKET_STATUS = Object.freeze({
  CHECKOUT: "checkout",
  MANUAL: "manual",
  PREPARED: "prepared",
  BLOCKED: "blocked",
});

// Ordered rollout. Every price-book currency must appear exactly once; the
// engine refuses an incomplete or duplicated table instead of guessing a wave.
export const MARKET_WAVES = Object.freeze([
  Object.freeze({
    wave: 1,
    id: "eurozone",
    label: "Zone euro",
    currencies: Object.freeze(["eur"]),
    locales: Object.freeze(["fr", "en", "es", "pt"]),
    countries: Object.freeze([
      "FR",
      "BE",
      "NL",
      "DE",
      "ES",
      "IT",
      "PT",
      "IE",
      "AT",
      "FI",
      "GR",
      "LU",
    ]),
    taxNote:
      "TVA UE via Stripe Tax ou Polar MoR; traitement à confirmer avec un comptable.",
  }),
  Object.freeze({
    wave: 2,
    id: "hard-currency",
    label: "Devises fortes anglophones et CHF",
    currencies: Object.freeze(["usd", "gbp", "chf", "cad", "aud", "nzd"]),
    locales: Object.freeze(["en", "fr"]),
    countries: Object.freeze(["US", "GB", "CH", "CA", "AU", "NZ"]),
    taxNote: "Taxes locales (sales tax / GST) à confirmer; Stripe Tax ou Polar MoR.",
  }),
  Object.freeze({
    wave: 3,
    id: "gulf",
    label: "Golfe (ARPU élevé)",
    currencies: Object.freeze(["aed", "sar", "qar", "kwd", "bhd", "omr", "jod"]),
    locales: Object.freeze(["ar", "en"]),
    countries: Object.freeze(["AE", "SA", "QA", "KW", "BH", "OM", "JO"]),
    taxNote: "TVA/GST propre à chaque État du CCG; à confirmer avant activation.",
  }),
  Object.freeze({
    wave: 4,
    id: "maghreb",
    label: "Maghreb",
    currencies: Object.freeze(["dzd", "mad", "tnd"]),
    locales: Object.freeze(["ar", "fr", "dz"]),
    countries: Object.freeze(["DZ", "MA", "TN"]),
    taxNote:
      "Stripe ne peut pas encaisser en Algérie; Polar (marchand de référence) requis.",
  }),
  Object.freeze({
    wave: 5,
    id: "long-tail",
    label: "Longue traîne",
    currencies: Object.freeze([
      "egp",
      "inr",
      "pkr",
      "brl",
      "mxn",
      "zar",
      "ngn",
      "kes",
      "xof",
      "try",
      "pln",
      "sek",
      "dkk",
      "nok",
      "czk",
      "huf",
      "ron",
    ]),
    locales: Object.freeze(["en", "fr", "es", "pt"]),
    countries: Object.freeze([
      "EG",
      "IN",
      "PK",
      "BR",
      "MX",
      "ZA",
      "NG",
      "KE",
      "SN",
      "TR",
      "PL",
      "SE",
      "DK",
      "NO",
      "CZ",
      "HU",
      "RO",
    ]),
    taxNote: "Traitement fiscal local à valider marché par marché avant activation.",
  }),
]);

const PRIMARY_COUNTRY = Object.freeze({
  eur: "FR",
  usd: "US",
  gbp: "GB",
  chf: "CH",
  cad: "CA",
  aud: "AU",
  nzd: "NZ",
  aed: "AE",
  sar: "SA",
  qar: "QA",
  kwd: "KW",
  bhd: "BH",
  omr: "OM",
  jod: "JO",
  dzd: "DZ",
  mad: "MA",
  tnd: "TN",
  egp: "EG",
  inr: "IN",
  pkr: "PK",
  brl: "BR",
  mxn: "MX",
  zar: "ZA",
  ngn: "NG",
  kes: "KE",
  xof: "SN",
  try: "TR",
  pln: "PL",
  sek: "SE",
  dkk: "DK",
  nok: "NO",
  czk: "CZ",
  huf: "HU",
  ron: "RO",
});

const PROVIDER_PREFIX = Object.freeze({
  stripe: "STRIPE_PRICE",
  polar: "POLAR_PRODUCT",
});

function priceBookCurrencies() {
  return Object.keys(PRICE_BOOK.plans.pro.monthly).map((code) => normalizeCurrency(code));
}

// One entry per price-book currency. Throws on a missing or duplicated currency
// so a new price-book row cannot silently ship without a market gate.
export function listMarkets() {
  const expected = priceBookCurrencies();
  const seen = new Map();
  for (const wave of MARKET_WAVES) {
    for (const currency of wave.currencies) {
      if (seen.has(currency)) throw new Error(`duplicate market currency: ${currency}`);
      seen.set(currency, wave);
    }
  }
  for (const currency of expected) {
    if (!seen.has(currency)) throw new Error(`currency without market: ${currency}`);
  }
  if (seen.size !== expected.length) {
    throw new Error(
      `market table covers ${seen.size} currencies, price book has ${expected.length}`,
    );
  }

  return expected.map((currency) => {
    const wave = seen.get(currency);
    return Object.freeze({
      currency,
      wave: wave.wave,
      market: wave.id,
      marketLabel: wave.label,
      primaryCountry: PRIMARY_COUNTRY[currency] || null,
      countries: wave.countries,
      locales: wave.locales,
      taxNote: wave.taxNote,
      monthlyAmount: getPrice("pro", "monthly", currency),
      yearlyAmount: getPrice("pro", "yearly", currency),
    });
  });
}

function keyFor(provider, interval, currency, defaultCurrency) {
  const prefix = PROVIDER_PREFIX[provider] || PROVIDER_PREFIX.stripe;
  const suffix = currency === defaultCurrency ? "" : `_${currency.toUpperCase()}`;
  return `${prefix}_PRO_${interval.toUpperCase()}${suffix}`;
}

function resolveProvider(env, provider) {
  if (provider === "stripe" || provider === "polar") return provider;
  return env.BILLING_PROVIDER === "polar" ? "polar" : "stripe";
}

export function marketReadiness({ env = process.env, provider, currency, keyState = null } = {}) {
  const code = normalizeCurrency(currency);
  const market = listMarkets().find((entry) => entry.currency === code);
  if (!market) throw new Error(`unknown market currency: ${currency}`);

  const chosen = resolveProvider(env, provider);
  const config = getBillingConfig(env);
  const legal = getLegalConfig(env);
  const consumerMediationRequired = legal.country.toLowerCase() === "france";
  const consumerMediationReady =
    !consumerMediationRequired || legal.consumerMediationConfigured;
  const salesLegalReady = legal.configured && consumerMediationReady;
  const defaultCurrency =
    normalizeCurrency(env.BILLING_CURRENCY) || PRICE_BOOK.defaultCurrency;

  const coverage = coverageReport({ env, provider: chosen, currencies: [code] });
  const row = coverage.rows[0];
  const orderChannel = hasManualOrderChannel({
    orderUrl: config.manualOrderConfigured,
    salesEmail: config.salesEmail,
    leadsConfigured: Boolean(String(env.LEADS_WEBHOOK_URL || "").trim()),
    legalConfigured: salesLegalReady,
  });
  const manualLive = config.manualReady && orderChannel;
  // A public key with no matching private key makes the manual channel a
  // promise, not a channel: the price and the order link are ready but no
  // licence can be issued. Reporting MANUAL here would contradict
  // revenue:flow, which downgrades the same market to PREPARED.
  const issueBlocked = Boolean(keyState && !keyState.matches);

  const status =
    row.sellable && salesLegalReady
      ? MARKET_STATUS.CHECKOUT
      : row.manualSellable && manualLive && !issueBlocked
        ? MARKET_STATUS.MANUAL
        : row.manualSellable || row.sellable
          ? MARKET_STATUS.PREPARED
          : MARKET_STATUS.BLOCKED;

  // Blockers are scoped to the channel they actually block. A missing provider
  // price stops online checkout but not an offline manual licence, which is why
  // billing:preflight reports MANUAL_ONLY as a warning. Conflating the two made
  // a production that can already sell look blocked.
  const blockers = [];
  if (!legal.configured) {
    blockers.push({
      code: "LEGAL_NOT_CONFIGURED",
      channel: "any",
      owner: "owner",
      detail: `${legal.missing.length} of 6 LEGAL_* values missing`,
    });
  }
  if (consumerMediationRequired && !legal.consumerMediationConfigured) {
    blockers.push({
      code: "CONSUMER_MEDIATOR_NOT_CONFIGURED",
      channel: "any",
      owner: "owner",
      detail:
        "LEGAL_MEDIATOR_NAME, LEGAL_MEDIATOR_ADDRESS and a verified HTTPS LEGAL_MEDIATOR_URL are required for French consumer sales",
    });
  }
  if (!row.sellable) {
    blockers.push({
      code: "PROVIDER_PRICE_MISSING",
      channel: "online",
      owner: "owner",
      detail: row.missingKeys.join(", "),
    });
  }
  if (config.manualLicenses && !config.manualReady) {
    blockers.push({
      code: "MANUAL_KEY_NOT_CONFIGURED",
      channel: "manual",
      owner: "owner",
      detail: "MANUAL_LICENSE_PUBLIC_KEY or a 32+ char BILLING_COOKIE_SECRET",
    });
  }
  if (config.manualLicenses && config.manualReady && !orderChannel) {
    blockers.push({
      code: "ORDER_CHANNEL_MISSING",
      channel: "manual",
      owner: "owner",
      detail: "MANUAL_ORDER_URL, BILLING_SALES_EMAIL or LEADS_WEBHOOK_URL with LEGAL_*",
    });
  }
  if (manualLive && issueBlocked) {
    blockers.push({
      code: "MANUAL_KEY_UNUSABLE",
      channel: "manual",
      owner: "owner",
      detail:
        keyState.code ||
        "the configured public key has no matching private key, so no licence can be signed",
    });
  }
  const activeChannel =
    status === MARKET_STATUS.CHECKOUT
      ? "online"
      : status === MARKET_STATUS.MANUAL
        ? "manual"
        : row.sellable
          ? "online"
          : "manual";
  const channelBlockers = blockers.filter(
    (blocker) => blocker.channel === "any" || blocker.channel === activeChannel,
  );

  const setupCommand =
    chosen === "polar"
      ? `npm run polar:setup -- --currencies ${code} --apply`
      : `npm run stripe:setup -- --currencies=${code} --apply`;
  const monthlyKey = keyFor(chosen, "monthly", code, defaultCurrency);
  const yearlyKey = keyFor(chosen, "yearly", code, defaultCurrency);

  const steps =
    status === MARKET_STATUS.CHECKOUT
      ? [
          `Charge online through ${chosen} with ${monthlyKey} / ${yearlyKey}.`,
          `Confirm the tax treatment for ${market.countries.join(", ")}.`,
          `Market the local price in ${market.primaryCountry || "this market"}.`,
        ]
      : [
          `${setupCommand} (sandbox first).`,
          `Set ${row.missingKeys.join(" and ")} from the printed output.`,
          `npm run pricing:coverage -- --currencies ${code} (must show YES).`,
          "npm run billing:preflight -- --check-provider (provider IDs verified live).",
          `Confirm the tax treatment: ${market.taxNote}`,
          consumerMediationRequired && !legal.consumerMediationConfigured
            ? "Select the competent consumer mediator and set LEGAL_MEDIATOR_NAME, LEGAL_MEDIATOR_ADDRESS and LEGAL_MEDIATOR_URL before French consumer sales."
            : manualLive
              ? "Manual channel already live: sell offline and issue the key with npm run license:issue."
              : "Set the six LEGAL_* identity values together, then deploy before taking money.",
        ];

  return {
    ...market,
    provider: chosen,
    status,
    activeChannel,
    chargeableNow: status === MARKET_STATUS.CHECKOUT || status === MARKET_STATUS.MANUAL,
    // Ready to take money on its own channel: every blocker left must concern
    // the other channel only.
    readyOnActiveChannel: channelBlockers.length === 0,
    onlineSellable: row.sellable,
    manualCapable: row.manualSellable,
    manualLive,
    providerKeys: { monthly: monthlyKey, yearly: yearlyKey },
    missingKeys: row.missingKeys,
    blockers,
    steps,
  };
}

export function planMarketLaunch({
  env = process.env,
  provider,
  currencies,
  keyState = null,
} = {}) {
  const chosen = resolveProvider(env, provider);
  // Validate before deduplicating: normalizeCurrency() returns null for an
  // unsupported code, and filtering first silently turned a typo into "all".
  const rawRequested = currencies && currencies.length ? currencies : null;
  const normalized = rawRequested
    ? rawRequested.map((code) => normalizeCurrency(code))
    : null;
  const invalid = rawRequested
    ? rawRequested.filter((_, index) => !normalized[index])
    : [];
  if (invalid.length) throw new Error(`unknown market currency: ${invalid.join(", ")}`);
  const requested = normalized ? [...new Set(normalized)] : null;

  const issueBlocked = Boolean(keyState && !keyState.matches);
  const markets = (requested || listMarkets().map((entry) => entry.currency))
    .map((code) => marketReadiness({ env, provider: chosen, currency: code, keyState }))
    .sort((a, b) => a.wave - b.wave || a.currency.localeCompare(b.currency));

  const count = (status) => markets.filter((entry) => entry.status === status).length;
  const chargeable = markets.filter((entry) => entry.chargeableNow);
  const ready = chargeable.filter((entry) => entry.readyOnActiveChannel);
  const firstMarket = issueBlocked ? null : ready[0] || null;

  const byWave = MARKET_WAVES.map((wave) => {
    const members = markets.filter((entry) => entry.wave === wave.wave);
    return {
      wave: wave.wave,
      id: wave.id,
      label: wave.label,
      total: members.length,
      chargeable: members.filter((entry) => entry.chargeableNow).length,
    };
  });

  const legal = getLegalConfig(env);

  return {
    provider: chosen,
    markets,
    summary: {
      // A local audit reads process.env + vercel.json only. LEGAL_* set in the
      // Vercel dashboard are invisible here, so this flag lets a caller say
      // "blocked locally, possibly live in production" instead of lying.
      legalConfigured: legal.configured,
      consumerMediationConfigured:
        legal.country.toLowerCase() !== "france" || legal.consumerMediationConfigured,
      total: markets.length,
      checkout: count(MARKET_STATUS.CHECKOUT),
      manual: count(MARKET_STATUS.MANUAL),
      prepared: count(MARKET_STATUS.PREPARED),
      blocked: count(MARKET_STATUS.BLOCKED),
      chargeable: chargeable.length,
      // Ready to charge on the channel each market actually uses. Legal
      // identity always applies; a missing provider price only blocks online.
      strictReady: markets.filter(
        (entry) => entry.chargeableNow && entry.readyOnActiveChannel,
      ).length,
    },
    byWave,
    firstMarket: firstMarket ? firstMarket.currency : null,
    manualIssueBlocked: issueBlocked,
    provenRevenueCents: 0,
  };
}
