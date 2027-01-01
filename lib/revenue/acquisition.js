// Croisement acquisition × encaissement mesuré.
//
// Deux mesures indépendantes, jamais fusionnées en un chiffre inventé :
//   - le tunnel (`dahka_analytics.events`) compte des actions réellement reçues ;
//   - l'encaissement (`dahka_billing.invoice_ledger`) compte de l'argent réel.
// Si l'une des deux n'a pas pu être lue, le croisement reste `unmeasured` : on
// n'affiche ni zéro, ni taux, ni revenu par visite.
//
// Pur : aucun accès réseau, aucune écriture, aucune conversion de devise.

export const ACQUISITION_NOT_READ = "ACQUISITION_NOT_READ";

export const ACQUISITION_STATE = Object.freeze({
  MEASURED: "measured",
  UNMEASURED: "unmeasured",
});

// Étapes du tunnel, dans l'ordre où un visiteur les traverse. Ce sont les noms
// réellement émis par le client et acceptés par `lib/analytics.js`.
export const FUNNEL_STEPS = Object.freeze([
  "landing_view",
  "pricing_view",
  "order_intent",
  "checkout_started",
  "checkout_success",
]);

export const POST_PURCHASE_STEPS = Object.freeze(["license_activated"]);

function sumCounts(rows) {
  const totals = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const name = String(row?.name ?? "");
    const count = Number(row?.count);
    if (!name || !Number.isFinite(count) || count <= 0) continue;
    totals.set(name, (totals.get(name) ?? 0) + count);
  }
  return totals;
}

function ratio(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return Math.round((numerator / denominator) * 10000) / 10000;
}

// Adaptateur depuis `listFunnelCounters` (lib/funnel.js) : une seule source de
// compteurs pour le marketing et pour le revenu. `configured: false` signifie
// « pas de base », donc « non mesuré », jamais « zéro visite ».
export function acquisitionInputFromCounters(
  counters = {},
  reason = "FUNNEL_NOT_CONFIGURED",
) {
  const configured = counters?.configured === true;
  const rows = Array.isArray(counters?.rows) ? counters.rows : [];
  return {
    measured: configured,
    source: "funnel_daily_counters",
    days: counters?.days ?? null,
    reason: configured ? null : reason,
    rows: configured ? rows.map((row) => ({ name: row.event, count: row.total })) : [],
  };
}

export function buildAcquisitionView({
  funnel = null,
  measured = null,
  steps = FUNNEL_STEPS,
  postPurchase = POST_PURCHASE_STEPS,
} = {}) {
  const funnelMeasured = Boolean(funnel?.measured);
  const totals = funnelMeasured ? sumCounts(funnel?.rows) : new Map();
  const windowDays = Number(funnel?.days) || null;

  const stepView = steps.map((id) => ({
    id,
    // `null` means "not known", which is not the same as "nobody".
    count: funnelMeasured ? totals.get(id) ?? 0 : null,
  }));

  const afterPurchase = postPurchase.map((id) => ({
    id,
    count: funnelMeasured ? totals.get(id) ?? 0 : null,
  }));

  // Un taux n'existe que si les deux comptes qui le composent sont réels.
  const conversions = [];
  for (let index = 1; index < stepView.length; index += 1) {
    const from = stepView[index - 1];
    const to = stepView[index];
    const value =
      from.count === null || to.count === null ? null : ratio(to.count, from.count);
    conversions.push({
      from: from.id,
      to: to.id,
      rate: value,
      reason: value === null ? (funnelMeasured ? "NO_VOLUME" : ACQUISITION_STATE.UNMEASURED) : null,
    });
  }

  const revenueState = measured?.state ?? ACQUISITION_STATE.UNMEASURED;
  const currencies = Array.isArray(measured?.currencies) ? measured.currencies : [];
  const singleCurrency = currencies.length === 1 ? currencies[0] : null;
  const landingViews = stepView[0].count;

  // Un seul cas autorise un revenu par visite : une devise encaissée, un
  // encaissement mesuré et des visites réellement comptées. Sinon, aucun chiffre.
  let revenuePerLandingViewMinor = null;
  let revenuePerLandingViewReason = null;
  if (!funnelMeasured) {
    revenuePerLandingViewReason = ACQUISITION_STATE.UNMEASURED;
  } else if (revenueState !== "measured" || !singleCurrency) {
    revenuePerLandingViewReason = currencies.length > 1 ? "MULTI_CURRENCY" : revenueState;
  } else if (!landingViews) {
    revenuePerLandingViewReason = "NO_VOLUME";
  } else {
    revenuePerLandingViewMinor = Math.round(singleCurrency.netMinor / landingViews);
  }

  return {
    state: funnelMeasured ? ACQUISITION_STATE.MEASURED : ACQUISITION_STATE.UNMEASURED,
    source: funnel?.source ?? null,
    reason: funnelMeasured ? null : funnel?.reason ?? ACQUISITION_NOT_READ,
    windowDays,
    steps: stepView,
    postPurchase: afterPurchase,
    conversions,
    revenue: {
      state: revenueState,
      source: measured?.source ?? null,
      currencies,
      // Un encaissement global n'est pas attribuable à une visite précise.
      revenuePerLandingViewMinor,
      revenuePerLandingViewCurrency: singleCurrency?.currency ?? null,
      revenuePerLandingViewReason,
    },
    notes: [
      // Ces limites sont affichées, pas cachées : sans elles, un taux se lit
      // comme une conversion attribuée alors qu'il ne l'est pas.
      "events-not-people",
      "revenue-not-attributed-to-a-visit",
      "no-currency-conversion",
    ],
  };
}

