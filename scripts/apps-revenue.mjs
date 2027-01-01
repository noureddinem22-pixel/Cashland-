#!/usr/bin/env node
// Noyau de revenus par application — imprime ce que chaque application DAHKA ONE
// peut vendre, par quel canal, dans quelle devise, et ce qui bloque encore.
// Lecture seule : aucun paiement, aucune transaction, aucun prix inventé.
// --strict sort en 1 tant qu'aucune application n'a de canal réellement ouvert.
import { parseArgs } from "node:util";
import { readManualKeyState } from "../lib/billing/manual-key-state.js";
import { getBillingConfig } from "../lib/billing/config.js";
import { applyVercelEnv } from "../lib/deploy-env.js";
import { buildAppRevenue } from "../lib/apps/monetization.js";
import { probeDatabase } from "../lib/health/database.js";
import { getAppMessages } from "../lib/apps/messages.js";

const { values } = parseArgs({
  options: {
    json: { type: "boolean", default: false },
    app: { type: "string" },
    "private-key": { type: "string" },
    strict: { type: "boolean", default: false },
    probe: { type: "boolean", default: false },
  },
});

const deployEnv = applyVercelEnv();
const keyState = readManualKeyState({
  config: getBillingConfig(process.env),
  privateKeyPath: values["private-key"],
});
// Sans `--probe`, la joignabilité de la base est inconnue (`null`) : le rapport
// dit « configurée », jamais « vérifiée ».
const probe = values.probe ? await probeDatabase({ env: process.env }) : null;
const report = buildAppRevenue({
  env: process.env,
  keyState,
  storeReachable: probe ? probe.reachable : null,
});
const apps = values.app
  ? report.apps.filter((app) => app.slug === String(values.app).trim())
  : report.apps;

if (values.app && apps.length === 0) {
  console.error(`Application inconnue : ${values.app}`);
  process.exit(2);
}

const t = getAppMessages("fr");
const CHANNEL_LABEL = t.channels;

function quoteLabel(app) {
  const channel = app.channels.find((entry) => entry.id === "quote" && entry.quote);
  if (!channel) return "—";
  return channel.quote.prices.map((price) => price.label).join(" / ");
}

function usageLabel(app) {
  const channel = app.channels.find((entry) => entry.id === "usage" && entry.usage);
  if (!channel) return "—";
  const quotas = channel.usage.quotas;
  const parts = Object.entries(quotas)
    .filter(([plan, quota]) => plan !== "free" && quota !== 0)
    .map(([plan, quota]) => `${plan} ${quota === null ? "sans plafond" : quota}`);
  return parts.join(" · ");
}

if (values.json) {
  console.log(JSON.stringify({ ...report, apps }, null, 2));
} else {
  const source = deployEnv.applied > 0 ? `${deployEnv.source} + env` : "env";
  const { summary, attribution } = report;
  console.log("Applications DAHKA ONE — noyau de revenus (lecture seule)");
  console.log(`Source de configuration : ${source}`);
  console.log(
    `Chemin de paiement : ${summary.payment.sellableCurrencies}/${summary.payment.totalCurrencies} devises encaissables (${summary.payment.revenuePath}) · compteur : ${summary.metering}`,
  );
  if (probe) {
    console.log(
      probe.configured
        ? `Base de données : ${probe.reachable ? "joignable" : `injoignable (${probe.code ?? "ERREUR"}${probe.sqlState ? `:${probe.sqlState}` : ""})`} · source ${probe.source ?? "env"}`
        : "Base de données : non configurée",
    );
  } else {
    console.log("Base de données : non sondée (--probe pour exécuter un vrai select 1)");
  }
  console.log("");
  const header = [
    "Application".padEnd(22),
    "État".padEnd(9),
    "Canaux".padEnd(40),
    "Valeur facturable".padEnd(22),
    "Devis de référence".padEnd(38),
    "API / mois",
  ].join(" ");
  console.log(header);
  for (const app of apps) {
    console.log(
      [
        app.slug.padEnd(22),
        app.status.padEnd(9),
        app.channels
          .map((channel) => CHANNEL_LABEL[channel.id] ?? channel.id)
          .join(", ")
          .padEnd(40),
        (t.valueUnits[app.valueUnit] ?? app.valueUnit).padEnd(22),
        quoteLabel(app).padEnd(38),
        usageLabel(app),
      ].join(" "),
    );
  }
  console.log("");
  console.log(
    `Résumé : ${summary.apps} applications · ${summary.live} avec un canal ouvert${summary.degraded ? ` · ${summary.degraded} dégradée(s)` : ""} · devis en ${summary.quotedCurrencies.join(", ") || "aucune devise"}`,
  );
  const blockers = {};
  for (const app of apps) {
    if (app.blockedBy) blockers[app.blockedBy] = (blockers[app.blockedBy] ?? 0) + 1;
  }
  for (const [code, count] of Object.entries(blockers).sort()) {
    console.log(`  ${code} ×${count}`);
  }
  console.log(
    attribution.state === "unmeasured"
      ? "Revenus par application : non mesurés — le registre de facturation ne porte pas l'application, aucune attribution n'est inventée."
      : "Revenus par application : voir le flux financier.",
  );
}

if (values.strict && report.summary.live === 0) {
  console.error(
    "\nAucune application n'a de canal de revenus ouvert : rien ne peut être encaissé aujourd'hui.",
  );
  process.exit(1);
}
