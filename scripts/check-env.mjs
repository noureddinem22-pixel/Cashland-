#!/usr/bin/env node
const env = process.env;
const errors = [];
const notes = [];

function required(name) {
  if (!env[name] || !env[name].trim()) errors.push(`${name} is required`);
}

const billingEnabled = env.BILLING_ENABLED === "true";

if (!billingEnabled) {
  notes.push("BILLING_ENABLED is not true; billing checks skipped.");
} else {
  required("STRIPE_SECRET_KEY");
  required("STRIPE_PRICE_PRO_MONTHLY");
  required("STRIPE_PRICE_PRO_YEARLY");
  required("BILLING_COOKIE_SECRET");

  if (env.BILLING_COOKIE_SECRET && env.BILLING_COOKIE_SECRET.length < 32) {
    errors.push("BILLING_COOKIE_SECRET must be at least 32 characters");
  }
  if (env.STRIPE_SECRET_KEY && !env.STRIPE_SECRET_KEY.startsWith("sk_")) {
    errors.push("STRIPE_SECRET_KEY must start with sk_");
  }
  if (env.BILLING_ENFORCEMENT === "true") {
    const free = Number(env.FREE_DAILY_MESSAGES ?? "20");
    if (!Number.isInteger(free) || free < 1) {
      errors.push("FREE_DAILY_MESSAGES must be a positive integer");
    }
  }
}

if (env.DAHKA_WORKER_URL) {
  try {
    const url = new URL(env.DAHKA_WORKER_URL);
    if (url.protocol !== "https:") {
      errors.push("DAHKA_WORKER_URL must use https");
    }
  } catch {
    errors.push("DAHKA_WORKER_URL is not a valid URL");
  }
}

if (env.AGENT_LLM_API_KEY) {
  required("AGENT_LLM_MODEL");
  if (env.AGENT_LLM_BASE_URL) {
    try {
      const url = new URL(env.AGENT_LLM_BASE_URL);
      if (url.protocol !== "https:") {
        errors.push("AGENT_LLM_BASE_URL must use https");
      }
    } catch {
      errors.push("AGENT_LLM_BASE_URL is not a valid URL");
    }
  }
}

if (errors.length > 0) {
  console.error("Environment check failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Environment check: OK");
for (const note of notes) console.log(`- ${note}`);
