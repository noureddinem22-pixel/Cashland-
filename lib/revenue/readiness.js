import { getBillingConfig } from "../billing/config.js";
import { hasManualOrderChannel } from "../billing/readiness.js";
import { coverageReport } from "../billing/coverage.js";
import { getLegalConfig } from "../legal/config.js";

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
export function revenueReadiness({
  env = process.env,
  currencies,
  keyState = null,
} = {}) {
  const config = getBillingConfig(env);
  const legal = getLegalConfig(env);
  const provider = config.provider;
  const secretOk = config.entitlementSecret.length >= 32;
  const publicKeyOk = config.manualKeyConfigured;
  const billingEnabled = config.enabled;
  const manualEnabled = config.manualLicenses;
  const leadsWebhook = filled(env, "LEADS_WEBHOOK_URL");
  const legalPresent = LEGAL_REQUIRED.length - legal.missing.length;
  const legalReady = legal.configured;
  const emailsEnabled = env.EMAILS_ENABLED === "true";
  const feedConfigured = filled(env, "CLIC_DINO_FEED_URL");

  const coverage = coverageReport({ env, provider, currencies });
  // The focus list is a shortlist for the report. A launch can be live in a
  // currency outside it, so the full price book is summarised separately.
  const coverageAll = coverageReport({ env, provider });
  const providerCreds =
    provider === "polar" ? Boolean(config.polarToken) : Boolean(config.secretKey);
  // config.ready already requires a configured price in at least one currency,
  // so it must not be narrowed to the currencies selected for this report.
  const consumerMediationRequired = legal.country.toLowerCase() === "france";
  const consumerMediationReady =
    !consumerMediationRequired || legal.consumerMediationConfigured;
  const salesLegalReady = legalReady && consumerMediationReady;
  const checkoutReady = config.ready && salesLegalReady;
  const orderChannel = hasManualOrderChannel({
    orderUrl: config.manualOrderConfigured,
    salesEmail: config.salesEmail,
    leadsConfigured: leadsWebhook,
    legalConfigured: salesLegalReady,
  });
  const manualReady = config.manualReady && orderChannel;

  const manualSteps = [];
  if (!manualEnabled) manualSteps.push("MANUAL_LICENSES=true");
  if (!secretOk && !publicKeyOk)
    manualSteps.push(
      "BILLING_COOKIE_SECRET=<32+ chars> or MANUAL_LICENSE_PUBLIC_KEY=<ed25519 public key>",
    );
  if (!consumerMediationReady) {
    manualSteps.push(
      "LEGAL_MEDIATOR_NAME, LEGAL_MEDIATOR_ADDRESS and verified HTTPS LEGAL_MEDIATOR_URL for French consumer sales",
    );
  }
  if (!orderChannel)
    manualSteps.push(
      "MANUAL_ORDER_URL=<https checkout> or BILLING_SALES_EMAIL=<sales address> or LEADS_WEBHOOK_URL with the six LEGAL_* values",
    );

  let fastestPath;
  if (manualReady && keyState && !keyState.matches) {
    // The site can verify keys, but the owner cannot issue one. Saying
    // "sell now" here would send them to a command that fails.
    fastestPath = {
      path: "manual-key",
      steps: keyState.present
        ? [
            "The private key does not match MANUAL_LICENSE_PUBLIC_KEY: use the matching key or rotate the pair",
          ]
        : [
            "Private key not found: restore the offline key, or rotate deliberately with npm run license:keygen -- --force and deploy the printed public key",
          ],
    };
  } else if (manualReady) {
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
      publicKeyOk,
    },
    manualKey: keyState,
    legal: {
      ready: legalReady,
      present: legalPresent,
      required: LEGAL_REQUIRED.length,
      consumerMediationRequired,
      consumerMediationReady,
    },
    coverage: {
      sellable: coverage.summary.sellable,
      total: coverage.summary.total,
      rows: coverage.rows,
    },
    coverageAll: {
      sellable: coverageAll.summary.sellable,
      total: coverageAll.summary.total,
      manualSellable: coverageAll.summary.manualSellable,
      manualEnabled: coverageAll.summary.manualEnabled,
      rows: coverageAll.rows,
    },
    funnel: {
      enforcement: config.enforcement,
      freeDailyMessages: config.freeDailyMessages,
    },
    retention: { emailsEnabled },
    b2b: { leadsWebhook, legalReady },
    affiliate: { feedConfigured },
    fastestPath,
  };
}
