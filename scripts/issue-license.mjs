#!/usr/bin/env node
import { parseArgs } from "node:util";
import { issueManualLicense } from "../lib/billing/manual-license.js";

const { values } = parseArgs({
  options: {
    plan: { type: "string", default: "pro" },
    days: { type: "string", default: "365" },
    nonce: { type: "string" },
  },
});

const secret = process.env.BILLING_COOKIE_SECRET?.trim() || "";
if (secret.length < 32) {
  console.error("BILLING_COOKIE_SECRET must be set to at least 32 characters.");
  process.exit(1);
}

try {
  const issued = issueManualLicense({
    plan: values.plan,
    days: Number(values.days),
    secret,
    nonce: values.nonce,
  });
  console.log(`Plan: ${issued.plan}`);
  console.log(`Expires: ${new Date(issued.expiresAt).toISOString()}`);
  console.log(`License: ${issued.license}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "LICENSE_ISSUE_FAILED");
  process.exit(1);
}
