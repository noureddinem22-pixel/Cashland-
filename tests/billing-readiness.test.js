import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { getBillingConfig } from "../lib/billing/config.js";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";
import {
  evaluateBillingReadiness,
  hasManualOrderChannel,
} from "../lib/billing/readiness.js";

const ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_ENFORCEMENT",
  "BILLING_PROVIDER",
  "BILLING_COOKIE_SECRET",
  "MANUAL_LICENSES",
  "MANUAL_LICENSE_PUBLIC_KEY",
  "BILLING_SITE_URL",
  "BILLING_SALES_EMAIL",
  "MANUAL_ORDER_URL",
  "MANUAL_ORDER_URL_AED",
  "BILLING_TRIAL_DAYS",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "STRIPE_PRICE_PRO_MONTHLY_USD",
  "STRIPE_PRICE_PRO_YEARLY_USD",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_AUTOMATIC_TAX",
  "POLAR_ACCESS_TOKEN",
  "POLAR_PRODUCT_PRO_MONTHLY",
  "POLAR_PRODUCT_PRO_YEARLY",
  "POLAR_PRODUCT_PRO_MONTHLY_USD",
  "POLAR_PRODUCT_PRO_YEARLY_USD",
  "POLAR_WEBHOOK_SECRET",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "LEADS_WEBHOOK_URL",
  "LEADS_WEBHOOK_TOKEN",
  "EMAILS_ENABLED",
  "EMAIL_WEBHOOK_URL",
  "EMAIL_FROM",
  "EMAIL_REPLY_TO",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

function configureLegal() {
  process.env.LEGAL_ENTITY_NAME = "DAHKA";
  process.env.LEGAL_ENTITY_ADDRESS = "1 rue Test, Paris";
  process.env.LEGAL_CONTACT_EMAIL = "contact@dahka.test";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Amina Test";
  process.env.LEGAL_HOST_NAME = "Vercel";
  process.env.LEGAL_HOST_ADDRESS = "1 place Test, Paris";
}

function configureStripe() {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_ENFORCEMENT = "true";
  process.env.BILLING_PROVIDER = "stripe";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  process.env.STRIPE_SECRET_KEY = "sk_live_123";
  process.env.STRIPE_PRICE_PRO_MONTHLY = "price_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY = "price_yearly";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_123";
  process.env.STRIPE_AUTOMATIC_TAX = "true";
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
  process.env.EMAILS_ENABLED = "true";
  process.env.EMAIL_WEBHOOK_URL = "https://email.test/hook";
  process.env.EMAIL_FROM = "DAHKA IA <no-reply@dahka.test>";
  configureLegal();
}

function codes(report) {
  return report.blockers.map((item) => item.code);
}

test("an empty environment reports every revenue blocker", () => {
  reset();
  const report = evaluateBillingReadiness({});
  assert.equal(report.ok, false);
  for (const code of [
    "BILLING_DISABLED",
    "ENTITLEMENT_SECRET_MISSING",
    "LEGAL_NOT_CONFIGURED",
  ]) {
    assert.ok(codes(report).includes(code), `missing ${code}`);
  }
  assert.equal(codes(report).includes("PROVIDER_NOT_CONFIGURED"), false);
});

test("online billing without a provider still blocks", () => {
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  assert.ok(codes(report).includes("PROVIDER_NOT_CONFIGURED"));
  assert.ok(codes(report).includes("WEBHOOK_NOT_CONFIGURED"));
});

test("manual licenses alone are a valid launch path", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.deepEqual(report.blockers, []);
  assert.ok(report.warnings.some((item) => item.code === "MANUAL_ONLY"));
});

test("manual licenses with a public key and no secret are ready", () => {
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.deepEqual(report.blockers, []);
  assert.ok(report.warnings.some((item) => item.code === "MANUAL_KEY_ONLY"));
});

test("manual key enforcement works without a server secret", () => {
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  process.env.BILLING_ENFORCEMENT = "true";
  configureLegal();

  const config = getBillingConfig(process.env);
  assert.equal(config.enforcement, true);
  assert.equal(config.quotaSecretPublic, true);

  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(report.enforcement, true);
  assert.equal(
    report.warnings.some((item) => item.code === "FUNNEL_DORMANT"),
    false,
  );
  assert.ok(report.warnings.some((item) => item.code === "QUOTA_SOFT"));
});

test("the legal contact email doubles as the sales fallback", () => {
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_SITE_URL = "https://dahka.test";
  configureLegal();

  const config = getBillingConfig(process.env);
  assert.equal(config.salesEmail, "contact@dahka.test");
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.deepEqual(report.blockers, []);
});

test("BILLING_SALES_EMAIL overrides the legal contact fallback", () => {
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  configureLegal();

  assert.equal(getBillingConfig(process.env).salesEmail, "sales@dahka.test");
});

test("an invalid manual public key keeps the launch blocked", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = "not-a-valid-key";
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  assert.ok(codes(report).includes("ENTITLEMENT_SECRET_MISSING"));
});

test("manual licenses without legal identity or a sales contact are blocked", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  assert.ok(codes(report).includes("LEGAL_NOT_CONFIGURED"));
  assert.ok(codes(report).includes("SALES_EMAIL_MISSING"));
});

test("a leads webhook is a valid manual order path", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(getBillingConfig(process.env).salesEmail, "contact@dahka.test");
  assert.equal(
    report.warnings.some((item) => item.code === "SALES_EMAIL_MISSING"),
    false,
  );
});

test("a manual order URL alone is a valid order path", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.MANUAL_ORDER_URL = "https://pay.dahka.test/pro";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(
    report.warnings.some((item) => item.code === "SALES_EMAIL_MISSING"),
    false,
  );
});

test("a per-currency manual order URL alone is a valid order path", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.MANUAL_ORDER_URL_AED = "https://pay.dahka.test/ae";
  configureLegal();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(getBillingConfig(process.env).manualOrderConfigured, true);
  assert.equal(
    report.warnings.some((item) => item.code === "SALES_EMAIL_MISSING"),
    false,
  );
});

test("a leads webhook without legal pages is not an order path", () => {
  process.env.MANUAL_LICENSES = "true";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.LEADS_WEBHOOK_URL = "https://hooks.test/leads";
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  assert.ok(report.blockers.some((item) => item.code === "SALES_EMAIL_MISSING"));
  assert.ok(report.blockers.some((item) => item.code === "LEGAL_NOT_CONFIGURED"));
});

test("the manual order channel predicate matches the pricing page", () => {
  assert.equal(hasManualOrderChannel({}), false);
  assert.equal(hasManualOrderChannel({ orderUrl: "https://pay.test" }), true);
  assert.equal(hasManualOrderChannel({ salesEmail: "sales@test" }), true);
  assert.equal(hasManualOrderChannel({ leadsConfigured: true }), false);
  assert.equal(
    hasManualOrderChannel({ leadsConfigured: true, legalConfigured: true }),
    true,
  );
});

test("a complete Stripe configuration is ready with no warnings", () => {
  configureStripe();
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.deepEqual(report.blockers, []);
  assert.deepEqual(report.warnings, []);
});

test("a monthly-only Stripe configuration is ready with an interval warning", () => {
  configureStripe();
  delete process.env.STRIPE_PRICE_PRO_YEARLY;
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(getBillingConfig(process.env).ready, true);
  assert.deepEqual(report.blockers, []);
  assert.ok(report.warnings.some((item) => item.code === "INTERVAL_NOT_CONFIGURED"));
});

test("a price in a non-default currency still opens online checkout", () => {
  configureStripe();
  delete process.env.STRIPE_PRICE_PRO_MONTHLY;
  delete process.env.STRIPE_PRICE_PRO_YEARLY;
  process.env.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_monthly";
  process.env.STRIPE_PRICE_PRO_YEARLY_USD = "price_usd_yearly";

  const config = getBillingConfig(process.env);
  assert.equal(config.ready, true);
  assert.equal(config.monthlyPriceConfigured, true);
  assert.equal(config.yearlyPriceConfigured, true);

  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(codes(report).includes("PROVIDER_NOT_CONFIGURED"), false);
  assert.equal(
    report.warnings.some((item) => item.code === "INTERVAL_NOT_CONFIGURED"),
    false
  );
});

test("one configured non-default interval warns but does not block", () => {
  configureStripe();
  delete process.env.STRIPE_PRICE_PRO_MONTHLY;
  delete process.env.STRIPE_PRICE_PRO_YEARLY;
  process.env.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_monthly";

  const config = getBillingConfig(process.env);
  assert.equal(config.ready, true);
  assert.equal(config.monthlyPriceConfigured, true);
  assert.equal(config.yearlyPriceConfigured, false);

  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(codes(report).includes("PROVIDER_NOT_CONFIGURED"), false);
  assert.ok(
    report.warnings.some((item) => item.code === "INTERVAL_NOT_CONFIGURED")
  );
});

test("missing legal identity blocks the launch", () => {
  configureStripe();
  delete process.env.LEGAL_ENTITY_NAME;
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  const legal = report.blockers.find((item) => item.code === "LEGAL_NOT_CONFIGURED");
  assert.ok(legal.message.includes("LEGAL_ENTITY_NAME"));
});

test("disabled Stripe automatic tax is a warning", () => {
  configureStripe();
  delete process.env.STRIPE_AUTOMATIC_TAX;
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.code === "TAX_AUTOMATIC_DISABLED"));
});

test("a Stripe test key is a launch warning", () => {
  configureStripe();
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.code === "STRIPE_TEST_MODE"));
});

test("missing Upstash and enforcement are warnings", () => {
  configureStripe();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.BILLING_SALES_EMAIL;
  delete process.env.BILLING_ENFORCEMENT;
  delete process.env.EMAILS_ENABLED;
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  const warningCodes = report.warnings.map((item) => item.code);
  assert.ok(warningCodes.includes("USAGE_STORE_MISSING"));
  assert.ok(warningCodes.includes("ENFORCEMENT_DISABLED"));
  assert.ok(warningCodes.includes("EMAILS_NOT_CONFIGURED"));
  assert.equal(warningCodes.includes("SALES_EMAIL_MISSING"), false);
});

test("a missing sales email is flagged when no legal contact exists", () => {
  configureStripe();
  delete process.env.BILLING_SALES_EMAIL;
  delete process.env.LEGAL_CONTACT_EMAIL;
  const report = evaluateBillingReadiness(process.env);
  assert.ok(report.blockers.some((item) => item.code === "LEGAL_NOT_CONFIGURED"));
  assert.ok(report.warnings.some((item) => item.code === "SALES_EMAIL_MISSING"));
});

test("Polar configuration is checked and trial days are applied", () => {
  reset();
  process.env.BILLING_ENABLED = "true";
  process.env.BILLING_PROVIDER = "polar";
  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_SITE_URL = "https://dahka.test";
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  process.env.BILLING_TRIAL_DAYS = "7";
  process.env.POLAR_ACCESS_TOKEN = "polar_oat_123";
  process.env.POLAR_PRODUCT_PRO_MONTHLY = "prod_monthly";
  process.env.POLAR_PRODUCT_PRO_YEARLY = "prod_yearly";
  process.env.POLAR_WEBHOOK_SECRET = "whsec_123";
  configureLegal();

  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.equal(report.provider, "polar");
  assert.equal(report.trialDays, 7);
  assert.equal(
    report.warnings.some((item) => item.code === "POLAR_TRIAL_IGNORED"),
    false,
  );
});

test("a non-https site URL is a blocker", () => {
  configureStripe();
  process.env.BILLING_SITE_URL = "http://dahka.test";
  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, false);
  assert.ok(codes(report).includes("SITE_URL_NOT_HTTPS"));
});

test("manual mode without enforcement warns that the funnel is dormant", () => {
  const pair = generateManualKeyPair();
  process.env.MANUAL_LICENSES = "true";
  process.env.MANUAL_LICENSE_PUBLIC_KEY = pair.publicKey;
  process.env.BILLING_SALES_EMAIL = "sales@dahka.test";
  configureLegal();

  const report = evaluateBillingReadiness(process.env);
  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.code === "FUNNEL_DORMANT"));

  process.env.BILLING_COOKIE_SECRET = "s".repeat(40);
  process.env.BILLING_ENFORCEMENT = "true";
  const enforced = evaluateBillingReadiness(process.env);
  assert.equal(
    enforced.warnings.some((item) => item.code === "FUNNEL_DORMANT"),
    false,
  );
});
