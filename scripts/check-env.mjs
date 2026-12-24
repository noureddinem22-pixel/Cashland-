#!/usr/bin/env node
import { isValidManualPublicKey } from "../lib/billing/manual-license-v2.js";
import { normalizeCurrency } from "../lib/billing/pricing.js";

const env = process.env;
const errors = [];
const notes = [];

function required(name) {
  if (!env[name] || !env[name].trim()) errors.push(`${name} is required`);
}

function optionalHttps(name) {
  if (!env[name]) return;
  try {
    const url = new URL(env[name]);
    if (url.protocol !== "https:") errors.push(`${name} must use https`);
  } catch {
    errors.push(`${name} is not a valid URL`);
  }
}

function optionalLocalOrHttps(name) {
  if (!env[name]) return;
  try {
    const url = new URL(env[name]);
    if (url.protocol !== "https:" && url.hostname !== "localhost") {
      errors.push(`${name} must use https (localhost is allowed for development)`);
    }
  } catch {
    errors.push(`${name} is not a valid URL`);
  }
}

const billingEnabled = env.BILLING_ENABLED === "true";
const billingProvider = env.BILLING_PROVIDER === "polar" ? "polar" : "stripe";

if (env.BILLING_PROVIDER && !["stripe", "polar"].includes(env.BILLING_PROVIDER)) {
  errors.push("BILLING_PROVIDER must be stripe or polar");
}

if (!billingEnabled) {
  notes.push("BILLING_ENABLED is not true; billing checks skipped.");
} else {
  required("BILLING_COOKIE_SECRET");
  if (env.BILLING_COOKIE_SECRET && env.BILLING_COOKIE_SECRET.length < 32) {
    errors.push("BILLING_COOKIE_SECRET must be at least 32 characters");
  }

  if (billingProvider === "polar") {
    required("POLAR_ACCESS_TOKEN");
    required("POLAR_PRODUCT_PRO_MONTHLY");
    required("POLAR_PRODUCT_PRO_YEARLY");
    if (env.POLAR_ACCESS_TOKEN && !env.POLAR_ACCESS_TOKEN.startsWith("polar_")) {
      errors.push("POLAR_ACCESS_TOKEN must start with polar_");
    }
    optionalHttps("POLAR_API_BASE");
    if (!env.POLAR_WEBHOOK_SECRET) {
      notes.push(
        "POLAR_WEBHOOK_SECRET is not set; the Polar webhook endpoint stays disabled.",
      );
    }
  } else {
    required("STRIPE_SECRET_KEY");
    required("STRIPE_PRICE_PRO_MONTHLY");
    required("STRIPE_PRICE_PRO_YEARLY");
    if (env.STRIPE_SECRET_KEY && !env.STRIPE_SECRET_KEY.startsWith("sk_")) {
      errors.push("STRIPE_SECRET_KEY must start with sk_");
    }
  }

  if (env.BILLING_CURRENCY && !normalizeCurrency(env.BILLING_CURRENCY)) {
    errors.push("BILLING_CURRENCY must be a supported ISO currency");
  }
  if (env.BILLING_DEFAULT_COUNTRY && !/^[A-Za-z]{2}$/.test(env.BILLING_DEFAULT_COUNTRY)) {
    errors.push("BILLING_DEFAULT_COUNTRY must be a two-letter country code");
  }
  if (
    env.BILLING_DEFAULT_LOCALE &&
    !/^(fr|en|ar)([-_][A-Za-z]{2})?$/i.test(env.BILLING_DEFAULT_LOCALE)
  ) {
    errors.push("BILLING_DEFAULT_LOCALE must be fr, en or ar (optionally with a region)");
  }
  for (const name of ["BILLING_TRIAL_DAYS", "BILLING_GRACE_DAYS"]) {
    if (env[name] === undefined) continue;
    const value = Number(env[name]);
    if (!Number.isInteger(value) || value < 0) {
      errors.push(`${name} must be a non-negative integer`);
    }
  }
  for (const name of ["BILLING_PRO_MONTHLY_AMOUNT", "BILLING_PRO_YEARLY_AMOUNT"]) {
    if (env[name] === undefined) continue;
    const value = Number(env[name]);
    if (!Number.isInteger(value) || value < 1) {
      errors.push(`${name} must be a positive integer in minor units`);
    }
  }

  if (env.BILLING_ENFORCEMENT === "true") {
    const free = Number(env.FREE_DAILY_MESSAGES ?? "5");
    if (!Number.isInteger(free) || free < 1) {
      errors.push("FREE_DAILY_MESSAGES must be a positive integer");
    }
    const pro = Number(env.PRO_DAILY_MESSAGES ?? "100");
    if (!Number.isInteger(pro) || pro < 1) {
      errors.push("PRO_DAILY_MESSAGES must be a positive integer");
    }
    if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
      notes.push(
        "Plan caps have no server-side store; set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for a hard cap.",
      );
    }
  }

  if (billingProvider === "stripe" && !env.STRIPE_WEBHOOK_SECRET) {
    notes.push(
      "STRIPE_WEBHOOK_SECRET is not set; the Stripe webhook endpoint stays disabled.",
    );
  }
}

if (env.MANUAL_LICENSES === "true" && !billingEnabled) {
  const hasSecret = Boolean(env.BILLING_COOKIE_SECRET);
  const secretOk = String(env.BILLING_COOKIE_SECRET || "").length >= 32;
  const hasPublicKey = Boolean(env.MANUAL_LICENSE_PUBLIC_KEY);

  if (!hasSecret && !hasPublicKey) {
    errors.push(
      "BILLING_COOKIE_SECRET or MANUAL_LICENSE_PUBLIC_KEY is required when MANUAL_LICENSES=true",
    );
  }
  if (hasSecret && !secretOk) {
    errors.push("BILLING_COOKIE_SECRET must be at least 32 characters");
  }
  if (hasPublicKey && !isValidManualPublicKey(env.MANUAL_LICENSE_PUBLIC_KEY)) {
    errors.push("MANUAL_LICENSE_PUBLIC_KEY is not a valid Ed25519 public key");
  }
  if (env.BILLING_ENFORCEMENT === "true" && !secretOk) {
    notes.push(
      "The free quota uses a public fallback cookie; set BILLING_COOKIE_SECRET to make it tamper-resistant.",
    );
  }
  if (
    env.BILLING_ENFORCEMENT === "true" &&
    (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN)
  ) {
    notes.push(
      "Manual licenses have no server-side Pro cap; set Upstash or keep the Worker limiter as the hard limit.",
    );
  }
}

optionalHttps("DAHKA_WORKER_URL");
optionalHttps("DAHKA_PREVIEW_WORKER_URL");
optionalHttps("CLIC_DINO_FEED_URL");
optionalHttps("SITE_URL");
optionalHttps("ANALYTICS_WEBHOOK_URL");
optionalHttps("LEADS_WEBHOOK_URL");
optionalLocalOrHttps("EMAIL_WEBHOOK_URL");
optionalHttps("SUPABASE_URL");

if (
  env.POSTGRES_URL &&
  !env.POSTGRES_URL.startsWith("postgres://") &&
  !env.POSTGRES_URL.startsWith("postgresql://")
) {
  errors.push("POSTGRES_URL must start with postgres:// or postgresql://");
}
if (
  env.POSTGRES_URL_NON_POOLING &&
  !env.POSTGRES_URL_NON_POOLING.startsWith("postgres://") &&
  !env.POSTGRES_URL_NON_POOLING.startsWith("postgresql://")
) {
  errors.push("POSTGRES_URL_NON_POOLING must start with postgres:// or postgresql://");
}
if (env.LEADS_ADMIN_TOKEN && env.LEADS_ADMIN_TOKEN.trim().length < 16) {
  errors.push("LEADS_ADMIN_TOKEN must be at least 16 characters");
}
if (env.ADMIN_API_TOKEN && env.ADMIN_API_TOKEN.trim().length < 16) {
  errors.push("ADMIN_API_TOKEN must be at least 16 characters");
}

if (env.EMAILS_ENABLED === "true") {
  required("EMAIL_WEBHOOK_URL");
  required("EMAIL_FROM");
} else if (env.EMAILS_ENABLED !== "false") {
  notes.push("EMAILS_ENABLED is not true; transactional billing emails are disabled.");
}

if (env.CLIC_DINO_FEED_URL && !env.AFFILIATE_ALLOWED_HOSTS) {
  notes.push(
    "AFFILIATE_ALLOWED_HOSTS is not set; products are listed but no tracked link is emitted.",
  );
}

if (env.CLIC_DINO_FEED_CURRENCY && !normalizeCurrency(env.CLIC_DINO_FEED_CURRENCY)) {
  errors.push("CLIC_DINO_FEED_CURRENCY must be a supported ISO currency");
}

if (env.CLIC_DINO_FEED_URL && !env.CLIC_DINO_FEED_CURRENCY) {
  try {
    if (new URL(env.CLIC_DINO_FEED_URL).hostname.endsWith(".myshopify.com")) {
      notes.push(
        "CLIC_DINO_FEED_CURRENCY is required for Shopify /products.json feeds; products are skipped without it.",
      );
    }
  } catch {
    // optionalHttps already reports an invalid URL.
  }
}

if (Boolean(env.UPSTASH_REDIS_REST_URL) !== Boolean(env.UPSTASH_REDIS_REST_TOKEN)) {
  errors.push("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set together");
}
optionalHttps("UPSTASH_REDIS_REST_URL");

if (
  env.VERCEL_ENV === "preview" &&
  env.DAHKA_PREVIEW_STRICT === "true" &&
  !env.DAHKA_PREVIEW_WORKER_URL
) {
  errors.push(
    "DAHKA_PREVIEW_WORKER_URL is required when DAHKA_PREVIEW_STRICT=true in Preview",
  );
}

if (env.AGENT_LLM_API_KEY) {
  required("AGENT_LLM_MODEL");
  optionalHttps("AGENT_LLM_BASE_URL");
}

if (env.AI_CORE_INFERENCE_ENABLED === "true") {
  required("AI_CORE_INTERNAL_TOKEN");
  optionalHttps("DAHKA_AI_WORKER_URL");
  if (env.VERCEL_ENV === "preview" && !env.DAHKA_AI_WORKER_URL) {
    errors.push("DAHKA_AI_WORKER_URL is required for AI Core inference in Preview");
  }
}

if (env.AI_CORE_DATABASE_ENABLED === "true") {
  required("DATABASE_URL");
}
if (env.ACCOUNTS_ENABLED === "true") {
  required("DATABASE_URL");
}
if (
  env.DATABASE_URL &&
  env.DATABASE_SSL &&
  !["disable", "require"].includes(env.DATABASE_SSL)
) {
  errors.push("DATABASE_SSL must be 'disable' or 'require'");
}
if (env.ACCOUNTS_ENABLED !== "true") {
  notes.push("ACCOUNTS_ENABLED is not true; durable billing rows stay disabled.");
}

const LEGAL_REQUIRED = [
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
];
const legalPresent = LEGAL_REQUIRED.filter((key) => env[key] && env[key].trim());
if (legalPresent.length > 0 && legalPresent.length < LEGAL_REQUIRED.length) {
  const missing = LEGAL_REQUIRED.filter((key) => !legalPresent.includes(key));
  errors.push(`LEGAL_* configuration is incomplete: missing ${missing.join(", ")}`);
}
if (legalPresent.length === 0) {
  notes.push("LEGAL_* is not set; legal pages return 404 and footer links stay hidden.");
}
if (
  env.LEGAL_CONTACT_EMAIL &&
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.LEGAL_CONTACT_EMAIL)
) {
  errors.push("LEGAL_CONTACT_EMAIL is not a valid email address");
}

if (errors.length > 0) {
  console.error("Environment check failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Environment check: OK");
for (const note of notes) console.log(`- ${note}`);
