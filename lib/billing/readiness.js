import { getEmailConfig } from "../email/config.js";
import { getLeadsConfig } from "../leads.js";
import { getLegalConfig } from "../legal/config.js";
import { getBillingConfig } from "./config.js";
import { getUsageStoreConfig } from "./usage-store.js";

function blocker(code, message) {
  return { code, message };
}

function warning(code, message) {
  return { code, message };
}

// The pricing page renders an order action only when one of these exists.
// A leads webhook without the legal pages renders no form, so it is not a channel.
export function hasManualOrderChannel({
  orderUrl,
  salesEmail,
  leadsConfigured,
  legalConfigured,
} = {}) {
  return Boolean(orderUrl || salesEmail || (leadsConfigured && legalConfigured));
}

export function evaluateBillingReadiness(env = process.env) {
  const config = getBillingConfig(env);
  const legal = getLegalConfig(env);
  const usage = getUsageStoreConfig(env);
  const email = getEmailConfig(env);
  const leads = getLeadsConfig(env);
  const blockers = [];
  const warnings = [];

  const manualOnly = !config.enabled && config.manualReady;

  if (!config.enabled && !config.manualReady) {
    blockers.push(
      blocker(
        "BILLING_DISABLED",
        "Set BILLING_ENABLED=true for online checkout or MANUAL_LICENSES=true with BILLING_COOKIE_SECRET or MANUAL_LICENSE_PUBLIC_KEY for manual keys.",
      ),
    );
  } else if (manualOnly) {
    warnings.push(
      warning(
        "MANUAL_ONLY",
        "Online checkout is off; only manual license keys can be sold.",
      ),
    );
  }

  if (config.entitlementSecret.length < 32) {
    if (config.enabled) {
      blockers.push(
        blocker(
          "ENTITLEMENT_SECRET_MISSING",
          "Set BILLING_COOKIE_SECRET to at least 32 random characters.",
        ),
      );
    } else if (config.manualKeyConfigured) {
      warnings.push(
        warning(
          "MANUAL_KEY_ONLY",
          "Manual licenses verify with MANUAL_LICENSE_PUBLIC_KEY; no server secret is required. Set BILLING_COOKIE_SECRET only to make the free-quota cookie tamper-resistant.",
        ),
      );
    } else {
      blockers.push(
        blocker(
          "ENTITLEMENT_SECRET_MISSING",
          "Set BILLING_COOKIE_SECRET (32+ characters) or MANUAL_LICENSE_PUBLIC_KEY (Ed25519 public key).",
        ),
      );
    }
  }

  const monthlyKey = config.monthlyPriceConfigured;
  const yearlyKey = config.yearlyPriceConfigured;
  const providerKey =
    config.provider === "polar"
      ? Boolean(config.polarToken) && (monthlyKey || yearlyKey)
      : Boolean(config.secretKey) && (monthlyKey || yearlyKey);

  if (config.enabled && !providerKey) {
    blockers.push(
      blocker(
        "PROVIDER_NOT_CONFIGURED",
        config.provider === "polar"
          ? "Set POLAR_ACCESS_TOKEN and at least one POLAR_PRODUCT_PRO_* product ID."
          : "Set STRIPE_SECRET_KEY and at least one STRIPE_PRICE_PRO_* price ID.",
      ),
    );
  } else if (config.enabled && (!monthlyKey || !yearlyKey)) {
    warnings.push(
      warning(
        "INTERVAL_NOT_CONFIGURED",
        `Only the ${monthlyKey ? "monthly" : "yearly"} interval is configured; the other checkout button stays hidden.`,
      ),
    );
  }

  const webhookSecret =
    config.provider === "polar"
      ? Boolean(config.polarWebhookSecret)
      : Boolean(config.webhookSecret);
  if (config.enabled && !webhookSecret) {
    blockers.push(
      blocker(
        "WEBHOOK_NOT_CONFIGURED",
        config.provider === "polar"
          ? "Set POLAR_WEBHOOK_SECRET so subscription changes reach the app."
          : "Set STRIPE_WEBHOOK_SECRET so subscription changes reach the app.",
      ),
    );
  }

  if (!legal.configured) {
    blockers.push(
      blocker(
        "LEGAL_NOT_CONFIGURED",
        `Set the six legal values before selling: ${legal.missing.join(", ")}.`,
      ),
    );
  }

  if (!/^https:\/\//.test(config.siteUrl)) {
    blockers.push(
      blocker("SITE_URL_NOT_HTTPS", "BILLING_SITE_URL must be an https URL."),
    );
  }

  if (config.enabled && !config.enforcement) {
    warnings.push(
      warning(
        "ENFORCEMENT_DISABLED",
        "BILLING_ENFORCEMENT is not true; free and Pro caps are not applied.",
      ),
    );
  }

  if (!config.enabled && config.manualReady && !config.enforcement) {
    warnings.push(
      warning(
        "FUNNEL_DORMANT",
        "Manual licenses are sellable but the free quota is off, so no visitor ever reaches the upgrade prompt. Set BILLING_ENFORCEMENT=true.",
      ),
    );
  }

  if (config.enforcement && config.quotaSecretPublic) {
    warnings.push(
      warning(
        "QUOTA_SOFT",
        "The free quota uses a public fallback secret, so it is a soft per-browser limit and clearing cookies resets it. Set BILLING_COOKIE_SECRET for a tamper-resistant cookie. Paid access is unaffected.",
      ),
    );
  }

  if (usage.failClosed && !usage.configured) {
    blockers.push(blocker("USAGE_STORE_UNAVAILABLE", "PRO_QUOTA_FAIL_CLOSED=true exige une configuration Upstash disponible."));
  } else if (!usage.configured) {
    warnings.push(
      warning(
        "USAGE_STORE_MISSING",
        usage.failClosed ? "Upstash est indisponible; le quota Pro est en mode strict." : "Upstash is not configured; the Pro daily cap degrades open.",
      ),
    );
  }

  const manualOrderChannel = hasManualOrderChannel({
    orderUrl: config.manualOrderConfigured,
    salesEmail: config.salesEmail,
    leadsConfigured: leads.configured,
    legalConfigured: legal.configured,
  });
  if (!config.salesEmail) {
    const entry = blocker(
      "SALES_EMAIL_MISSING",
      manualOnly && !config.manualOrderConfigured
        ? "Set MANUAL_ORDER_URL, BILLING_SALES_EMAIL, or LEADS_WEBHOOK_URL with the six LEGAL_* values so manual buyers can order a license."
        : "BILLING_SALES_EMAIL is empty; Business and Enterprise have no fallback contact.",
    );
    (manualOnly && !manualOrderChannel ? blockers : warnings).push(entry);
  }

  if (!email.configured) {
    warnings.push(
      warning(
        "EMAILS_NOT_CONFIGURED",
        "Set EMAILS_ENABLED=true, EMAIL_WEBHOOK_URL and EMAIL_FROM to send welcome, dunning and winback emails.",
      ),
    );
  }

  if (config.provider === "stripe" && !config.automaticTax) {
    warnings.push(
      warning(
        "TAX_AUTOMATIC_DISABLED",
        "STRIPE_AUTOMATIC_TAX is not true; cross-border VAT and sales tax may not be collected.",
      ),
    );
  }

  if (
    config.enabled &&
    config.provider === "stripe" &&
    config.secretKey.startsWith("sk_test_")
  ) {
    warnings.push(
      warning(
        "STRIPE_TEST_MODE",
        "STRIPE_SECRET_KEY is a test key; no real payment will be collected.",
      ),
    );
  }

  return {
    ok: blockers.length === 0,
    provider: config.provider,
    enforcement: config.enforcement,
    trialDays: config.trialDays,
    blockers,
    warnings,
  };
}
