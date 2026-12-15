#!/usr/bin/env node
import { parseArgs } from "node:util";
import { issueManualLicense } from "../lib/billing/manual-license.js";

const { values } = parseArgs({
  options: {
    plan: { type: "string", default: "pro" },
    days: { type: "string", default: "365" },
    nonce: { type: "string" },
    invoice: { type: "boolean", default: false },
    amount: { type: "string" },
    currency: { type: "string", default: "eur" },
    email: { type: "string" },
  },
});

const secret = process.env.BILLING_COOKIE_SECRET?.trim() || "";
if (secret.length < 32) {
  console.error("BILLING_COOKIE_SECRET must be set to at least 32 characters.");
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
    console.error("--amount is required with --invoice (integer cents, above 0).");
    process.exit(1);
  }
}

try {
  const issued = issueManualLicense({
    plan: values.plan,
    days: Number(values.days),
    secret,
    nonce: values.nonce,
  });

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
      `Amount: ${(Number(values.amount) / 100).toFixed(2)} ${values.currency.toUpperCase()}`,
    );
    console.log(
      "The provider does not issue this invoice; have the legal mentions validated.",
    );
  }

  console.log(`Plan: ${issued.plan}`);
  console.log(`Expires: ${new Date(issued.expiresAt).toISOString()}`);
  console.log(`License: ${issued.license}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "LICENSE_ISSUE_FAILED");
  process.exit(1);
}
