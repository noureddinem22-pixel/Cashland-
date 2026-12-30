#!/usr/bin/env node
// One-command online-checkout rollout. Merges vercel.json's non-secret env, then:
//   * without a provider token: prints exactly what is missing and how to run it
//     (exit 0 unless --strict),
//   * with a token: creates the provider products for every currency, then runs
//     the provider-aware preflight. It never prints a secret.
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { planBillingRollout } from "../lib/billing/rollout.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const { values } = parseArgs({
  options: {
    provider: { type: "string" },
    currencies: { type: "string", default: "all" },
    strict: { type: "boolean", default: false },
  },
});

const deployEnv = applyVercelEnv();
const plan = planBillingRollout({
  env: process.env,
  provider: values.provider,
  currencies: values.currencies,
});

if (deployEnv.applied > 0) {
  console.log(
    `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})`,
  );
}

console.log(`Billing rollout — provider ${plan.provider}`);

if (!plan.ready) {
  console.log(`BLOCKED: ${plan.tokenKey} is not set.`);
  console.log(`Set it, then run:\n  ${plan.setupCommand}\n  ${plan.preflightCommand}`);
  if (values.strict) process.exit(1);
  process.exit(0);
}

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
console.log(`\n→ ${plan.setupCommand}`);
execFileSync(npm, ["run", plan.setupScript, "--", ...plan.setupArgs], {
  stdio: "inherit",
});

console.log(`\n→ ${plan.preflightCommand}`);
try {
  execFileSync(npm, ["run", "billing:preflight", "--", "--check-provider"], {
    stdio: "inherit",
  });
} catch {
  console.error(
    "Preflight failed. Fix the reported blockers before enabling BILLING_ENABLED.",
  );
  process.exit(1);
}

console.log(
  `\nDone. Copy the printed IDs into Vercel as ${plan.envHint}, then set BILLING_ENABLED=true.`,
);
