#!/usr/bin/env node
// DAHKA FLUX FINANCIER — prints the whole money path in one pass.
// Read-only. Merges vercel.json's non-secret env, then reports per-currency
// sellability, per-application channel state and the fastest path to the first
// euro. --strict exits 1 when no currency can be charged at all.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { getBillingConfig } from "../lib/billing/config.js";
import { diagnoseManualKeyPair } from "../lib/billing/license-doctor.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: {
    json: { type: "boolean", default: false },
    focus: { type: "string" },
    "private-key": { type: "string" },
    strict: { type: "boolean", default: false },
  },
});

const focus = values.focus
  ? String(values.focus)
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
  : null;

function readManualKeyState(config) {
  if (!config.manualPublicKey) return null;
  const path = resolve(
    values["private-key"] ||
      process.env.MANUAL_LICENSE_PRIVATE_KEY_FILE ||
      ".secrets/manual-license-private.key",
  );
  let privateKey = "";
  try {
    privateKey = readFileSync(path, "utf8").trim();
  } catch {
    privateKey = "";
  }
  const diagnosis = diagnoseManualKeyPair({
    privateKey,
    publicKey: config.manualPublicKey,
  });
  return {
    path,
    present: Boolean(privateKey),
    matches: diagnosis.ok,
    code: diagnosis.code,
  };
}

const deployEnv = applyVercelEnv();
const keyState = readManualKeyState(getBillingConfig(process.env));
const flow = buildFinancialFlow({ env: process.env, keyState });

if (values.json) {
  console.log(JSON.stringify(flow, null, 2));
} else {
  const rows = focus
    ? flow.currencies.filter((row) => focus.includes(row.currency))
    : flow.currencies;

  console.log(`DAHKA flux financier — provider ${flow.provider}`);
  console.log(`Généré le ${flow.generatedAt}`);
  if (deployEnv.applied > 0) {
    console.log(
      `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})`,
    );
  }
  console.log("");

  console.log("Résumé");
  console.log(
    `  ${flow.summary.sellableCurrencies}/${flow.summary.totalCurrencies} devises encaissables` +
      ` (checkout ${flow.summary.checkout}, manuel ${flow.summary.manual},` +
      ` préparées ${flow.summary.prepared}, bloquées ${flow.summary.blocked})`,
  );
  console.log(`  Chemin de revenu actif : ${flow.summary.revenuePath}`);
  console.log(
    `  Revenus prouvés : ${(flow.summary.provenRevenueCents / 100).toFixed(2)} €`,
  );
  console.log(
    `  Applications avec canal actif : ${flow.applicationsReady}/${flow.applications.length}`,
  );
  console.log("");

  console.log("Devises");
  for (const row of rows) {
    console.log(
      `  ${row.currency.toUpperCase().padEnd(4)} ${row.status.padEnd(9)} ${row.monthlyLabel.padStart(12)} / ${row.yearlyLabel.padStart(12)}  ${row.nextAction}`,
    );
  }
  console.log("");

  console.log("Applications");
  for (const app of flow.applications) {
    console.log(
      `  ${app.id.padEnd(20)} ${app.monetization.padEnd(11)} ${app.status.padEnd(9)} ${app.path}`,
    );
  }
  console.log("");

  console.log("Blocages");
  if (flow.blockers.length === 0) {
    console.log("  aucun");
  }
  for (const blocker of flow.blockers) {
    console.log(
      `  [${blocker.severity}] ${blocker.code} (${blocker.owner}) — ${blocker.nextAction}`,
    );
  }
  console.log("");

  console.log("Chemin le plus court vers le premier euro");
  console.log(`  ${flow.fastestPath.path}`);
  for (const step of flow.fastestPath.steps) {
    console.log(`    → ${step}`);
  }
  console.log("");
  console.log(
    "Rapport de disponibilité de votre environnement, pas une mesure de revenu.",
  );
}

if (values.strict && flow.summary.revenuePath === "blocked") {
  console.error(
    "revenue:flow --strict — aucune devise encaissable : un chemin de paiement est requis.",
  );
  process.exit(1);
}
