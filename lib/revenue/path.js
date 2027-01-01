// Chemin vers un objectif de revenu : convertit un montant cible en unités à
// vendre par canal, à partir du price book réel et des offres de prestation.
// Pur : aucun appel réseau, aucune écriture, aucun prix inventé. Chaque nombre
// est une planification dérivée d'hypothèses explicites, jamais un revenu mesuré.
import { DEFAULT_CURRENCY, getPrice, normalizeCurrency } from "../billing/pricing.js";
import { formatAmount } from "../billing/format.js";
import { getBillingConfig } from "../billing/config.js";
import { SERVICE_OFFERS } from "../services/offers.js";
import { toMinorUnits } from "./model.js";
import { revenueReadiness } from "./readiness.js";

function serviceReferencePrice(id, currency) {
  const offer = SERVICE_OFFERS.find((entry) => entry.id === id);
  const value = offer?.referencePrices?.[String(currency).toUpperCase()];
  return Number.isInteger(value) && value > 0 ? value : null;
}

// Currencies the services price book can actually quote. Services are priced in
// EUR/USD/DZD only; converting them would invent an FX rate.
export const PATH_SERVICE_CURRENCIES = Object.freeze(
  Object.keys(SERVICE_OFFERS[0]?.referencePrices || {}).map((code) => code.toLowerCase()),
);

export const PATH_CHANNELS = Object.freeze([
  Object.freeze({
    id: "pro-yearly",
    label: "Abonnement Pro annuel",
    unit: "abonnement",
    cadence: "recurring",
    kind: "self-serve",
    annualValue: (currency) => getPrice("pro", "yearly", currency),
  }),
  Object.freeze({
    id: "pro-monthly",
    label: "Abonnement Pro mensuel (annualisé)",
    unit: "abonnement",
    cadence: "recurring",
    kind: "self-serve",
    annualValue: (currency) => {
      const monthly = getPrice("pro", "monthly", currency);
      return monthly ? monthly * 12 : null;
    },
  }),
  Object.freeze({
    id: "business",
    label: "Contrat Business négocié (hypothèse de panier)",
    unit: "contrat",
    cadence: "recurring",
    kind: "sales",
    annualValue: (_currency, { dealMonthlyMinor } = {}) =>
      dealMonthlyMinor > 0 ? dealMonthlyMinor * 12 : null,
  }),
  Object.freeze({
    id: "service-website",
    label: "Prestation site web",
    unit: "projet",
    cadence: "one-off",
    kind: "sales",
    annualValue: (currency) => serviceReferencePrice("website", currency),
  }),
  Object.freeze({
    id: "service-automation",
    label: "Prestation automatisation",
    unit: "projet",
    cadence: "one-off",
    kind: "sales",
    annualValue: (currency) => serviceReferencePrice("automation", currency),
  }),
  Object.freeze({
    id: "service-maintenance",
    label: "Maintenance mensuelle (annualisée)",
    unit: "contrat",
    cadence: "recurring",
    kind: "sales",
    annualValue: (currency) => {
      const monthly = serviceReferencePrice("maintenance", currency);
      return monthly ? monthly * 12 : null;
    },
  }),
]);

const CHANNEL_IDS = new Set(PATH_CHANNELS.map((channel) => channel.id));

export const DEFAULT_MIX = Object.freeze({
  "pro-yearly": 0.35,
  "pro-monthly": 0.15,
  business: 0.15,
  "service-website": 0.15,
  "service-automation": 0.1,
  "service-maintenance": 0.1,
});

// Drops unknown keys, ignores non-positive weights and renormalises so the mix
// always sums to 1. An empty or invalid mix falls back to DEFAULT_MIX.
export function normalizeMix(input) {
  const source =
    input && typeof input === "object" && !Array.isArray(input) ? input : DEFAULT_MIX;
  const entries = Object.entries(source)
    .map(([id, value]) => [id, Number(value)])
    .filter(([id, value]) => CHANNEL_IDS.has(id) && Number.isFinite(value) && value > 0);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  if (total <= 0) return { ...DEFAULT_MIX };
  return Object.fromEntries(entries.map(([id, value]) => [id, value / total]));
}

function channelRows({ targetMinor, currency, mix, dealMonthlyMinor, warnings }) {
  const rows = [];
  for (const channel of PATH_CHANNELS) {
    const share = mix[channel.id];
    if (!share) continue;
    const annualValueMinor = channel.annualValue(currency, {
      dealMonthlyMinor,
    });
    if (!Number.isInteger(annualValueMinor) || annualValueMinor <= 0) {
      warnings.push(
        `${channel.id}: aucun prix dans le price book pour ${currency.toUpperCase()}, canal exclu du calcul`,
      );
      continue;
    }
    const unitTargetMinor = targetMinor * share;
    const units = Math.ceil(unitTargetMinor / annualValueMinor);
    rows.push({
      id: channel.id,
      label: channel.label,
      unit: channel.unit,
      cadence: channel.cadence,
      kind: channel.kind,
      share,
      sharePct: Math.round(share * 100),
      annualValueMinor,
      annualValueLabel: formatAmount(annualValueMinor, currency),
      units,
      annualContributionMinor: units * annualValueMinor,
    });
  }
  return rows;
}

export function revenueTechniques({
  readiness,
  currency = DEFAULT_CURRENCY,
  whatsapp = "",
}) {
  const legalReady = readiness.legal.ready;
  const manualReady = readiness.payment.manualReady;
  const checkoutReady = readiness.payment.checkoutReady;
  const yearly = getPrice("pro", "yearly", currency);
  const whatsappReady = Boolean(whatsapp);
  const emails = readiness.retention.emailsEnabled;
  const enforcement = readiness.funnel.enforcement;
  const feed = readiness.affiliate.feedConfigured;
  const serviceSupported = PATH_SERVICE_CURRENCIES.includes(
    String(currency).toLowerCase(),
  );
  const servicesCashLabel = serviceSupported
    ? "un site à 490 € = 49 mois de Pro"
    : `devis chiffrés seulement en ${PATH_SERVICE_CURRENCIES.map((code) => code.toUpperCase()).join("/")}`;
  const servicesLabel = serviceSupported
    ? "Prestations (devis 49–490 €, maintenance 49 €/mois)"
    : "Prestations (devis, maintenance) — chiffrage EUR/USD/DZD seulement";

  const technique = (
    id,
    label,
    ready,
    code,
    nextAction,
    cashLabel,
    takesPayment = true,
  ) => ({
    id,
    label,
    status: ready ? "ready" : "prepared",
    code: ready ? "OK" : code,
    nextAction: ready ? "aucune action code" : nextAction,
    cashLabel,
    takesPayment,
  });

  // Selling without a legal identity is a compliance risk: `billing:preflight`
  // blocks a launch on the six LEGAL_* values, so a monetising technique is only
  // `ready` when those are set, even if the code could already issue a key.
  const monetisingReady = (technical) => technical && legalReady;
  const paymentBlocker = legalReady ? "PAYMENT_PATH_NOT_READY" : "LEGAL_NOT_CONFIGURED";

  return [
    technique(
      "prestations",
      servicesLabel,
      legalReady,
      "LEGAL_NOT_CONFIGURED",
      "poser les six LEGAL_* : sans identité légale, la page /services et /confidentialite restent fermées",
      servicesCashLabel,
    ),
    technique(
      "licence-pro-manuelle",
      "Licence Pro manuelle (clé Ed25519, sans prestataire)",
      monetisingReady(manualReady),
      paymentBlocker,
      legalReady
        ? "MANUAL_LICENSES=true + clé publique Ed25519 + un canal de commande (MANUAL_ORDER_URL, e-mail de vente ou leads + LEGAL_*)"
        : "posez les six LEGAL_* avant d'encaisser, puis ouvrir la licence manuelle",
      "99 €/an encaissés hors ligne, aucun compte marchand",
    ),
    technique(
      "checkout-en-ligne",
      "Paiement en ligne (Stripe/Polar)",
      monetisingReady(checkoutReady),
      paymentBlocker,
      "npm run billing:rollout -- --provider polar --apply puis billing:preflight -- --check-provider",
      "encaisse 24 h/24, seule voie qui passe à l'échelle",
    ),
    technique(
      "prepay-annuel",
      "Prépaie annuel (10 mois pour 12)",
      monetisingReady(Boolean(yearly) && (manualReady || checkoutReady)),
      paymentBlocker,
      "ouvrir une voie de paiement : le CTA annuel est déjà le principal",
      "encaisse 12 mois d'un coup et réduit le churn",
    ),
    technique(
      "b2b-negocie",
      "Business/Enterprise négocié (clé manuelle)",
      monetisingReady(manualReady),
      paymentBlocker,
      "ouvrir la licence manuelle, puis npm run license:issue -- --plan business|enterprise",
      "500 msg/j (5 sièges) jusqu'au contrat sans plafond applicatif",
    ),
    technique(
      "whatsapp",
      "Commande par WhatsApp",
      whatsappReady,
      "WHATSAPP_NOT_CONFIGURED",
      "BILLING_WHATSAPP_NUMBER=<indicatif + numéro, chiffres seulement>",
      "relève le taux de réponse mobile, canal dominant en Algérie",
      false,
    ),
    technique(
      "quota-gratuit",
      "Quota gratuit → relance Pro",
      enforcement,
      "ENFORCEMENT_DISABLED",
      "BILLING_ENFORCEMENT=true avec une voie de paiement ouverte",
      "5 messages offerts puis QUOTA_EXCEEDED et nudge Pro",
      false,
    ),
    technique(
      "relance-impayes",
      "Relance impayés et winback",
      emails,
      "EMAILS_DISABLED",
      "EMAILS_ENABLED=true + EMAIL_WEBHOOK_URL + EMAIL_FROM",
      "protège le MRR existant à coût quasi nul",
      false,
    ),
    {
      id: "catalogue-affilie",
      label: "Catalogue affilié (feed Clic Dino)",
      status: feed ? "ready" : "blocked",
      code: feed ? "OK" : "FEED_NOT_CONFIGURED",
      nextAction: feed
        ? "aucune action code"
        : "fournir CLIC_DINO_FEED_URL et un programme partenaire signé : /produits reste fermé",
      cashLabel: "aucune commission tant que le feed n'existe pas",
      takesPayment: false,
    },
  ];
}

export function buildRevenuePath({
  target = 1000000,
  currency = DEFAULT_CURRENCY,
  mix,
  dealMonthlyMinor = 19900,
  conversionRate = 0.01,
  closeRate = 0.25,
  monthlyVisitors = 3000,
  serviceCapacity = 4,
  env = process.env,
} = {}) {
  const code = normalizeCurrency(currency) || DEFAULT_CURRENCY;
  const targetMinor = Math.max(Math.round(toMinorUnits(target, code)), 0);
  const chosenMix = normalizeMix(mix);
  const warnings = [];

  const channels = channelRows({
    targetMinor,
    currency: code,
    mix: chosenMix,
    dealMonthlyMinor,
    warnings,
  });

  const achievedMinor = channels.reduce(
    (sum, row) => sum + row.annualContributionMinor,
    0,
  );
  const shortfallMinor = Math.max(targetMinor - achievedMinor, 0);
  const surplusMinor = Math.max(achievedMinor - targetMinor, 0);
  if (targetMinor > 0 && surplusMinor > targetMinor * 0.2) {
    warnings.push(
      "Arrondi supérieur important : chaque canal vend au moins une unité, la cible est trop petite pour ce mix — remontez --target ou réduisez le nombre de canaux",
    );
  }
  const recurringAnnualMinor = channels
    .filter((row) => row.cadence === "recurring")
    .reduce((sum, row) => sum + row.annualContributionMinor, 0);
  const oneOffMinor = achievedMinor - recurringAnnualMinor;

  const selfServeUnits = channels
    .filter((row) => row.kind === "self-serve")
    .reduce((sum, row) => sum + row.units, 0);
  const salesUnits = channels
    .filter((row) => row.kind === "sales")
    .reduce((sum, row) => sum + row.units, 0);

  const visitorsNeeded =
    conversionRate > 0 ? Math.ceil(selfServeUnits / conversionRate) : null;
  const quotesNeeded = closeRate > 0 ? Math.ceil(salesUnits / closeRate) : null;

  const newCustomersPerMonth = monthlyVisitors * conversionRate;
  const monthsSelfServe =
    selfServeUnits === 0
      ? 0
      : newCustomersPerMonth > 0
        ? Math.ceil(selfServeUnits / newCustomersPerMonth)
        : null;
  const monthsServices =
    salesUnits === 0
      ? 0
      : serviceCapacity > 0
        ? Math.ceil(salesUnits / serviceCapacity)
        : null;
  const monthValues = [];
  if (selfServeUnits > 0) monthValues.push(monthsSelfServe);
  if (salesUnits > 0) monthValues.push(monthsServices);
  const months = monthValues.every((value) => typeof value === "number")
    ? Math.max(0, ...monthValues)
    : null;
  if (months === null) {
    warnings.push(
      "Délai non calculable : renseignez --visitors (visiteurs/mois), --conversion, --close ou --capacity",
    );
  }

  const readiness = revenueReadiness({ env });
  const config = getBillingConfig(env);
  const techniques = revenueTechniques({
    readiness,
    currency: code,
    whatsapp: config.whatsapp,
  });
  if (warnings.some((line) => line.includes("aucun prix"))) {
    warnings.push(
      `Prestations chiffrées seulement en ${PATH_SERVICE_CURRENCIES.map((c) => c.toUpperCase()).join("/")} : aucune conversion de devise n'est inventée`,
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    currency: code,
    targetMinor,
    targetLabel: formatAmount(targetMinor, code),
    mix: chosenMix,
    channels,
    totals: {
      units: channels.reduce((sum, row) => sum + row.units, 0),
      achievedMinor,
      achievedLabel: formatAmount(achievedMinor, code),
      shortfallMinor,
      surplusMinor,
      recurringAnnualMinor,
      recurringAnnualLabel: formatAmount(recurringAnnualMinor, code),
      oneOffMinor,
      oneOffLabel: formatAmount(oneOffMinor, code),
    },
    funnel: {
      selfServeUnits,
      salesUnits,
      conversionRate,
      closeRate,
      visitorsNeeded,
      quotesNeeded,
      monthlyVisitors,
      serviceCapacity,
    },
    timing: {
      months,
      monthsSelfServe,
      monthsServices,
      perMonthSelfServe:
        monthsSelfServe && monthsSelfServe > 0
          ? Math.ceil(selfServeUnits / monthsSelfServe)
          : 0,
      perMonthServices:
        monthsServices && monthsServices > 0 ? Math.ceil(salesUnits / monthsServices) : 0,
    },
    techniques,
    readiness: {
      fastestPath: readiness.fastestPath,
      legal: readiness.legal,
      manualReady: readiness.payment.manualReady,
      checkoutReady: readiness.payment.checkoutReady,
    },
    assumptions: [
      `Objectif ${formatAmount(targetMinor, code)} de revenu annuel (planification, pas une mesure)`,
      `Conversion visiteur → client : ${(conversionRate * 100).toFixed(1)} %`,
      `Devis → client : ${(closeRate * 100).toFixed(1)} %`,
      `Visiteurs par mois : ${monthlyVisitors}`,
      `Capacité de livraison des prestations : ${serviceCapacity} projet(s)/mois`,
      `Panier Business : ${formatAmount(dealMonthlyMinor, code)}/mois (hypothèse --deal, aucun prix au price book)`,
    ],
    warnings,
    // A target is not a measurement: this report never reports revenue.
    provenRevenueMinor: null,
  };
}
