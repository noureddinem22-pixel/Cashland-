// Pure unit-economics helpers for revenue modelling. No I/O, no side effects.
// Every number is derived from explicit inputs; nothing here is a real metric.
import { currencyDivisor } from "../billing/format.js";

// Converts a human-entered major-unit amount (e.g. 9.99 EUR) into the minor
// units used by the price book and `formatMoney` (999), honouring zero- and
// three-decimal currencies.
export function toMinorUnits(amount, currency = "eur") {
  const value = Number(amount);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * currencyDivisor(String(currency).toLowerCase()));
}

export function annualDiscountPercent(monthlyAmount, yearlyAmount) {
  if (!(monthlyAmount > 0) || !(yearlyAmount > 0)) return 0;
  const fullYear = monthlyAmount * 12;
  if (yearlyAmount >= fullYear) return 0;
  return Math.round((1 - yearlyAmount / fullYear) * 100);
}

// Normalises a monthly and a yearly price into an effective monthly revenue per
// subscriber, assuming a given share of subscribers choose the annual plan.
export function effectiveMonthlyRevenue({
  monthlyAmount,
  yearlyAmount,
  annualShare = 0,
}) {
  if (!(monthlyAmount > 0)) return 0;
  const share = Math.min(Math.max(annualShare, 0), 1);
  const yearlyMonthly = yearlyAmount > 0 ? yearlyAmount / 12 : monthlyAmount;
  return monthlyAmount * (1 - share) + yearlyMonthly * share;
}

export function unitEconomics({
  monthlyAmount,
  yearlyAmount,
  annualShare = 0,
  monthlyCost = 0,
}) {
  const revenue = effectiveMonthlyRevenue({ monthlyAmount, yearlyAmount, annualShare });
  const cost = Math.max(monthlyCost, 0);
  const contribution = revenue - cost;
  const marginPct = revenue > 0 ? Math.round((contribution / revenue) * 100) : 0;
  return { revenue, cost, contribution, marginPct };
}

export function breakEvenSubscribers({ fixedMonthlyCost = 0, contributionPerUser }) {
  if (!(contributionPerUser > 0)) return Infinity;
  if (!(fixedMonthlyCost > 0)) return 0;
  return Math.ceil(fixedMonthlyCost / contributionPerUser);
}

export function scenario({
  subscribers,
  monthlyAmount,
  yearlyAmount,
  annualShare = 0,
  monthlyCost = 0,
}) {
  const count = Math.max(Math.floor(subscribers), 0);
  const { revenue, cost, contribution, marginPct } = unitEconomics({
    monthlyAmount,
    yearlyAmount,
    annualShare,
    monthlyCost,
  });
  return {
    subscribers: count,
    mrr: Math.round(revenue * count),
    arr: Math.round(revenue * count * 12),
    monthlyGrossProfit: Math.round(contribution * count),
    annualGrossProfit: Math.round(contribution * count * 12),
    marginPct,
    costPerUser: cost,
  };
}

export function funnel({ visitors = 0, conversionRate = 0, arpu = 0 }) {
  const v = Math.max(visitors, 0);
  const rate = Math.min(Math.max(conversionRate, 0), 1);
  const newCustomers = Math.round(v * rate);
  return {
    visitors: v,
    newCustomers,
    newMrr: Math.round(newCustomers * Math.max(arpu, 0)),
  };
}
