#!/usr/bin/env node
// DAHKA FLUX FINANCIER — prints the whole money path in one pass.
// Read-only. Merges vercel.json's non-secret env, then reports per-currency
// sellability, per-application channel state and the fastest path to the first
// euro. --strict exits 1 when no currency can be charged at all.
import { parseArgs } from "node:util";
import { getBillingConfig } from "../lib/billing/config.js";
import { readManualKeyState } from "../lib/billing/manual-key-state.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";
import { readMeasuredRevenue } from "../lib/revenue/ledger.js";
import { REVENUE_STATE } from "../lib/revenue/measured.js";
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

const deployEnv = applyVercelEnv();
const keyState = readManualKeyState({
  config: getBillingConfig(process.env),
  privateKeyPath: values["private-key"],
});
const measured = await readMeasuredRevenue({ env: process.env });
const flow = buildFinancialFlow({ env: process.env, keyState, measured });

function revenueLine(proven) {
  if (proven.state === REVENUE_STATE.UNMEASURED) {
    return `Revenus mesurés : aucun — registre illisible (${proven.reason ?? "source inconnue"})`;
  }
  const paid = `${proven.paidInvoiceCount} facture${proven.paidInvoiceCount > 1 ? "s" : ""} payée${proven.paidInvoiceCount > 1 ? "s" : ""}`;
  if (proven.state === REVENUE_STATE.EMPTY) {
    return `Revenus mesurés : aucun encaissement (registre lu, ${proven.invoiceCount} ligne${proven.invoiceCount > 1 ? "s" : ""})`;
  }
  if (proven.currencies.length === 1 && proven.netLabel) {
    return `Revenus mesurés : ${proven.netLabel} net (${paid})`;
  }
  const perCurrency = proven.currencies
    .map((row) => `${row.netLabel} ${row.currency.toUpperCase()}`)
    .join(", ");
  return `Revenus mesurés : ${perCurrency} net, jamais additionnés (${paid})`;
}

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
  console.log(`  ${revenueLine(flow.summary.provenRevenue)}`);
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

  console.log("Marchés — encaissable, puis encaissé");
  for (const wave of flow.revenueByMarket.waves) {
    const earning = flow.revenueByMarket.unmeasured
      ? "encaissement non mesuré"
      : `${wave.earning} encaissent${wave.singleCurrencyNet ? ` (${wave.singleCurrencyNet.netLabel})` : ""}`;
    console.log(
      `  ${wave.wave} ${wave.label.padEnd(34)} ${String(wave.chargeable).padStart(2)}/${String(wave.total).padEnd(3)} encaissables · ${earning}`,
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
