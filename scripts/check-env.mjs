#!/usr/bin/env node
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

  if (env.BILLING_ENFORCEMENT === "true") {
    const free = Number(env.FREE_DAILY_MESSAGES ?? "20");
    if (!Number.isInteger(free) || free < 1) {
      errors.push("FREE_DAILY_MESSAGES must be a positive integer");
    }
    const pro = Number(env.PRO_DAILY_MESSAGES ?? "100");
    if (!Number.isInteger(pro) || pro < 1) {
      errors.push("PRO_DAILY_MESSAGES must be a positive integer");
    }
    if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
      notes.push(
        "Pro cap has no server-side store; set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for a hard cap.",
      );
    }
  }
}

optionalHttps("DAHKA_WORKER_URL");
optionalHttps("DAHKA_PREVIEW_WORKER_URL");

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
  if (env.DATABASE_SSL && !["disable", "require"].includes(env.DATABASE_SSL)) {
    errors.push("DATABASE_SSL must be 'disable' or 'require'");
  }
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
