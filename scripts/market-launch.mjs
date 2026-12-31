#!/usr/bin/env node
// Per-market launch gate for the international price book. Read-only: it reads
// env keys and never calls a provider. `--strict` exits 1 while no market can
// take money, so a pipeline can gate a launch on it.
import { parseArgs } from "node:util";
import { getBillingConfig } from "../lib/billing/config.js";
import { formatMoney } from "../lib/billing/format.js";
import { readManualKeyState } from "../lib/billing/manual-key-state.js";
import { planMarketLaunch } from "../lib/billing/markets.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: {
    provider: { type: "string", default: process.env.BILLING_PROVIDER || "stripe" },
    currencies: { type: "string" },
    "private-key": { type: "string" },
    json: { type: "boolean", default: false },
    strict: { type: "boolean", default: false },
  },
});

const provider = String(values.provider).toLowerCase() === "polar" ? "polar" : "stripe";
const currencies = (values.currencies || "")
  .split(",")
  .map((code) => code.trim())
  .filter(Boolean);

const deployEnv = applyVercelEnv();
const keyState = readManualKeyState({
  config: getBillingConfig(process.env),
  privateKeyPath: values["private-key"],
});
const plan = planMarketLaunch({
  env: process.env,
  provider,
  currencies,
  keyState,
});

if (values.json) {
  console.log(
    JSON.stringify({ ...plan, configSource: deployEnv.source || "process.env" }, null, 2),
  );
} else {
  const money = (amount, currency) =>
    amount ? formatMoney(amount, currency, undefined) : "—";

  console.log(
    `Market launch — provider ${plan.provider}, ${plan.summary.total} market${plan.summary.total > 1 ? "s" : ""}\n`,
  );
  if (deployEnv.applied > 0) {
    console.log(
      `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})\n`,
    );
  }

  console.log("| Wave | Market | Currency | Monthly | Yearly | Status | Blockers |");
  console.log("| ---: | --- | --- | ---: | ---: | --- | --- |");
  for (const market of plan.markets) {
    console.log(
      `| ${market.wave} | ${market.marketLabel} | ${market.currency.toUpperCase()} | ${money(
        market.monthlyAmount,
        market.currency,
      )} | ${money(market.yearlyAmount, market.currency)} | ${market.status} | ${
        market.blockers.map((blocker) => blocker.code).join(", ") || "—"
      } |`,
    );
  }

  console.log(
    `\nChargeable now: ${plan.summary.chargeable}/${plan.summary.total} (checkout ${plan.summary.checkout}, manual ${plan.summary.manual}, prepared ${plan.summary.prepared}, blocked ${plan.summary.blocked}); launch-ready with no blocker: ${plan.summary.strictReady}.`,
  );
  for (const wave of plan.byWave) {
    console.log(
      `  Wave ${wave.wave} — ${wave.label}: ${wave.chargeable}/${wave.total} chargeable.`,
    );
  }
  console.log(`\nFirst market: ${plan.firstMarket || "none"}. Proven revenue: 0.`);

  if (!plan.summary.legalConfigured) {
    console.log(
      "\nNote: this audit reads process.env plus vercel.json only. If the six LEGAL_* live in the Vercel dashboard, production may already be sellable: check GET /api/health → capabilities.legalConfigured before concluding it is blocked.",
    );
  }
  if (plan.manualIssueBlocked) {
    console.log(
      "\nBLOCKER MANUAL_KEY_UNUSABLE: the configured public key has no matching private key here, so manual sales cannot be issued from this machine.",
    );
  }
  const next = plan.markets.find((market) => !market.chargeableNow);
  if (next) {
    console.log(`\nNext gate — ${next.currency.toUpperCase()} (wave ${next.wave}):`);
    for (const step of next.steps) console.log(`  - ${step}`);
  }
}

if (values.strict && plan.summary.strictReady === 0) {
  console.error(
    "\nSTRICT: no market can charge on its active channel yet. Set the six LEGAL_* values together, then one payment path (manual licence or provider price).",
  );
  process.exit(1);
}
