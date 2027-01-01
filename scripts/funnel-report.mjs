#!/usr/bin/env node
// DAHKA ACQUISITION MESURÉE — tunnel réel à côté de l'encaissement réel.
// Lecture seule. Ne calcule un taux que si les deux comptes qui le composent ont
// été mesurés ; sinon il écrit « non mesuré » au lieu d'un zéro.
import { parseArgs } from "node:util";
import { funnelErrorCode, listFunnelCounters } from "../lib/funnel.js";
import { applyVercelEnv } from "../lib/deploy-env.js";
import { formatAmount } from "../lib/billing/format.js";
import { readMeasuredRevenue } from "../lib/revenue/ledger.js";
import { REVENUE_STATE } from "../lib/revenue/measured.js";
import {
  ACQUISITION_STATE,
  acquisitionInputFromCounters,
  buildAcquisitionView,
} from "../lib/revenue/acquisition.js";

const { values } = parseArgs({
  options: {
    days: { type: "string" },
    json: { type: "boolean", default: false },
  },
});

const days = Math.min(Math.max(Number(values.days) || 30, 1), 365);
const deployEnv = applyVercelEnv();

let counters = { configured: false, days, rows: [] };
let countersReason = "FUNNEL_NOT_CONFIGURED";
try {
  counters = await listFunnelCounters({ days });
  if (!counters.configured) countersReason = "FUNNEL_NOT_CONFIGURED";
} catch (error) {
  countersReason = `FUNNEL_READ_FAILED:${funnelErrorCode(error)}`;
}
const funnel = acquisitionInputFromCounters(counters, countersReason);
const measured = await readMeasuredRevenue({ env: process.env });
const view = buildAcquisitionView({ funnel, measured });

if (values.json) {
  console.log(JSON.stringify({ funnel, revenue: measured, acquisition: view }, null, 2));
  process.exit(0);
}

const count = (value) => (value === null ? "non mesuré" : String(value));

console.log(`Acquisition mesurée — ${days} jours (${view.source ?? "source inconnue"})`);
if (deployEnv.applied) console.log(`(env: ${deployEnv.source})`);
console.log("");

if (view.state === ACQUISITION_STATE.UNMEASURED) {
  console.log(`Tunnel : non mesuré — ${view.reason ?? "aucune source"}`);
  console.log(
    "  Aucun compte, aucun taux, aucun revenu par visite n'est publié sans mesure.",
  );
} else {
  for (const step of view.steps) {
    console.log(`  ${step.id.padEnd(18)} ${count(step.count)}`);
  }
  console.log("");
  for (const conversion of view.conversions) {
    const rate =
      conversion.rate === null
        ? "non calculable"
        : `${(conversion.rate * 100).toFixed(2)} %`;
    const why = conversion.reason ? ` (${conversion.reason})` : "";
    console.log(`  ${conversion.from} -> ${conversion.to} : ${rate}${why}`);
  }
  if (view.postPurchase.length) {
    console.log("");
    for (const step of view.postPurchase) {
      console.log(`  après achat  ${step.id.padEnd(18)} ${count(step.count)}`);
    }
  }
}

console.log("");
if (measured.state === REVENUE_STATE.UNMEASURED) {
  console.log(
    `Encaissement : non mesuré — registre illisible (${measured.reason ?? "source inconnue"})`,
  );
} else if (measured.state === REVENUE_STATE.EMPTY) {
  console.log("Encaissement : aucun encaissement (registre lu)");
} else {
  const lines = measured.currencies.map(
    (row) => `${formatAmount(row.netMinor, row.currency)} ${row.currency.toUpperCase()}`,
  );
  console.log(`Encaissement mesuré : ${lines.join(" · ")}`);
}

if (view.revenue.revenuePerLandingViewMinor !== null) {
  console.log(
    `Encaissement par page d'accueil vue : ${formatAmount(
      view.revenue.revenuePerLandingViewMinor,
      view.revenue.revenuePerLandingViewCurrency,
    )} ${view.revenue.revenuePerLandingViewCurrency.toUpperCase()}`,
  );
} else if (view.state === ACQUISITION_STATE.MEASURED) {
  console.log(
    `Encaissement par page d'accueil vue : non calculable (${view.revenue.revenuePerLandingViewReason ?? "raison inconnue"})`,
  );
}

console.log("");
console.log("Limites affichées, pas cachées :");
console.log(
  "  - un événement est une action, pas une personne (aucun identifiant stocké) ;",
);
console.log(
  "  - un encaissement n'est pas attribué à une visite : un visiteur peut payer plus tard ;",
);
console.log("  - aucune conversion de devise n'est inventée.");
