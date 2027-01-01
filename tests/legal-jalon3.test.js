import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { POST as checkout } from "../app/api/billing/checkout/route.js";
import {
  consentToMetadata,
  LEGAL_CONSENT_VERSION,
  validateCheckoutConsent,
} from "../lib/legal/consent.js";
import { evaluateJalon3Preflight } from "../lib/legal/jalon3-preflight.js";
import {
  legalDirection,
  legalHtmlLang,
  resolveLegalLocale,
} from "../lib/legal/locale.js";
import { LEGAL_MESSAGES, legalMessages } from "../lib/legal/messages.js";

const MANAGED_ENV_KEYS = [
  "BILLING_ENABLED",
  "BILLING_PROVIDER",
  "BILLING_ENFORCEMENT",
  "BILLING_COOKIE_SECRET",
  "BILLING_SITE_URL",
  "BILLING_CURRENCY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_AUTOMATIC_TAX",
  "STRIPE_PRICE_PRO_MONTHLY",
  "STRIPE_PRICE_PRO_YEARLY",
  "STRIPE_PRICE_PRO_MONTHLY_EUR",
  "STRIPE_PRICE_PRO_YEARLY_EUR",
  "STRIPE_PRICE_PRO_MONTHLY_USD",
  "STRIPE_PRICE_PRO_YEARLY_USD",
  "STRIPE_PRICE_PRO_MONTHLY_DZD",
  "STRIPE_PRICE_PRO_YEARLY_DZD",
  "POLAR_ACCESS_TOKEN",
  "POLAR_WEBHOOK_SECRET",
  "POLAR_PRODUCT_PRO_MONTHLY",
  "POLAR_PRODUCT_PRO_YEARLY",
  "POLAR_API_BASE",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_FORM",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "LEGAL_MEDIATOR_NAME",
  "LEGAL_MEDIATOR_ADDRESS",
  "LEGAL_MEDIATOR_URL",
  "LEGAL_SIRET",
  "LEGAL_VAT",
  "LEGAL_COUNTRY",
  "LEGAL_UPDATED_AT",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "PRO_QUOTA_FAIL_CLOSED",
  "ACCOUNTS_ENABLED",
  "DATABASE_URL",
];

function saveEnv() {
  const snapshot = {};
  for (const key of MANAGED_ENV_KEYS) {
    snapshot[key] = process.env[key];
  }
  return snapshot;
}

function restoreEnv(snapshot) {
  for (const key of MANAGED_ENV_KEYS) {
    if (snapshot[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = snapshot[key];
    }
  }
}

function setLegalEnv(target = process.env) {
  target.LEGAL_ENTITY_NAME = "Test Editeur SASU";
  target.LEGAL_ENTITY_ADDRESS = "10 rue Exemple, 75001 Paris";
  target.LEGAL_CONTACT_EMAIL = "legal@example.test";
  target.LEGAL_PUBLICATION_DIRECTOR = "Direction Exemple";
  target.LEGAL_HOST_NAME = "Vercel Inc.";
  target.LEGAL_HOST_ADDRESS = "440 N Barranca Ave, Covina, CA 91723, USA";
  target.LEGAL_MEDIATOR_NAME = "Médiateur Exemple";
  target.LEGAL_MEDIATOR_ADDRESS = "1 rue Exemple, 75000 Paris";
  target.LEGAL_MEDIATOR_URL = "https://mediator.example.test";
}

function setStripeEnv(target = process.env) {
  target.BILLING_ENABLED = "true";
  target.BILLING_PROVIDER = "stripe";
  target.BILLING_ENFORCEMENT = "enforce";
  target.BILLING_COOKIE_SECRET = "s".repeat(40);
  target.BILLING_SITE_URL = "https://dahka.example.test";
  target.STRIPE_SECRET_KEY = "sk_test_jalon3_secret_marker_999";
  target.STRIPE_WEBHOOK_SECRET = "whsec_jalon3_secret_marker_999";
  target.STRIPE_PRICE_PRO_MONTHLY = "price_eur_m";
  target.STRIPE_PRICE_PRO_YEARLY = "price_eur_y";
}

function keyPaths(value, prefix = "") {
  if (!value || typeof value !== "object") return [prefix];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      keyPaths(item, `${prefix}[${index}]`),
    );
  }
  return Object.keys(value)
    .sort()
    .flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key));
}

function leafStrings(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap((item) => leafStrings(item));
  if (value && typeof value === "object") {
    return Object.values(value).flatMap((item) => leafStrings(item));
  }
  return [];
}

function sameOriginRequest(body) {
  return new Request("https://dahka.example.test/api/billing/checkout", {
    method: "POST",
    headers: {
      origin: "https://dahka.example.test",
      "x-forwarded-host": "dahka.example.test",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

test(
  "validateCheckoutConsent enforces strict boolean acceptance of L221-28 waiver and terms",
  () => {
    for (const invalid of [
      null,
      {},
      { withdrawalWaiverAccepted: true },
      { termsAccepted: true },
      { withdrawalWaiverAccepted: false, termsAccepted: true },
      { withdrawalWaiverAccepted: true, termsAccepted: false },
      { withdrawalWaiverAccepted: "true", termsAccepted: "true" },
    ]) {
      const result = validateCheckoutConsent(invalid);
      assert.equal(result.ok, false);
      assert.equal(result.code, "WITHDRAWAL_WAIVER_REQUIRED");
    }

    const fixedNow = new Date("2026-12-24T15:30:00.000Z");
    const valid = validateCheckoutConsent(
      {
        withdrawalWaiverAccepted: true,
        termsAccepted: true,
        legalConsentVersion: "2026-12-24",
      },
      { now: fixedNow },
    );
    assert.equal(valid.ok, true);
    assert.equal(valid.consent.acceptedAt, "2026-12-24T15:30:00.000Z");
    assert.equal(valid.consent.version, LEGAL_CONSENT_VERSION);

    assert.deepEqual(consentToMetadata(valid.consent), {
      l221_28_waiver_accepted: "true",
      l221_28_waiver_timestamp: "2026-12-24T15:30:00.000Z",
      terms_accepted: "true",
      legal_consent_version: LEGAL_CONSENT_VERSION,
    });
  },
);

test(
  "LEGAL_MESSAGES keeps strict key parity across fr, en, ar, dz and uses Algerian Darija without Moroccan markers",
  () => {
    const baseline = keyPaths(LEGAL_MESSAGES.fr);
    for (const locale of ["en", "ar", "dz"]) {
      assert.deepEqual(keyPaths(LEGAL_MESSAGES[locale]), baseline);
    }

    for (const locale of ["fr", "en", "ar", "dz"]) {
      const strings = leafStrings(LEGAL_MESSAGES[locale]);
      assert.ok(strings.length > 40);
      for (const text of strings) {
        assert.ok(text.trim().length > 0, `Empty legal string in ${locale}`);
      }
      const joined = strings.join(" ");
      assert.match(joined, /L221-28/);
      assert.match(joined, /EUR/);
      assert.match(joined, /USD/);
      assert.match(joined, /DZD/);
      assert.match(joined, /CNIL/);
      assert.doesNotMatch(
        joined,
        /ODR platform|Online Dispute Resolution|plateforme européenne de règlement en ligne|RLL|منصة الاتحاد الأوروبي.*النزاعات/i,
        `Obsolete EU ODR platform reference found in ${locale}`,
      );
      assert.ok(LEGAL_MESSAGES[locale].cgv.s4Disabled);
      assert.ok(LEGAL_MESSAGES[locale].cgv.s5Disabled);
      assert.ok(LEGAL_MESSAGES[locale].privacy.noCardNoteDisabled);
      assert.ok(LEGAL_MESSAGES[locale].contact.billingDisabledBody);
    }

    const dzText = leafStrings(LEGAL_MESSAGES.dz).join(" ");
    assert.match(dzText, /دروك/);
    assert.match(dzText, /تاع/);
    for (const moroccanMarker of [
      "ديال",
      "مزيان",
      "واخا",
      "دغيا",
      "كندير",
      "زوين",
    ]) {
      assert.equal(
        dzText.includes(moroccanMarker),
        false,
        `Moroccan marker found in dz legal messages: ${moroccanMarker}`,
      );
    }
  },
);

test(
  "legal locale helpers resolve cookies, Accept-Language, RTL direction and ar-DZ lang",
  () => {
    assert.equal(resolveLegalLocale("dahka_locale=dz", {}), "dz");
    assert.equal(resolveLegalLocale("dahka_locale=ar", {}), "ar");
    assert.equal(
      resolveLegalLocale("", { "accept-language": "en-US,en;q=0.9" }),
      "en",
    );
    assert.equal(
      resolveLegalLocale("", { "accept-language": "ar-DZ,ar;q=0.9" }),
      "ar",
    );
    assert.equal(resolveLegalLocale("", {}), "fr");

    assert.equal(legalDirection("fr"), "ltr");
    assert.equal(legalDirection("en"), "ltr");
    assert.equal(legalDirection("ar"), "rtl");
    assert.equal(legalDirection("dz"), "rtl");
    assert.equal(legalHtmlLang("dz"), "ar-DZ");
    assert.equal(
      legalMessages("unknown").layout.pill,
      LEGAL_MESSAGES.fr.layout.pill,
    );
  },
);

test(
  "POST /api/billing/checkout fails closed with 503 LEGAL_NOT_CONFIGURED when LEGAL_* is absent",
  async () => {
    const snapshot = saveEnv();
    try {
      restoreEnv({});
      setStripeEnv();
      const response = await checkout(
        sameOriginRequest({
          interval: "monthly",
          withdrawalWaiverAccepted: true,
          termsAccepted: true,
        }),
      );
      assert.equal(response.status, 503);
      const data = await response.json();
      assert.equal(data.code, "LEGAL_NOT_CONFIGURED");
    } finally {
      restoreEnv(snapshot);
    }
  },
);

test(
  "POST /api/billing/checkout fails closed when French consumer mediator details are missing",
  async () => {
    const snapshot = saveEnv();
    try {
      restoreEnv({});
      setStripeEnv();
      setLegalEnv();
      delete process.env.LEGAL_MEDIATOR_NAME;
      const response = await checkout(
        sameOriginRequest({
          interval: "monthly",
          withdrawalWaiverAccepted: true,
          termsAccepted: true,
        }),
      );
      assert.equal(response.status, 503);
      const data = await response.json();
      assert.equal(data.code, "CONSUMER_MEDIATOR_NOT_CONFIGURED");
    } finally {
      restoreEnv(snapshot);
    }
  },
);

test(
  "POST /api/billing/checkout rejects missing L221-28 waiver with 400 WITHDRAWAL_WAIVER_REQUIRED",
  async () => {
    const snapshot = saveEnv();
    try {
      restoreEnv({});
      setStripeEnv();
      setLegalEnv();
      const response = await checkout(
        sameOriginRequest({ interval: "monthly" }),
      );
      assert.equal(response.status, 400);
      const data = await response.json();
      assert.equal(data.code, "WITHDRAWAL_WAIVER_REQUIRED");
    } finally {
      restoreEnv(snapshot);
    }
  },
);

test(
  "POST /api/billing/checkout propagates L221-28 consent metadata to Stripe",
  async () => {
    const snapshot = saveEnv();
    const originalFetch = globalThis.fetch;
    let capturedBody = "";
    try {
      restoreEnv({});
      setStripeEnv();
      setLegalEnv();
      globalThis.fetch = async (url, init) => {
        assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
        capturedBody = String(init?.body || "");
        return new Response(
          JSON.stringify({
            id: "cs_test_1",
            url: "https://checkout.stripe.com/c/pay/cs_test_1",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      };

      const response = await checkout(
        sameOriginRequest({
          interval: "monthly",
          withdrawalWaiverAccepted: true,
          termsAccepted: true,
        }),
      );
      assert.equal(response.status, 200);
      const params = new URLSearchParams(capturedBody);
      assert.equal(params.get("metadata[l221_28_waiver_accepted]"), "true");
      assert.equal(params.get("metadata[terms_accepted]"), "true");
      assert.equal(
        params.get("metadata[legal_consent_version]"),
        LEGAL_CONSENT_VERSION,
      );
      assert.ok(params.get("metadata[l221_28_waiver_timestamp]"));
      assert.equal(
        params.get("subscription_data[metadata][l221_28_waiver_accepted]"),
        "true",
      );
    } finally {
      globalThis.fetch = originalFetch;
      restoreEnv(snapshot);
    }
  },
);

test(
  "POST /api/billing/checkout propagates L221-28 consent metadata to Polar",
  async () => {
    const snapshot = saveEnv();
    const originalFetch = globalThis.fetch;
    let capturedPayload = null;
    try {
      restoreEnv({});
      setLegalEnv();
      process.env.BILLING_ENABLED = "true";
      process.env.BILLING_PROVIDER = "polar";
      process.env.BILLING_COOKIE_SECRET = "p".repeat(40);
      process.env.BILLING_SITE_URL = "https://dahka.example.test";
      process.env.POLAR_ACCESS_TOKEN = "polar_oat_test_marker";
      process.env.POLAR_WEBHOOK_SECRET = "polar_whs_test_marker";
      process.env.POLAR_PRODUCT_PRO_MONTHLY = "prod_polar_m";
      process.env.POLAR_API_BASE = "https://sandbox-api.polar.sh";

      globalThis.fetch = async (url, init) => {
        assert.equal(url, "https://sandbox-api.polar.sh/v1/checkouts/");
        capturedPayload = JSON.parse(String(init?.body || "{}"));
        return new Response(
          JSON.stringify({
            id: "chk_1",
            url: "https://sandbox.polar.sh/checkout/chk_1",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      };

      const response = await checkout(
        sameOriginRequest({
          interval: "monthly",
          withdrawalWaiverAccepted: true,
          termsAccepted: true,
        }),
      );
      assert.equal(response.status, 200);
      assert.equal(capturedPayload?.metadata?.l221_28_waiver_accepted, "true");
      assert.equal(capturedPayload?.metadata?.terms_accepted, "true");
      assert.equal(
        capturedPayload?.metadata?.legal_consent_version,
        LEGAL_CONSENT_VERSION,
      );
      assert.ok(capturedPayload?.metadata?.l221_28_waiver_timestamp);
    } finally {
      globalThis.fetch = originalFetch;
      restoreEnv(snapshot);
    }
  },
);

test(
  "ProCheckoutPanel checkbox defaults to unchecked and LegalLayout stays fail-closed 404",
  () => {
    const panelSource = readFileSync(
      resolve(process.cwd(), "app/pricing/pro-checkout-panel.js"),
      "utf8",
    );
    assert.match(panelSource, /useState\(false\)/);
    assert.match(panelSource, /href="\/cgv"/);
    assert.match(panelSource, /href="\/confidentialite"/);

    const layoutSource = readFileSync(
      resolve(process.cwd(), "app/(legal)/layout.js"),
      "utf8",
    );
    assert.match(layoutSource, /if \(!legal\.configured\) notFound\(\)/);
  },
);

test(
  "evaluateJalon3Preflight reports PRÉPARÉ on empty env and CONFIRMÉ on complete env without leaking secrets",
  () => {
    const emptyReport = evaluateJalon3Preflight({}, { rootDir: process.cwd() });
    assert.equal(emptyReport.codeStatus, "CONFIRMÉ");
    assert.equal(emptyReport.activationStatus, "BLOQUÉ");
    assert.equal(emptyReport.overallStatus, "PRÉPARÉ");
    assert.equal(emptyReport.readyForActivation, false);
    assert.equal(emptyReport.legalMissing.length, 6);
    assert.ok(
      emptyReport.blockers.some(
        (item) => item.code === "CONSUMER_MEDIATOR_NOT_CONFIGURED",
      ),
    );

    const fullEnv = {};
    setLegalEnv(fullEnv);
    setStripeEnv(fullEnv);
    fullEnv.LEGAL_ENTITY_FORM = "SASU";
    fullEnv.LEGAL_SIRET = "12345678900011";
    fullEnv.LEGAL_UPDATED_AT = "2026-12-24";
    const fakeStripeLive = ["sk", "live", "jalon3_marker_999"].join("_");
    const fakeDbUrl = [
      "postgres",
      "://",
      "user",
      ":",
      "db_marker_999",
      "@localhost/testdb",
    ].join("");
    fullEnv.STRIPE_SECRET_KEY = fakeStripeLive;
    fullEnv.STRIPE_AUTOMATIC_TAX = "true";
    fullEnv.STRIPE_PRICE_PRO_MONTHLY_EUR = "price_eur_m";
    fullEnv.STRIPE_PRICE_PRO_YEARLY_EUR = "price_eur_y";
    fullEnv.STRIPE_PRICE_PRO_MONTHLY_USD = "price_usd_m";
    fullEnv.STRIPE_PRICE_PRO_YEARLY_USD = "price_usd_y";
    fullEnv.STRIPE_PRICE_PRO_MONTHLY_DZD = "price_dzd_m";
    fullEnv.STRIPE_PRICE_PRO_YEARLY_DZD = "price_dzd_y";
    fullEnv.UPSTASH_REDIS_REST_URL = "https://example-redis.upstash.io";
    fullEnv.UPSTASH_REDIS_REST_TOKEN = "upstash_secret_marker_999";
    fullEnv.PRO_QUOTA_FAIL_CLOSED = "true";
    fullEnv.ACCOUNTS_ENABLED = "true";
    fullEnv.DATABASE_URL = fakeDbUrl;

    const fullReport = evaluateJalon3Preflight(fullEnv, {
      rootDir: process.cwd(),
    });
    assert.equal(fullReport.codeStatus, "CONFIRMÉ");
    assert.equal(fullReport.activationStatus, "CONFIRMÉ");
    assert.equal(fullReport.overallStatus, "CONFIRMÉ");
    assert.equal(fullReport.readyForActivation, true);
    assert.equal(fullReport.blockers.length, 0);
    assert.equal(fullReport.warnings.length, 0);
    for (const item of fullReport.currencyCoverage) {
      assert.equal(item.status, "CONFIRMÉ");
    }

    const serialized = JSON.stringify(fullReport);
    for (const secret of [
      fakeStripeLive,
      "whsec_jalon3_secret_marker_999",
      "upstash_secret_marker_999",
      "db_marker_999",
      "s".repeat(40),
    ]) {
      assert.equal(
        serialized.includes(secret),
        false,
        "Secret leaked in preflight output",
      );
    }
  },
);
