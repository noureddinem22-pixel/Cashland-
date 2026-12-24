#!/usr/bin/env node
/**
 * Jalon 3 preflight — EU/France legal compliance (LCEN, CGV/CGU, RGPD, L221-28)
 * and payment activation readiness check (Node.js / Termux compatible, no secrets printed).
 *
 * Usage:
 *   node scripts/jalon3-preflight.mjs
 *   node scripts/jalon3-preflight.mjs --json
 *   node scripts/jalon3-preflight.mjs --allow-unconfigured
 *   node scripts/jalon3-preflight.mjs --check-code-only
 */

import { applyVercelEnv } from "../lib/deploy-env.js";
import { evaluateJalon3Preflight } from "../lib/legal/jalon3-preflight.js";

applyVercelEnv();

const args = new Set(process.argv.slice(2));
const jsonMode = args.has("--json");
const allowUnconfigured = args.has("--allow-unconfigured");
const checkCodeOnly = args.has("--check-code-only");

const report = evaluateJalon3Preflight(process.env, { rootDir: process.cwd() });

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("===", report.milestone, "===");
  console.log("Statut global     :", report.overallStatus);
  console.log("Gardes code       :", report.codeStatus);
  console.log("Activation live   :", report.activationStatus);
  console.log(
    "Fournisseur       :",
    report.provider,
    `(Stripe mode: ${report.stripeMode})`,
  );
  console.log("LEGAL_* complet   :", report.legalConfigured ? "OUI" : "NON");
  console.log("Upstash Redis     :", report.usageStoreConfigured ? "OUI" : "NON");
  console.log(
    "PostgreSQL billing:",
    report.accountsEnabled && report.databaseConfigured ? "OUI" : "NON",
  );
  console.log("\nGardes Jalon 3 :");
  for (const check of report.guards.checks) {
    console.log(`  [${check.status}] ${check.id} — ${check.detail}`);
  }
  console.log("\nCouverture multi-devises (EUR / USD / DZD) :");
  for (const item of report.currencyCoverage) {
    console.log(
      `  [${item.status}] ${item.currency} — mensuel:${item.monthlyConfigured ? "oui" : "non"} annuel:${item.yearlyConfigured ? "oui" : "non"}`,
    );
  }
  if (report.blockers.length > 0) {
    console.log("\nBloquants avant activation live :");
    for (const blocker of report.blockers) {
      console.log(`  [BLOQUÉ] ${blocker.code} — ${blocker.message}`);
    }
  }
  if (report.warnings.length > 0) {
    console.log("\nPoints à vérifier :");
    for (const warning of report.warnings) {
      console.log(`  [À VÉRIFIER] ${warning.code} — ${warning.message}`);
    }
  }
}

if (checkCodeOnly) {
  process.exit(report.codeStatus === "CONFIRMÉ" ? 0 : 1);
}

if (allowUnconfigured) {
  process.exit(report.codeStatus === "CONFIRMÉ" ? 0 : 1);
}

process.exit(report.readyForActivation ? 0 : 1);
