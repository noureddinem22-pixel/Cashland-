import { coverageReport } from "../billing/coverage.js";

export const LEGAL_REQUIRED = Object.freeze([
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
]);

const filled = (env, key) => Boolean(String(env[key] || "").trim());

// Aggregates the revenue stack into one readiness report and the fastest path to
// the first euro. Pure: reads only the passed env object.
export function revenueReadiness({ env = process.env, currencies } = {}) {
  const provider =
    String(env.BILLING_PROVIDER || "stripe").toLowerCase() === "polar"
      ? "polar"
      : "stripe";
  const secretOk = String(env.BILLING_COOKIE_SECRET || "").trim().length >= 32;
  const billingEnabled = env.BILLING_ENABLED === "true";
  const manualEnabled = env.MANUAL_LICENSES === "true";
  const salesEmail = filled(env, "BILLING_SALES_EMAIL");
  const leadsWebhook = filled(env, "LEADS_WEBHOOK_URL");
  const legalPresent = LEGAL_REQUIRED.filter((key) => filled(env, key));
  const legalReady = legalPresent.length === LEGAL_REQUIRED.length;
  const emailsEnabled = env.EMAILS_ENABLED === "true";
  const feedConfigured = filled(env, "CLIC_DINO_FEED_URL");

  const coverage = coverageReport({ env, provider, currencies });
  const providerKey = provider === "polar" ? "POLAR_ACCESS_TOKEN" : "STRIPE_SECRET_KEY";
  const providerCreds = filled(env, providerKey);
  const checkoutReady =
    billingEnabled && secretOk && providerCreds && coverage.summary.sellable > 0;
  const manualReady = manualEnabled && secretOk && (salesEmail || leadsWebhook);

  const manualSteps = [];
  if (!manualEnabled) manualSteps.push("MANUAL_LICENSES=true");
  if (!secretOk) manualSteps.push("BILLING_COOKIE_SECRET=<32+ chars>");
  if (!salesEmail && !leadsWebhook)
    manualSteps.push("BILLING_SALES_EMAIL=<sales address>");

  let fastestPath;
  if (manualReady) {
    fastestPath = { path: "manual", steps: [] };
  } else if (checkoutReady) {
    fastestPath = { path: "checkout", steps: [] };
  } else {
    fastestPath = { path: "manual-setup", steps: manualSteps };
  }

  return {
    provider,
    payment: {
      checkoutReady,
      manualReady,
      billingEnabled,
      providerCreds,
      secretOk,
    },
    legal: {
      ready: legalReady,
      present: legalPresent.length,
      required: LEGAL_REQUIRED.length,
    },
    coverage: {
      sellable: coverage.summary.sellable,
      total: coverage.summary.total,
      rows: coverage.rows,
    },
    retention: { emailsEnabled },
    b2b: { leadsWebhook, legalReady },
    affiliate: { feedConfigured },
    fastestPath,
  };
}
