import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getBillingConfig } from "../billing/config.js";
import { getConfiguredPriceId, getConfiguredProductId } from "../billing/pricing.js";
import { getUsageStoreConfig } from "../billing/usage-store.js";
import { getLegalConfig, REQUIRED_KEYS } from "./config.js";

const OPTIONAL_LEGAL_KEYS = Object.freeze([
  "LEGAL_ENTITY_FORM",
  "LEGAL_SIRET",
  "LEGAL_VAT",
  "LEGAL_COUNTRY",
  "LEGAL_UPDATED_AT",
]);

const JALON3_CURRENCIES = Object.freeze(["eur", "usd", "dzd"]);

const REQUIRED_FILES = Object.freeze([
  "lib/legal/config.js",
  "lib/legal/consent.js",
  "lib/legal/locale.js",
  "lib/legal/messages.js",
  "app/(legal)/layout.js",
  "app/(legal)/mentions-legales/page.js",
  "app/(legal)/cgv/page.js",
  "app/(legal)/confidentialite/page.js",
  "app/(legal)/contact/page.js",
  "app/api/billing/checkout/route.js",
  "app/pricing/pro-checkout-panel.js",
]);

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function readSafe(rootDir, relative) {
  try {
    return readFileSync(resolve(rootDir, relative), "utf8");
  } catch {
    return "";
  }
}

function evaluateCodeGuards(rootDir) {
  const missingFiles = REQUIRED_FILES.filter(
    (relative) => !existsSync(resolve(rootDir, relative))
  );
  const checkoutRoute = readSafe(rootDir, "app/api/billing/checkout/route.js");
  const legalLayout = readSafe(rootDir, "app/(legal)/layout.js");
  const checkoutHasLegalGuard = checkoutRoute.includes("LEGAL_NOT_CONFIGURED");
  const checkoutHasL22128Guard = checkoutRoute.includes("validateCheckoutConsent");
  const checkoutHasMediatorGuard = checkoutRoute.includes("CONSUMER_MEDIATOR_NOT_CONFIGURED");
  const layoutHasFailClosed =
    legalLayout.includes("legal.configured") && legalLayout.includes("notFound()");

  const checks = [
    {
      id: "legal_routes_present",
      ok: missingFiles.length === 0,
      status: missingFiles.length === 0 ? "CONFIRMÉ" : "BLOQUÉ",
      detail:
        missingFiles.length === 0
          ? `${REQUIRED_FILES.length} fichiers Jalon 3 présents`
          : `Fichiers manquants : ${missingFiles.join(", ")}`,
    },
    {
      id: "legal_fail_closed_404",
      ok: layoutHasFailClosed,
      status: layoutHasFailClosed ? "CONFIRMÉ" : "BLOQUÉ",
      detail: layoutHasFailClosed
        ? "app/(legal)/layout.js retourne 404 tant que LEGAL_* est incomplet"
        : "Garde-fou 404 absent de app/(legal)/layout.js",
    },
    {
      id: "checkout_legal_guard",
      ok: checkoutHasLegalGuard,
      status: checkoutHasLegalGuard ? "CONFIRMÉ" : "BLOQUÉ",
      detail: checkoutHasLegalGuard
        ? "/api/billing/checkout bloque en 503 LEGAL_NOT_CONFIGURED si LEGAL_* est absent"
        : "Garde-fou LEGAL_NOT_CONFIGURED absent du checkout",
    },
    {
      id: "checkout_l221_28_guard",
      ok: checkoutHasL22128Guard,
      status: checkoutHasL22128Guard ? "CONFIRMÉ" : "BLOQUÉ",
      detail: checkoutHasL22128Guard
        ? "/api/billing/checkout exige la renonciation explicite article L221-28"
        : "Validation L221-28 absente du checkout",
    },
    {
      id: "checkout_consumer_mediator_guard",
      ok: checkoutHasMediatorGuard,
      status: checkoutHasMediatorGuard ? "CONFIRMÉ" : "BLOQUÉ",
      detail: checkoutHasMediatorGuard
        ? "/api/billing/checkout bloque les ventes B2C en France si les coordonnées du médiateur ne sont pas configurées"
        : "Garde-fou du médiateur de la consommation absent du checkout",
    },
  ];

  return {
    ok: checks.every((check) => check.ok),
    checks,
  };
}

export function evaluateJalon3Preflight(
  env = process.env,
  { rootDir = process.cwd() } = {}
) {
  const legal = getLegalConfig(env);
  const billing = getBillingConfig(env);
  const usage = getUsageStoreConfig(env);
  const guards = evaluateCodeGuards(rootDir);

  const blockers = [];
  const warnings = [];

  if (!guards.ok) {
    for (const check of guards.checks.filter((item) => !item.ok)) {
      blockers.push({ code: `GUARD_${check.id.toUpperCase()}`, message: check.detail });
    }
  }

  // 1. Legal identity (strict fail-closed, never invented)
  if (!legal.configured) {
    blockers.push({
      code: "LEGAL_NOT_CONFIGURED",
      message: `Variables LEGAL_* obligatoires manquantes : ${legal.missing.join(", ")}`,
    });
  } else if (!isValidEmail(legal.email)) {
    blockers.push({
      code: "LEGAL_EMAIL_INVALID",
      message: "LEGAL_CONTACT_EMAIL doit être une adresse e-mail valide.",
    });
  }

  if (
    legal.country.toLowerCase() === "france" &&
    !legal.consumerMediationConfigured
  ) {
    blockers.push({
      code: "CONSUMER_MEDIATOR_NOT_CONFIGURED",
      message:
        "Pour ouvrir les ventes B2C en France, renseigner LEGAL_MEDIATOR_NAME, LEGAL_MEDIATOR_ADDRESS et une LEGAL_MEDIATOR_URL HTTPS vérifiée.",
    });
  }

  for (const optionalKey of ["LEGAL_ENTITY_FORM", "LEGAL_SIRET", "LEGAL_UPDATED_AT"]) {
    if (!(env[optionalKey] || "").trim()) {
      warnings.push({
        code: `${optionalKey}_UNSET`,
        message: `${optionalKey} n'est pas renseignée (recommandée pour une entité française).`,
      });
    }
  }

  // 2. Billing provider (Stripe default or Polar)
  if (!billing.enabled) {
    blockers.push({
      code: "BILLING_DISABLED",
      message: "BILLING_ENABLED n'est pas égal à true (mode fail-closed actif).",
    });
  }

  if (billing.entitlementSecret.length < 32) {
    blockers.push({
      code: "BILLING_COOKIE_SECRET_MISSING",
      message: "BILLING_COOKIE_SECRET doit contenir au moins 32 caractères aléatoires.",
    });
  }

  if (!/^https:\/\//.test(billing.siteUrl)) {
    blockers.push({
      code: "BILLING_SITE_URL_NOT_HTTPS",
      message: "BILLING_SITE_URL doit être une URL HTTPS.",
    });
  }

  const stripeMode = billing.secretKey.startsWith("sk_live_")
    ? "live"
    : billing.secretKey.startsWith("sk_test_")
      ? "test"
      : "unset";

  if (billing.provider === "stripe") {
    if (!billing.secretKey) {
      blockers.push({
        code: "STRIPE_SECRET_KEY_MISSING",
        message: "STRIPE_SECRET_KEY est absente.",
      });
    } else if (stripeMode === "test") {
      warnings.push({
        code: "STRIPE_TEST_MODE",
        message: "STRIPE_SECRET_KEY est une clé de test (sk_test_*) ; aucun paiement réel.",
      });
    } else if (stripeMode !== "live") {
      blockers.push({
        code: "STRIPE_SECRET_KEY_INVALID",
        message: "STRIPE_SECRET_KEY doit commencer par sk_live_ ou sk_test_.",
      });
    }

    if (!billing.webhookSecret) {
      blockers.push({
        code: "STRIPE_WEBHOOK_SECRET_MISSING",
        message: "STRIPE_WEBHOOK_SECRET est requise pour /api/billing/webhooks.",
      });
    }

    if (!billing.monthlyPriceConfigured && !billing.yearlyPriceConfigured) {
      blockers.push({
        code: "STRIPE_PRICES_MISSING",
        message:
          "Au moins un tarif Stripe est requis (STRIPE_PRICE_PRO_MONTHLY / STRIPE_PRICE_PRO_YEARLY).",
      });
    } else if (!billing.monthlyPriceConfigured || !billing.yearlyPriceConfigured) {
      warnings.push({
        code: "STRIPE_INTERVAL_PARTIAL",
        message: "Un seul intervalle (mensuel ou annuel) est configuré.",
      });
    }

    if (!billing.automaticTax) {
      warnings.push({
        code: "STRIPE_AUTOMATIC_TAX_OFF",
        message: "STRIPE_AUTOMATIC_TAX=true est recommandé pour la TVA UE/internationale.",
      });
    }
  } else {
    if (!billing.polarToken) {
      blockers.push({
        code: "POLAR_ACCESS_TOKEN_MISSING",
        message: "POLAR_ACCESS_TOKEN est absente.",
      });
    }
    if (!billing.polarWebhookSecret) {
      blockers.push({
        code: "POLAR_WEBHOOK_SECRET_MISSING",
        message: "POLAR_WEBHOOK_SECRET est requise pour /api/billing/webhook.",
      });
    }
    if (!billing.monthlyPriceConfigured && !billing.yearlyPriceConfigured) {
      blockers.push({
        code: "POLAR_PRODUCTS_MISSING",
        message:
          "Au moins un produit Polar est requis (POLAR_PRODUCT_PRO_MONTHLY / POLAR_PRODUCT_PRO_YEARLY).",
      });
    }
  }

  // Multi-currency EUR / USD / DZD coverage
  const resolveId =
    billing.provider === "polar" ? getConfiguredProductId : getConfiguredPriceId;
  const currencyCoverage = JALON3_CURRENCIES.map((currency) => {
    const monthly = Boolean(
      resolveId(env, "pro", "monthly", currency, billing.currency)
    );
    const yearly = Boolean(
      resolveId(env, "pro", "yearly", currency, billing.currency)
    );
    return {
      currency: currency.toUpperCase(),
      monthlyConfigured: monthly,
      yearlyConfigured: yearly,
      status: monthly && yearly ? "CONFIRMÉ" : monthly || yearly ? "À VÉRIFIER" : "PRÉPARÉ",
    };
  });

  // 3. Upstash Redis + durable Postgres
  const upstashPartial =
    Boolean((env.UPSTASH_REDIS_REST_URL || "").trim()) !==
    Boolean((env.UPSTASH_REDIS_REST_TOKEN || "").trim());
  if (upstashPartial) {
    blockers.push({
      code: "UPSTASH_PARTIAL",
      message:
        "UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN doivent être configurées ensemble.",
    });
  } else if (!usage.configured) {
    if (usage.failClosed) {
      blockers.push({
        code: "UPSTASH_REQUIRED_FAIL_CLOSED",
        message:
          "PRO_QUOTA_FAIL_CLOSED=true exige UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN.",
      });
    } else {
      warnings.push({
        code: "UPSTASH_NOT_CONFIGURED",
        message:
          "UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN ne sont pas définies (quota Pro serveur non persistant).",
      });
    }
  }

  const accountsEnabled = env.ACCOUNTS_ENABLED === "true";
  const databaseConfigured = Boolean((env.DATABASE_URL || "").trim());
  if (accountsEnabled && !databaseConfigured) {
    blockers.push({
      code: "DATABASE_URL_MISSING",
      message: "ACCOUNTS_ENABLED=true exige DATABASE_URL.",
    });
  } else if (!accountsEnabled) {
    warnings.push({
      code: "ACCOUNTS_DISABLED",
      message: "ACCOUNTS_ENABLED n'est pas true (persistance PostgreSQL facturation inactive).",
    });
  }

  const presentKey = (key) => Boolean((env[key] || "").trim());
  const requiredEnvChecklist = {
    legalRequired: REQUIRED_KEYS.map((key) => ({
      key,
      present: presentKey(key),
      status: presentKey(key) ? "CONFIRMÉ" : "BLOQUÉ",
    })),
    legalOptional: OPTIONAL_LEGAL_KEYS.map((key) => ({
      key,
      present: presentKey(key),
      status: presentKey(key) ? "CONFIRMÉ" : "À VÉRIFIER",
    })),
    billingCore: (
      billing.provider === "polar"
        ? [
            "BILLING_ENABLED",
            "BILLING_PROVIDER",
            "BILLING_ENFORCEMENT",
            "BILLING_COOKIE_SECRET",
            "BILLING_SITE_URL",
            "POLAR_ACCESS_TOKEN",
            "POLAR_WEBHOOK_SECRET",
            "POLAR_PRODUCT_PRO_MONTHLY",
            "POLAR_PRODUCT_PRO_YEARLY",
          ]
        : [
            "BILLING_ENABLED",
            "BILLING_PROVIDER",
            "BILLING_ENFORCEMENT",
            "BILLING_COOKIE_SECRET",
            "BILLING_SITE_URL",
            "STRIPE_SECRET_KEY",
            "STRIPE_WEBHOOK_SECRET",
            "STRIPE_AUTOMATIC_TAX",
            "STRIPE_PRICE_PRO_MONTHLY",
            "STRIPE_PRICE_PRO_YEARLY",
          ]
    ).map((key) => ({
      key,
      present: presentKey(key),
      status: presentKey(key) ? "CONFIRMÉ" : "BLOQUÉ",
    })),
    multiCurrencyOptional:
      billing.provider === "polar"
        ? [
            "POLAR_PRODUCT_PRO_MONTHLY_EUR",
            "POLAR_PRODUCT_PRO_YEARLY_EUR",
            "POLAR_PRODUCT_PRO_MONTHLY_USD",
            "POLAR_PRODUCT_PRO_YEARLY_USD",
            "POLAR_PRODUCT_PRO_MONTHLY_DZD",
            "POLAR_PRODUCT_PRO_YEARLY_DZD",
          ].map((key) => ({
            key,
            present: presentKey(key),
            status: presentKey(key) ? "CONFIRMÉ" : "PRÉPARÉ",
          }))
        : [
            "STRIPE_PRICE_PRO_MONTHLY_EUR",
            "STRIPE_PRICE_PRO_YEARLY_EUR",
            "STRIPE_PRICE_PRO_MONTHLY_USD",
            "STRIPE_PRICE_PRO_YEARLY_USD",
            "STRIPE_PRICE_PRO_MONTHLY_DZD",
            "STRIPE_PRICE_PRO_YEARLY_DZD",
          ].map((key) => ({
            key,
            present: presentKey(key),
            status: presentKey(key) ? "CONFIRMÉ" : "PRÉPARÉ",
          })),
    redisAndPersistence: [
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "PRO_QUOTA_FAIL_CLOSED",
      "ACCOUNTS_ENABLED",
      "DATABASE_URL",
    ].map((key) => ({
      key,
      present: presentKey(key),
      status: presentKey(key) ? "CONFIRMÉ" : "À VÉRIFIER",
    })),
  };

  const readyForActivation = blockers.length === 0;
  const codeStatus = guards.ok ? "CONFIRMÉ" : "BLOQUÉ";
  const activationStatus = readyForActivation ? "CONFIRMÉ" : "BLOQUÉ";
  const overallStatus = readyForActivation
    ? "CONFIRMÉ"
    : guards.ok
      ? "PRÉPARÉ"
      : "BLOQUÉ";

  return {
    milestone: "Jalon 3 — Conformité UE/France (LCEN, CGV/CGU, RGPD, L221-28) & Activation Paiement",
    overallStatus,
    codeStatus,
    activationStatus,
    readyForActivation,
    provider: billing.provider,
    stripeMode: billing.provider === "stripe" ? stripeMode : "n/a",
    legalConfigured: legal.configured,
    legalMissing: legal.missing,
    usageStoreConfigured: usage.configured,
    usageFailClosed: usage.failClosed,
    accountsEnabled,
    databaseConfigured,
    currencyCoverage,
    guards,
    blockers,
    warnings,
    requiredEnvChecklist,
  };
}
