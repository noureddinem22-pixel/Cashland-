import { AppInputError, asEnum, asList, asNumber, round2 } from "./validation.js";

const STATUSES = ["paid", "open", "failed"];
const INTERVALS = ["monthly", "yearly", "oneoff"];

export function computeLedger(input = {}) {
  const raw = asList(input.invoices, { name: "invoices", max: 1000, min: 0 });
  const monthlyCostsEur = asNumber(input.monthlyCostsEur, {
    name: "monthlyCostsEur",
    min: 0,
    max: 1000000,
    required: false,
    fallback: 0,
  });
  const cashEur = asNumber(input.cashEur, {
    name: "cashEur",
    min: 0,
    max: 100000000,
    required: false,
    fallback: 0,
  });

  const currencies = new Set();
  const invoices = raw.map((invoice, index) => {
    const amountCents = asNumber(invoice?.amountCents, {
      name: `invoices[${index}].amountCents`,
      min: 0,
      max: 100000000,
      integer: true,
    });
    const currency =
      invoice?.currency === undefined || invoice?.currency === null
        ? "EUR"
        : String(invoice.currency).trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new AppInputError(
        `invoices[${index}].currency doit être un code ISO à trois lettres.`,
      );
    }
    const status = asEnum(invoice?.status, STATUSES, {
      name: `invoices[${index}].status`,
    });
    const interval = asEnum(invoice?.interval, INTERVALS, {
      name: `invoices[${index}].interval`,
      fallback: "oneoff",
    });
    currencies.add(currency);
    return { amountCents, currency, status, interval };
  });

  if (currencies.size > 1) {
    throw new AppInputError(
      "Les factures doivent partager une seule devise.",
      "MIXED_CURRENCY",
    );
  }
  const currency = currencies.size === 1 ? [...currencies][0] : "EUR";
  const paid = invoices.filter((invoice) => invoice.status === "paid");
  const paidCents = paid.reduce((total, invoice) => total + invoice.amountCents, 0);
  const openCents = invoices
    .filter((invoice) => invoice.status === "open")
    .reduce((total, invoice) => total + invoice.amountCents, 0);
  const failedCents = invoices
    .filter((invoice) => invoice.status === "failed")
    .reduce((total, invoice) => total + invoice.amountCents, 0);

  const mrrCents = paid.reduce((total, invoice) => {
    if (invoice.interval === "monthly") return total + invoice.amountCents;
    if (invoice.interval === "yearly") return total + invoice.amountCents / 12;
    return total;
  }, 0);
  const arrCents = mrrCents * 12;
  const monthlyCostsCents = Math.round(monthlyCostsEur * 100);
  const marginCents =
    currency === "EUR" ? Math.round(mrrCents) - monthlyCostsCents : null;
  const marginPercent =
    marginCents === null || mrrCents <= 0
      ? null
      : round2((marginCents / mrrCents) * 100);
  // Runway is driven by net burn (costs minus recurring revenue), not by
  // gross costs: a profitable ledger has no runway limit. Net burn is only
  // computable in EUR, since costs and cash are declared in EUR and no
  // currency conversion is performed.
  const netBurnCents =
    currency === "EUR" ? monthlyCostsCents - Math.round(mrrCents) : null;
  const runwayMonths =
    netBurnCents === null
      ? monthlyCostsCents > 0
        ? round2((cashEur * 100) / monthlyCostsCents)
        : null
      : netBurnCents > 0
        ? round2((cashEur * 100) / netBurnCents)
        : null;
  const billedCents = paidCents + openCents + failedCents;
  const collectionRatePercent =
    billedCents > 0 ? round2((paidCents / billedCents) * 100) : null;

  const warnings = [];
  if (failedCents > 0) warnings.push("FAILED_INVOICES");
  if (openCents > 0) warnings.push("OPEN_INVOICES");
  if (marginCents !== null && marginCents < 0) warnings.push("NEGATIVE_MARGIN");
  if (currency !== "EUR") warnings.push("MARGIN_REQUIRES_EUR");
  // Outside EUR the runway divides cash by gross EUR costs only (recurring
  // revenue in another currency is never converted): label it so a short
  // runway is not read as net burn.
  if (currency !== "EUR" && runwayMonths !== null) {
    warnings.push("RUNWAY_GROSS_COSTS_ONLY");
  }
  if (runwayMonths !== null && runwayMonths < 6) warnings.push("LOW_RUNWAY");

  return {
    currency,
    invoiceCount: invoices.length,
    paidCents,
    openCents,
    failedCents,
    mrrCents: Math.round(mrrCents),
    arrCents: Math.round(arrCents),
    monthlyCostsCents,
    marginCents,
    marginPercent,
    netBurnCents,
    runwayMonths,
    collectionRatePercent,
    warnings,
  };
}
