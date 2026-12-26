// DAHKA FIN-LOG — simulateur de flux financier sur 12 mois.
//
// Simulation d'hypothèses, jamais un revenu réel : les revenus prouvés
// DAHKA sont de 0,00 € à ce jour. Prix d'offre réels du dépôt uniquement :
// pilote Commerce Guardian 149 € (paiement unique), paliers de
// surveillance 9/19/29 €/mois (source unique lib/commerce-guardian/tiers.js),
// produit ProofFlow 49 € au catalogue. Aucun paiement n'est déclenché.
//
// Hypothèses du modèle, écrites sur la page : pilotes et ventes ProofFlow
// encaissés le mois de la vente ; un pilote converti devient abonné le mois
// suivant ; aucun désabonnement (churn 0) ; abonnés en valeur attendue
// (fractionnaire, pas des personnes arrondies) ; coûts constants.
// Chaque mois est calculé par le moteur FIN-LOG réel (computeLedger) :
// MRR, marge, combustion nette et piste viennent de lui, pas d'une copie.

import { computeLedger } from "../apps/fin-log.js";
import { AppInputError, asNumber, round2 } from "../apps/validation.js";
import { GUARDIAN_TIERS } from "../commerce-guardian/tiers.js";

export const PILOT_PRICE_EUR = 149;
export const PROOFFLOW_PRICE_EUR = 49;
export const SIMULATION_MONTHS = 12;

// Trois scénarios = hypothèses étiquetées, pas des prévisions.
export const CASHFLOW_SCENARIOS = Object.freeze({
  prudent: Object.freeze({
    pilotsPerMonth: 1,
    conversionPercent: 10,
    tierShares: Object.freeze({ essentiel: 70, croissance: 20, pro: 10 }),
    proofflowPerMonth: 0,
    monthlyCostsEur: 150,
    startingCashEur: 1000,
  }),
  central: Object.freeze({
    pilotsPerMonth: 3,
    conversionPercent: 25,
    tierShares: Object.freeze({ essentiel: 50, croissance: 35, pro: 15 }),
    proofflowPerMonth: 1,
    monthlyCostsEur: 300,
    startingCashEur: 3000,
  }),
  ambitieux: Object.freeze({
    pilotsPerMonth: 8,
    conversionPercent: 40,
    tierShares: Object.freeze({ essentiel: 30, croissance: 40, pro: 30 }),
    proofflowPerMonth: 4,
    monthlyCostsEur: 800,
    startingCashEur: 5000,
  }),
});

export const CASHFLOW_DEFAULTS = CASHFLOW_SCENARIOS.central;

function readInput(input) {
  const shares = input.tierShares ?? {};
  const values = {
    pilotsPerMonth: asNumber(input.pilotsPerMonth, {
      name: "pilotsPerMonth",
      min: 0,
      max: 10000,
    }),
    conversionPercent: asNumber(input.conversionPercent, {
      name: "conversionPercent",
      min: 0,
      max: 100,
    }),
    tierShares: Object.fromEntries(
      GUARDIAN_TIERS.map((tier) => [
        tier.id,
        asNumber(shares[tier.id], {
          name: `tierShares.${tier.id}`,
          min: 0,
          max: 100,
        }),
      ]),
    ),
    proofflowPerMonth: asNumber(input.proofflowPerMonth, {
      name: "proofflowPerMonth",
      min: 0,
      max: 10000,
    }),
    monthlyCostsEur: asNumber(input.monthlyCostsEur, {
      name: "monthlyCostsEur",
      min: 0,
      max: 1000000,
    }),
    startingCashEur: asNumber(input.startingCashEur, {
      name: "startingCashEur",
      min: 0,
      max: 100000000,
    }),
  };
  const shareTotal = Object.values(values.tierShares).reduce(
    (total, share) => total + share,
    0,
  );
  if (Math.abs(shareTotal - 100) > 0.01) {
    throw new AppInputError(
      "La répartition des paliers doit totaliser 100 %.",
      "TIER_SHARES_NOT_100",
    );
  }
  return values;
}

export function simulateCashflow(input = CASHFLOW_DEFAULTS) {
  const values = readInput(input);
  const subscribers = Object.fromEntries(GUARDIAN_TIERS.map((tier) => [tier.id, 0]));
  let cashCents = Math.round(values.startingCashEur * 100);
  let previousPilots = 0;
  const months = [];

  for (let month = 1; month <= SIMULATION_MONTHS; month += 1) {
    // Conversion du mois précédent : l'abonnement démarre après le pilote.
    const newSubscribers = previousPilots * (values.conversionPercent / 100);
    for (const tier of GUARDIAN_TIERS) {
      subscribers[tier.id] += newSubscribers * (values.tierShares[tier.id] / 100);
    }

    const pilotRevenueCents = Math.round(values.pilotsPerMonth * PILOT_PRICE_EUR * 100);
    const proofflowRevenueCents = Math.round(
      values.proofflowPerMonth * PROOFFLOW_PRICE_EUR * 100,
    );
    const tierRevenueCents = Object.fromEntries(
      GUARDIAN_TIERS.map((tier) => [
        tier.id,
        Math.round(subscribers[tier.id] * tier.priceEur * 100),
      ]),
    );

    // Moteur FIN-LOG réel : abonnements = factures mensuelles payées,
    // pilote et ProofFlow = paiements uniques payés.
    const ledger = computeLedger({
      invoices: [
        ...GUARDIAN_TIERS.filter((tier) => tierRevenueCents[tier.id] > 0).map((tier) => ({
          amountCents: tierRevenueCents[tier.id],
          currency: "EUR",
          status: "paid",
          interval: "monthly",
        })),
        ...(pilotRevenueCents > 0
          ? [
              {
                amountCents: pilotRevenueCents,
                currency: "EUR",
                status: "paid",
                interval: "oneoff",
              },
            ]
          : []),
        ...(proofflowRevenueCents > 0
          ? [
              {
                amountCents: proofflowRevenueCents,
                currency: "EUR",
                status: "paid",
                interval: "oneoff",
              },
            ]
          : []),
      ],
      monthlyCostsEur: values.monthlyCostsEur,
      cashEur: Math.max(0, cashCents) / 100,
    });

    const subscriptionRevenueCents = ledger.mrrCents;
    const totalRevenueCents =
      pilotRevenueCents + subscriptionRevenueCents + proofflowRevenueCents;
    const costsCents = ledger.monthlyCostsCents;
    const netFlowCents = totalRevenueCents - costsCents;
    const startingCashCents = cashCents;
    cashCents += netFlowCents;

    // Piste en fin de mois, sémantique FIN-LOG : combustion nette
    // (coûts − MRR) ; rentable en récurrent = pas de limite (null) ;
    // trésorerie épuisée = 0, jamais un nombre négatif flatteur.
    const runwayMonths =
      ledger.netBurnCents === null || ledger.netBurnCents <= 0
        ? null
        : cashCents <= 0
          ? 0
          : round2(cashCents / ledger.netBurnCents);

    months.push({
      month,
      pilots: values.pilotsPerMonth,
      newSubscribers: round2(newSubscribers),
      subscribers: round2(
        Object.values(subscribers).reduce((total, count) => total + count, 0),
      ),
      subscribersByTier: Object.fromEntries(
        Object.entries(subscribers).map(([id, count]) => [id, round2(count)]),
      ),
      pilotRevenueCents,
      subscriptionRevenueCents,
      proofflowRevenueCents,
      totalRevenueCents,
      costsCents,
      netFlowCents,
      startingCashCents,
      cashCents,
      mrrCents: ledger.mrrCents,
      marginCents: ledger.marginCents,
      netBurnCents: ledger.netBurnCents,
      runwayMonths,
      warnings: ledger.warnings,
    });
    previousPilots = values.pilotsPerMonth;
  }

  const sum = (key) => months.reduce((total, row) => total + row[key], 0);
  const last = months[months.length - 1];
  const breakEven = months.find((row) => row.netFlowCents >= 0);

  return {
    input: values,
    prices: {
      pilotEur: PILOT_PRICE_EUR,
      proofflowEur: PROOFFLOW_PRICE_EUR,
      tiers: GUARDIAN_TIERS.map((tier) => ({
        id: tier.id,
        priceEur: tier.priceEur,
      })),
    },
    months,
    totals: {
      pilotRevenueCents: sum("pilotRevenueCents"),
      subscriptionRevenueCents: sum("subscriptionRevenueCents"),
      proofflowRevenueCents: sum("proofflowRevenueCents"),
      totalRevenueCents: sum("totalRevenueCents"),
      costsCents: sum("costsCents"),
      netFlowCents: sum("netFlowCents"),
    },
    summary: {
      startingCashCents: Math.round(values.startingCashEur * 100),
      finalCashCents: last.cashCents,
      minCashCents: Math.min(...months.map((row) => row.cashCents)),
      finalMrrCents: last.mrrCents,
      finalSubscribers: last.subscribers,
      finalRunwayMonths: last.runwayMonths,
      breakEvenMonth: breakEven ? breakEven.month : null,
      cashExhaustedMonth: months.find((row) => row.cashCents <= 0)?.month ?? null,
    },
  };
}
