#!/usr/bin/env node
// Reports which currencies can actually be charged, per provider price config.
// Read-only: inspects env keys, never calls the provider.
import { parseArgs } from "node:util";
import { coverageReport } from "../lib/billing/coverage.js";
import { getBillingConfig } from "../lib/billing/config.js";
import { readManualKeyState } from "../lib/billing/manual-key-state.js";
import { formatMoney } from "../lib/billing/format.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: {
    provider: { type: "string", default: process.env.BILLING_PROVIDER || "stripe" },
    currencies: { type: "string" },
    markets: { type: "string" },
  },
});

const provider = String(values.provider).toLowerCase() === "polar" ? "polar" : "stripe";
const currencies = (values.currencies || values.markets || "")
  .split(",")
  .map((c) => c.trim())
  .filter(Boolean);

const deployEnv = applyVercelEnv();
const report = coverageReport({ env: process.env, provider, currencies });
const money = (amount, currency) =>
  amount ? formatMoney(amount, currency, undefined) : "—";

console.log(
  `Pricing coverage — provider ${provider}, default currency ${report.defaultCurrency.toUpperCase()}\n`,
);
if (deployEnv.applied > 0) {
  console.log(
    `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})\n`,
  );
}
const keyState = readManualKeyState({ config: getBillingConfig(process.env) });
const keyUsable = !keyState || keyState.matches;
const manualLabel = (row) => {
  if (!row.manualSellable) return "no";
  if (!keyUsable) return "clé inutilisable";
  return report.summary.manualEnabled ? "YES" : "opt-in";
};

console.log(
  "| Currency | Monthly | Yearly | Monthly ID | Yearly ID | Checkout | Manual |",
);
console.log("| --- | ---: | ---: | --- | --- | --- | --- |");
for (const row of report.rows) {
  console.log(
    `| ${row.currency.toUpperCase()} | ${money(row.monthlyAmount, row.currency)} | ${money(
      row.yearlyAmount,
      row.currency,
    )} | ${row.sellableMonthly ? "yes" : "no"} | ${row.sellableYearly ? "yes" : "no"} | ${
      row.sellable ? "YES" : "NO"
    } | ${manualLabel(row)} |`,
  );
}

const { total, sellable, missing, coveragePct, manualSellable, manualEnabled } =
  report.summary;
if (!keyUsable) {
  console.log(
    `\nBLOCKER ${keyState.code}: a manual key cannot be issued, so the "clé inutilisable" currencies are not sellable yet.\n  Path: ${keyState.path}\n  Fix: restore that file, or rotate deliberately with \`npm run license:keygen -- --force\`\n  and deploy the printed public key. Verify with \`npm run revenue:readiness\`.`,
  );
}
console.log(
  `\nCheckout: ${sellable}/${total} currencies (${coveragePct}%). Missing: ${missing}.`,
);
console.log(
  `Manual key: ${manualSellable}/${total} currencies at the price-book amount, ${
    manualEnabled ? "enabled" : "disabled (set MANUAL_LICENSES=true)"
  }.`,
);
console.log(
  "A manual key is currency-agnostic: charge the displayed amount and issue the key with license:issue.",
);
console.log(
  "A currency with no provider ID still displays its price but is charged in the default currency.",
);

if (missing > 0) {
  console.log("\nTo make a currency chargeable locally, add these env keys:");
  for (const row of report.rows.filter((r) => !r.sellable)) {
    for (const key of row.missingKeys) console.log(`  ${key}=<id>`);
  }
  console.log(
    `\nCreate them with: npm run ${provider}:setup -- --currencies=<cur> --apply`,
  );
}
