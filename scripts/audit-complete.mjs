#!/usr/bin/env node
/**
 * Audit d'ingénierie complet — les neuf étapes, exécutées pour de vrai.
 *
 * Usage:
 *   node scripts/audit-complete.mjs            # rapport daté, code 1 sur défaut de code
 *   node scripts/audit-complete.mjs --strict   # code 1 aussi sur blocage propriétaire
 *   node scripts/audit-complete.mjs --json
 *   node scripts/audit-complete.mjs --no-build --no-tests   # rapide, mesures manquantes = unknown
 *   node scripts/audit-complete.mjs --deployed   # inclut verify:prod (réseau)
 *
 * Aucun secret n'est imprimé. Une porte non exécutée reste « non mesurée » :
 * le rapport ne transforme jamais une absence de mesure en succès.
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { applyVercelEnv } from "../lib/deploy-env.js";
import {
  buildAuditPipeline,
  auditExitCode,
  STAGE_STATUS,
} from "../lib/audit/pipeline.js";

const execFileAsync = promisify(execFile);

const TIMEOUT_MS = 900_000;

// Chaque commande est fixe : ni shell, ni interpolation, ni argument fourni.
const COMMANDS = {
  seo: { cmd: "npm", args: ["run", "seo:audit"] },
  tools: { cmd: "npm", args: ["run", "tools:audit"] },
  repo: { cmd: "npm", args: ["run", "audit:repo"] },
  apps: { cmd: "npm", args: ["run", "apps:audit"] },
  backup: { cmd: "npm", args: ["run", "backup:verify"] },
  tests: { cmd: "npm", args: ["test"] },
  lint: { cmd: "npm", args: ["run", "lint"] },
  build: { cmd: "npm", args: ["run", "build"] },
  integration: { cmd: "npm", args: ["run", "test:rls"] },
  e2e: { cmd: "npm", args: ["run", "test:e2e"] },
  secrets: { cmd: "npm", args: ["run", "scan:secrets"] },
  env: { cmd: "npm", args: ["run", "check:env"] },
  deployed: { cmd: "npm", args: ["run", "verify:prod"] },
};

function parseArgs(argv) {
  // Opt-in gates: they need a database, a browser or the network. By default
  // they stay unmeasured (unknown), never silently "passed".
  const options = {
    json: false,
    strict: false,
    help: false,
    skip: new Set(["backup", "integration", "e2e", "deployed"]),
    only: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--no-build") options.skip.add("build");
    else if (arg === "--no-tests") options.skip.add("tests");
    else if (arg === "--no-e2e") options.skip.add("e2e");
    else if (arg === "--deployed") options.skip.delete("deployed");
    else if (arg === "--backup") options.skip.delete("backup");
    else if (arg === "--integration") options.skip.delete("integration");
    else if (arg === "--e2e") options.skip.delete("e2e");
    else if (arg === "--only") {
      options.only = new Set(
        String(argv[++index] ?? "")
          .split(",")
          .filter(Boolean),
      );
      for (const name of options.only) options.skip.delete(name);
    }
  }
  return options;
}

async function runGate(name, options) {
  if (options.skip.has(name)) return undefined;
  if (options.only && !options.only.has(name)) return undefined;
  const entry = COMMANDS[name];
  if (!entry) return undefined;
  try {
    await execFileAsync(entry.cmd, entry.args, {
      timeout: TIMEOUT_MS,
      maxBuffer: 8 * 1024 * 1024,
      shell: false,
      env: process.env,
    });
    return true;
  } catch {
    return false;
  }
}

const LABEL = {
  [STAGE_STATUS.PASS]: "PASS",
  [STAGE_STATUS.FAIL]: "ÉCHEC",
  [STAGE_STATUS.BLOCKED]: "BLOQUÉ",
  [STAGE_STATUS.ACTION]: "ACTION",
  [STAGE_STATUS.UNKNOWN]: "NON MESURÉ",
};

function printReport(result, options) {
  console.log(`\n=== AUDIT D'INGÉNIERIE COMPLET — ${result.generatedAt} ===`);
  console.log(
    `Fournisseur : ${result.provider} | Verdict : ${result.verdict.toUpperCase()}`,
  );
  console.log(
    `Étapes : ${result.byStatus.pass} pass, ${result.byStatus.fail} échec, ${result.byStatus.blocked} bloqué, ${result.byStatus.action} action, ${result.byStatus.unknown} non mesuré`,
  );
  console.log(
    `Monétisation : ${result.monetisation.chargeable}/${result.monetisation.currencies} devises encaissables (paiement ${result.monetisation.checkout}, manuel ${result.monetisation.manual}) | revenus prouvés ${result.provenRevenueCents} centimes`,
  );
  console.log(`Entité Google : ${result.google.ok}/${result.google.total} conforme(s)`);
  console.log("");
  for (const entry of result.stages) {
    console.log(
      `${String(entry.order).padStart(2)}. [${LABEL[entry.status]}] ${entry.title} (${entry.owner})`,
    );
    console.log(`    ${entry.evidence}`);
    if (entry.status !== STAGE_STATUS.PASS) console.log(`    → ${entry.nextAction}`);
  }
  console.log("");
  console.log(
    options.strict
      ? "Mode strict : un blocage propriétaire fait échouer la porte de lancement."
      : "Un défaut de code seul fait échouer ; un blocage propriétaire est signalé, pas confondu.",
  );
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log(
    "node scripts/audit-complete.mjs [--json] [--strict] [--no-build] [--no-tests] [--no-e2e] [--deployed] [--only a,b]",
  );
  process.exit(0);
}

const gateNames = [
  "seo",
  "tools",
  "repo",
  "apps",
  "backup",
  "tests",
  "lint",
  "build",
  "integration",
  "e2e",
  "secrets",
  "env",
  "deployed",
];
const gates = {};
for (const name of gateNames) {
  const value = await runGate(name, options);
  if (value !== undefined) gates[name] = value;
}

// vercel.json carries the non-secret launch config, but injecting it before the
// command gates would change what the tests and the build see (two chat tests
// assert a clean environment). It is applied only to the config computation.
applyVercelEnv();

const result = buildAuditPipeline({ gates, env: process.env });

if (options.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  printReport(result, options);
}

process.exit(auditExitCode(result, { strict: options.strict }));
