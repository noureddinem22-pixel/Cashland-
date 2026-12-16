export const PLAN_IDS = Object.freeze([
  "free",
  "pro",
  "business",
  "enterprise",
]);

const FEATURE_KEYS = Object.freeze([
  "chat",
  "proModels",
  "memory",
  "api",
  "team",
  "sso",
  "prioritySupport",
]);

const LIMIT_KEYS = Object.freeze(["dailyMessages", "seats", "monthlyTokens"]);

export const PLANS = Object.freeze({
  free: Object.freeze({
    id: "free",
    product: "dahka-chat",
    name: "Gratuit",
    paid: false,
    public: true,
    checkout: false,
    contactSales: false,
    features: Object.freeze({
      chat: true,
      proModels: false,
      memory: false,
      api: false,
      team: false,
      sso: false,
      prioritySupport: false,
    }),
    limits: Object.freeze({
      dailyMessages: 5,
      seats: 1,
      monthlyTokens: null,
    }),
  }),
  pro: Object.freeze({
    id: "pro",
    product: "dahka-chat",
    name: "Pro",
    paid: true,
    public: true,
    checkout: true,
    contactSales: false,
    features: Object.freeze({
      chat: true,
      proModels: true,
      memory: true,
      api: false,
      team: false,
      sso: false,
      prioritySupport: false,
    }),
    limits: Object.freeze({
      dailyMessages: 100,
      seats: 1,
      monthlyTokens: null,
    }),
  }),
  business: Object.freeze({
    id: "business",
    product: "dahka-chat",
    name: "Business",
    paid: true,
    public: true,
    checkout: false,
    contactSales: true,
    features: Object.freeze({
      chat: true,
      proModels: true,
      memory: true,
      api: false,
      team: true,
      sso: false,
      prioritySupport: true,
    }),
    limits: Object.freeze({
      dailyMessages: 500,
      seats: 5,
      monthlyTokens: null,
    }),
  }),
  enterprise: Object.freeze({
    id: "enterprise",
    product: "dahka-chat",
    name: "Entreprise",
    paid: true,
    public: true,
    checkout: false,
    contactSales: true,
    features: Object.freeze({
      chat: true,
      proModels: true,
      memory: true,
      api: false,
      team: true,
      sso: false,
      prioritySupport: true,
    }),
    limits: Object.freeze({
      dailyMessages: null,
      seats: null,
      monthlyTokens: null,
    }),
  }),
});

export function getPlan(planId) {
  return PLANS[String(planId || "").toLowerCase()] || PLANS.free;
}

export function planFeatures(planId) {
  return { ...getPlan(planId).features };
}

export function planLimits(planId) {
  return { ...getPlan(planId).limits };
}

export function hasPlanFeature(planId, feature) {
  return getPlan(planId).features[feature] === true;
}

export function isPaidPlan(planId) {
  return getPlan(planId).paid === true;
}

export function publicPlans() {
  return PLAN_IDS.map((id) => PLANS[id]).filter((plan) => plan.public);
}

function validLimit(value) {
  return value === null || (Number.isInteger(value) && value >= 0);
}

export function validatePlans(plans = PLANS) {
  const errors = [];
  if (!plans.free) errors.push("missing free plan");
  if (plans.free && plans.free.paid) errors.push("free plan must not be paid");

  for (const id of PLAN_IDS) {
    const plan = plans[id];
    if (!plan) {
      errors.push(`missing plan ${id}`);
      continue;
    }
    if (plan.id !== id) errors.push(`${id}: id mismatch`);
    if (typeof plan.product !== "string" || !plan.product) {
      errors.push(`${id}: product must be a non-empty string`);
    }
    for (const feature of FEATURE_KEYS) {
      if (typeof plan.features?.[feature] !== "boolean") {
        errors.push(`${id}: feature ${feature} must be boolean`);
      }
    }
    for (const limit of LIMIT_KEYS) {
      if (!validLimit(plan.limits?.[limit])) {
        errors.push(`${id}: limit ${limit} must be a non-negative integer or null`);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
