#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { formatMoney } from "../lib/billing/format.js";
import {
  getPrice,
  listDisplayCurrencies,
  normalizeCurrency,
} from "../lib/billing/pricing.js";
import { issueManualLicense } from "../lib/billing/manual-license.js";
import {
  generateManualKeyPair,
  issueManualLicenseV2,
} from "../lib/billing/manual-license-v2.js";
import {
  licenseMatchesPublicKey,
  readPublicKeyFromVercelConfig,
} from "../lib/billing/license-doctor.js";

function configuredPublicKey() {
  const fromEnv = (process.env.MANUAL_LICENSE_PUBLIC_KEY || "").trim();
  if (fromEnv) return fromEnv;
  try {
    const config = JSON.parse(readFileSync(resolve("vercel.json"), "utf8"));
    return readPublicKeyFromVercelConfig(config);
  } catch {
    return "";
  }
}

const { values } = parseArgs({
  options: {
    plan: { type: "string", default: "pro" },
    days: { type: "string", default: "365" },
    nonce: { type: "string" },
    invoice: { type: "boolean", default: false },
    amount: { type: "string" },
    currency: { type: "string", default: "eur" },
    email: { type: "string" },
    lead: { type: "string" },
    keygen: { type: "boolean", default: false },
    "private-key": { type: "string" },
    "public-key": { type: "string" },
    "public-key-out": { type: "string" },
    force: { type: "boolean", default: false },
  },
});

if (values.keygen) {
  const target = resolve(values["private-key"] || ".secrets/manual-license-private.key");
  if (existsSync(target) && !values.force) {
    console.error(
      `${target} already exists. Move it to a safe place or pass --force to rotate.`,
    );
    process.exit(1);
  }
  const pair = generateManualKeyPair();
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, pair.privateKey + "\n", { mode: 0o600 });
  if (values["public-key-out"]) {
    writeFileSync(resolve(values["public-key-out"]), pair.publicKey + "\n");
  }
  console.log(`Private key: ${target}`);
  console.log("Keep this file offline. It can issue licenses; never commit it.");
  console.log("Public key for vercel.json / MANUAL_LICENSE_PUBLIC_KEY:");
  console.log(pair.publicKey);
  process.exit(0);
}

const privateKey = values["private-key"]
  ? readFileSync(resolve(values["private-key"]), "utf8").trim()
  : "";
const secret = process.env.BILLING_COOKIE_SECRET?.trim() || "";
if (!privateKey && secret.length < 32) {
  console.error(
    "Set --private-key <file> (Ed25519) or BILLING_COOKIE_SECRET (32+ characters).",
  );
  process.exit(1);
}

if (values.invoice) {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required with --invoice.");
    process.exit(1);
  }
  if (!values.email) {
    console.error("--email is required with --invoice.");
    process.exit(1);
  }
  const amount = Number(values.amount);
  if (!Number.isInteger(amount) || amount <= 0) {
    console.error(
      "--amount is required with --invoice (integer minor units, above 0: cents for EUR/USD, whole units for XOF, thousandths for KWD/TND).",
    );
    process.exit(1);
  }
  if (!normalizeCurrency(values.currency)) {
    console.error(
      `INVALID_CURRENCY: --currency ${values.currency} is not in the price book. Known codes: ${listDisplayCurrencies().join(", ")}.`,
    );
    process.exit(1);
  }
  const expectedMonthly = getPrice(values.plan, "monthly", values.currency);
  const expectedYearly = getPrice(values.plan, "yearly", values.currency);
  const expectedAmounts = [expectedMonthly, expectedYearly].filter(
    (value) => value != null,
  );
  if (expectedAmounts.length && !expectedAmounts.includes(amount)) {
    console.warn(
      `Warning: --amount ${amount} is not a price-book amount for ${values.currency.toUpperCase()} (monthly ${expectedMonthly ?? "n/a"}, yearly ${expectedYearly ?? "n/a"}).`,
    );
  }
}

try {
  const issued = privateKey
    ? issueManualLicenseV2({
        plan: values.plan,
        days: Number(values.days),
        privateKey,
        nonce: values.nonce,
      })
    : issueManualLicense({
        plan: values.plan,
        days: Number(values.days),
        secret,
        nonce: values.nonce,
      });

  if (privateKey) {
    const publicKey = (values["public-key"] || configuredPublicKey()).trim();
    if (!publicKey) {
      console.error(
        "MANUAL_LICENSE_PUBLIC_KEY is required to verify the key before issuing.",
      );
      console.error("Set it in vercel.json or pass --public-key.");
      process.exit(1);
    }
    if (!licenseMatchesPublicKey(issued.license, publicKey)) {
      console.error(
        "The private key does not match MANUAL_LICENSE_PUBLIC_KEY. No key was issued.",
      );
      console.error("Run npm run license:doctor -- --private-key <file>.");
      process.exit(1);
    }
  }

  if (values.invoice) {
    const { getAccountsPool } = await import("../lib/accounts/db.js");
    const { recordManualSale } = await import("../lib/accounts/manual-sale.js");
    const { createAccountsRepository } = await import("../lib/accounts/repository.js");
    const repository = createAccountsRepository({ getPool: getAccountsPool });
    const sale = await recordManualSale({
      repository,
      email: values.email,
      licenseId: issued.subscriptionId,
      amount: Number(values.amount),
      currency: values.currency,
    });
    console.log(`Invoice: ${sale.invoice.invoice_number}`);
    console.log(
      `Amount: ${formatMoney(Number(values.amount), values.currency, "fr-FR")}`,
    );
    console.log(
      "The provider does not issue this invoice; have the legal mentions validated.",
    );

    if (values.lead) {
      // Attribution, not accounting: a failure here never hides a paid key.
      try {
        const { updateServiceLeadStatus } = await import("../lib/leads-store.js");
        const lead = await updateServiceLeadStatus({
          reference: values.lead,
          status: "won",
        });
        console.log(
          lead
            ? `Lead: ${lead.reference} -> won`
            : `Lead: ${values.lead} introuvable, vente enregistrée sans attribution.`,
        );
      } catch (error) {
        console.warn(
          `Lead: ${values.lead} non mis à jour (${error instanceof Error ? error.message : "erreur"}).`,
        );
      }
    }
  }

  console.log(`Plan: ${issued.plan}`);
  console.log(`Expires: ${new Date(issued.expiresAt).toISOString()}`);
  console.log(`License: ${issued.license}`);
  const site = (
    process.env.BILLING_SITE_URL ||
    process.env.SITE_URL ||
    "https://dahka-chatbot-repaired.vercel.app"
  ).replace(/\/+$/, "");
  console.log(`Activate at: ${site}/pricing#license`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "LICENSE_ISSUE_FAILED");
  process.exit(1);
}
