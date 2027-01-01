// Revenus réellement mesurés dans le registre de facturation.
//
// Trois états, jamais confondus :
//   measured   = le registre a été lu et contient au moins un montant encaissé
//                ou remboursé. Les nombres affichés viennent du registre.
//   empty      = le registre a été lu et ne contient aucun encaissement.
//   unmeasured = le registre n'a pas pu être lu. On ne sait pas, donc on
//                n'affiche pas 0 comme un résultat.
//
// Pur : aucun appel réseau, aucune écriture. Les montants restent dans l'unité
// mineure exacte de leur devise et ne sont jamais additionnés entre devises :
// un total multi-devises exigerait un taux de change inventé.

import { formatAmount } from "../billing/format.js";
import { summarizeFinance } from "../finance/summary.js";

export const REVENUE_STATE = Object.freeze({
  MEASURED: "measured",
  EMPTY: "empty",
  UNMEASURED: "unmeasured",
});

function emptyResult({ state, source }) {
  return {
    state,
    source,
    currencies: [],
    invoiceCount: 0,
    paidInvoiceCount: 0,
    refundCount: 0,
    // Un total n'est publié que pour une devise unique réellement mesurée.
    netMinor: null,
    netCurrency: null,
    netLabel: null,
  };
}

export function measureRevenue({
  invoices = [],
  refunds = [],
  available = true,
  source = null,
} = {}) {
  if (!available) {
    return emptyResult({ state: REVENUE_STATE.UNMEASURED, source });
  }

  const list = Array.isArray(invoices) ? invoices : [];
  const refundList = Array.isArray(refunds) ? refunds : [];
  const summary = summarizeFinance({
    invoices: list,
    refunds: refundList,
    subscriptionCounts: [],
  });

  const currencies = summary.currencies.map((row) => {
    const code = row.currency.toLowerCase();
    return {
      currency: code,
      paidMinor: row.paidCents,
      refundedMinor: row.refundedCents,
      netMinor: row.netCents,
      invoiceCount: row.invoiceCount,
      refundCount: row.refundCount,
      netLabel: formatAmount(row.netCents, code),
    };
  });

  const hasMoney = currencies.some(
    (row) => row.paidMinor > 0 || row.refundedMinor > 0,
  );
  const state = hasMoney ? REVENUE_STATE.MEASURED : REVENUE_STATE.EMPTY;
  const single = currencies.length === 1 ? currencies[0] : null;

  return {
    state,
    source,
    currencies,
    invoiceCount: list.length,
    paidInvoiceCount: list.filter((invoice) => invoice?.status === "paid").length,
    refundCount: refundList.length,
    netMinor: single ? single.netMinor : null,
    netCurrency: single ? single.currency : null,
    netLabel: single ? single.netLabel : null,
  };
}

// Public projection of a measurement. Amounts are published only when the owner
// explicitly opts in (`exposeAmounts`), and only for a real measurement: the
// state, the reason and the invoice counts are always available because they say
// whether a figure exists at all.
export function publicRevenueView(measured, { exposeAmounts = false } = {}) {
  const state = measured?.state ?? REVENUE_STATE.UNMEASURED;
  const measuredState = state === REVENUE_STATE.MEASURED;
  const publishAmounts = exposeAmounts && measuredState && Array.isArray(measured?.currencies);
  return {
    state,
    source: measured?.source ?? null,
    reason: measured?.reason ?? null,
    paidInvoiceCount: measured?.paidInvoiceCount ?? 0,
    invoiceCount: measured?.invoiceCount ?? 0,
    refundCount: measured?.refundCount ?? 0,
    amountsPublished: Boolean(publishAmounts),
    currencies: publishAmounts
      ? measured.currencies.map((row) => ({
          currency: row.currency,
          paidMinor: row.paidMinor,
          refundedMinor: row.refundedMinor,
          netMinor: row.netMinor,
          netLabel: row.netLabel,
        }))
      : [],
  };
}
