// The paid API surface: one deterministic product per endpoint, metered per API
// key. Quotas live here and nowhere else; `lib/billing/plans.js` drives provider
// charges and must not be used to invent an API quota.

export const API_PRODUCTS = Object.freeze({
  apps: Object.freeze({
    id: "apps",
    name: "DAHKA Apps",
    path: "/api/apps",
    method: "POST",
    // What a caller can actually do, stated without marketing.
    description:
      "Exécute une des applications déterministes du registre (devis, marge, TVA, ROAS, qualification). Aucun modèle, aucun réseau.",
    // Monthly requests per plan. `null` is negotiated in the contract.
    quotas: Object.freeze({
      free: 0,
      pro: 5_000,
      business: 50_000,
      enterprise: null,
    }),
    // Above the included quota, a paid overage is possible on Business and above.
    overageAllowedFor: Object.freeze(["business", "enterprise"]),
  }),
});

export function getApiProduct(id) {
  return API_PRODUCTS[id] ?? null;
}

export function listApiProducts() {
  return Object.values(API_PRODUCTS);
}

/**
 * Included monthly request quota for a plan, or 0 when the plan has no API.
 * `null` means "no application cap" and must be treated as such by callers.
 */
export function apiQuotaForPlan(planId, productId = "apps") {
  const product = getApiProduct(productId);
  if (!product) return 0;
  const quota = product.quotas[planId];
  return quota === undefined ? 0 : quota;
}

export function apiAccessForPlan(planId, productId = "apps") {
  const product = getApiProduct(productId);
  if (!product) return { enabled: false, monthlyQuota: 0, overageAllowed: false };
  const monthlyQuota = apiQuotaForPlan(planId, productId);
  return {
    enabled: monthlyQuota === null ? true : monthlyQuota > 0,
    monthlyQuota,
    overageAllowed: product.overageAllowedFor.includes(planId),
  };
}

// Billing period of the API meter: the UTC calendar month, so a counter and an
// invoice line always cover the same dates.
export function utcMonth(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 7);
}

export function nextUtcMonthStart(now = Date.now()) {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}
