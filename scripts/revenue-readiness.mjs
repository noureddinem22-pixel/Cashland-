#!/usr/bin/env node
// Revenue control tower: audits the whole monetization stack and prints the
// fastest path to the first euro. Read-only.
import { parseArgs } from "node:util";
import { revenueReadiness } from "../lib/revenue/readiness.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: { currencies: { type: "string", default: "eur,usd,gbp,aed,dzd" } },
});

const currencies = String(values.currencies)
  .split(",")
  .map((c) => c.trim())
  .filter(Boolean);

const deployEnv = applyVercelEnv();
const r = revenueReadiness({ env: process.env, currencies });
const yes = (v) => (v ? "YES" : "NO");

console.log(`Revenue readiness — provider ${r.provider}\n`);
if (deployEnv.applied > 0) {
  console.log(
    `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})\n`,
  );
}

console.log("Payment paths");
console.log(`  Online checkout ready: ${yes(r.payment.checkoutReady)}`);
console.log(`  Manual license ready:  ${yes(r.payment.manualReady)}`);
console.log(
  `  Billing enabled: ${yes(r.payment.billingEnabled)} | provider creds: ${yes(r.payment.providerCreds)} | secret 32+: ${yes(r.payment.secretOk)} | public key: ${yes(r.payment.publicKeyOk)}`,
);

console.log("\nCompliance");
console.log(
  `  Legal identity: ${r.legal.ready ? "READY" : `BLOCKED (${r.legal.present}/${r.legal.required})`}`,
);

console.log("\nInternational coverage");
console.log(`  Sellable: ${r.coverage.sellable}/${r.coverage.total} currencies`);
for (const row of r.coverage.rows) {
  console.log(`    ${row.currency.toUpperCase()}: ${row.sellable ? "YES" : "NO"}`);
}

console.log("\nGrowth");
console.log(`  Retention emails: ${yes(r.retention.emailsEnabled)}`);
console.log(
  `  B2B leads webhook: ${yes(Boolean(r.b2b.leadsWebhook))} | legal gate: ${r.b2b.legalReady ? "open" : "closed"}`,
);
console.log(`  Affiliate feed: ${yes(r.affiliate.feedConfigured)}`);

console.log("\nConversion funnel");
console.log(
  r.funnel.enforcement
    ? `  Free quota + upgrade prompt: ON (${r.funnel.freeDailyMessages}/day)`
    : "  Free quota + upgrade prompt: OFF — the quota prompt never fires; the chat nudge and static CTAs still link to Pro",
);

console.log("\nFastest path to the first euro");
if (r.fastestPath.path === "manual") {
  console.log(
    "  → Verify the pair: npm run license:doctor -- --private-key .secrets/manual-license-private.key",
  );
  console.log(
    "  → Sell a Pro manual license now: npm run license:issue -- --private-key .secrets/manual-license-private.key --plan pro --days 365",
  );
} else if (r.fastestPath.path === "checkout") {
  console.log("  → Online checkout is ready: open /pricing and take a real payment.");
} else {
  console.log("  → Enable manual licenses (fastest, no provider):");
  for (const step of r.fastestPath.steps) console.log(`      ${step}`);
}

console.log("\nThis is a readiness report from your environment, not a revenue metric.");
