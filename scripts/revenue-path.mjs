#!/usr/bin/env node
// DAHKA CHEMIN DE REVENUS — convertit un objectif annuel en unités à vendre par
// canal, à partir du price book réel et des offres de prestation. Lecture seule :
// aucun appel réseau, aucun prix inventé, aucun revenu mesuré.
import { parseArgs } from "node:util";
import { DEFAULT_CURRENCY } from "../lib/billing/pricing.js";
import { formatAmount } from "../lib/billing/format.js";
import { buildRevenuePath, DEFAULT_MIX } from "../lib/revenue/path.js";
import { toMinorUnits } from "../lib/revenue/model.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: {
    target: { type: "string", default: "1000000" },
    currency: { type: "string", default: DEFAULT_CURRENCY },
    mix: { type: "string" },
    deal: { type: "string", default: "199" },
    conversion: { type: "string", default: "0.01" },
    close: { type: "string", default: "0.25" },
    visitors: { type: "string", default: "3000" },
    capacity: { type: "string", default: "4" },
    json: { type: "boolean", default: false },
    strict: { type: "boolean", default: false },
  },
});

function number(value, fallback) {
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseMix(raw) {
  if (!raw) return undefined;
  const mix = {};
  for (const pair of String(raw).split(",")) {
    const [id, value] = pair.split("=").map((part) => part?.trim());
    if (!id || value === undefined) continue;
    mix[id] = number(value, 0);
  }
  return Object.keys(mix).length ? mix : undefined;
}

const currency = String(values.currency || DEFAULT_CURRENCY).toLowerCase();
const deployEnv = applyVercelEnv();

const path = buildRevenuePath({
  target: number(values.target, 1000000),
  currency,
  mix: parseMix(values.mix),
  dealMonthlyMinor: toMinorUnits(number(values.deal, 199), currency),
  conversionRate: number(values.conversion, 0.01),
  closeRate: number(values.close, 0.25),
  monthlyVisitors: number(values.visitors, 3000),
  serviceCapacity: number(values.capacity, 4),
  env: process.env,
});

if (values.json) {
  console.log(JSON.stringify(path, null, 2));
} else {
  console.log(
    `DAHKA chemin de revenus — objectif ${path.targetLabel} par an (${currency.toUpperCase()})`,
  );
  console.log(`Généré le ${path.generatedAt}`);
  if (deployEnv.applied > 0) {
    console.log(
      `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})`,
    );
  }
  console.log("");

  console.log("Canaux requis");
  for (const row of path.channels) {
    console.log(
      `  ${row.label.padEnd(46)} ${String(row.sharePct).padStart(3)} %  x ${row.annualValueLabel.padStart(12)}  →  ${String(row.units).padStart(6)} ${row.unit}${row.units > 1 ? "s" : ""}`,
    );
  }
  console.log(
    `  Total atteint : ${path.totals.achievedLabel}` +
      (path.totals.surplusMinor > 0
        ? ` (arrondi supérieur de ${formatAmount(path.totals.surplusMinor, currency)})`
        : ""),
  );
  if (path.totals.shortfallMinor > 0) {
    console.log(
      `  Manque : ${formatAmount(path.totals.shortfallMinor, currency)} — un canal sans prix a été exclu`,
    );
  }
  console.log(
    `  Récurrent : ${path.totals.recurringAnnualLabel} · Ponctuel : ${path.totals.oneOffLabel}` +
      (path.totals.oneOffMinor > 0
        ? " (le ponctuel devra être revendu l'an prochain)"
        : ""),
  );
  console.log("");

  console.log("Funnel et délai");
  console.log(
    `  Self-serve : ${path.funnel.selfServeUnits} client(s) → ${path.funnel.visitorsNeeded ?? "?"} visiteurs à ${(path.funnel.conversionRate * 100).toFixed(1)} % de conversion`,
  );
  console.log(
    `  Vente directe : ${path.funnel.salesUnits} contrat(s) → ${path.funnel.quotesNeeded ?? "?"} devis à ${(path.funnel.closeRate * 100).toFixed(1)} % de signature`,
  );
  console.log(
    `  Délai estimé : ${path.timing.months ?? "?"} mois` +
      ` (self-serve ${path.timing.monthsSelfServe ?? "?"} · prestations ${path.timing.monthsServices ?? "?"})`,
  );
  console.log("");

  console.log("Techniques (statut réel de cet environnement)");
  for (const technique of path.techniques) {
    console.log(`  [${technique.status}] ${technique.label}`);
    console.log(`    ${technique.code} — ${technique.nextAction}`);
    console.log(`    gain : ${technique.cashLabel}`);
  }
  console.log("");

  console.log("Hypothèses (modifiables)");
  for (const line of path.assumptions) console.log(`  - ${line}`);
  if (Object.keys(path.mix).join(",") !== Object.keys(DEFAULT_MIX).join(",")) {
    console.log("  - Mix personnalisé via --mix");
  }
  console.log("");

  if (path.warnings.length) {
    console.log("Avertissements");
    for (const line of path.warnings) console.log(`  ! ${line}`);
    console.log("");
  }

  console.log("Blocages");
  const blockers = path.techniques.filter((technique) => technique.status !== "ready");
  if (blockers.length === 0) {
    console.log("  aucun : toutes les techniques sont exploitables");
  }
  for (const technique of blockers) {
    console.log(`  [${technique.status}] ${technique.code} — ${technique.label}`);
  }
  console.log("");
  console.log(`Chemin le plus court : ${path.readiness.fastestPath.path}`);
  for (const step of path.readiness.fastestPath.steps) {
    console.log(`  → ${step}`);
  }
  console.log("");
  console.log(
    "Planification dérivée d'hypothèses : revenu prouvé 0. Rien ici n'est une vente.",
  );
}

if (
  values.strict &&
  !path.techniques.some(
    (technique) => technique.status === "ready" && technique.takesPayment,
  )
) {
  console.error(
    "revenue:path --strict — aucune voie d'encaissement n'est prête : la configuration propriétaire (LEGAL_*, paiement) manque.",
  );
  process.exit(1);
}
