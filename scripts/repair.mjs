#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { limitText, redactSecrets } from "../lib/agent/guardrails.js";
import { DEFAULT_MAX_ATTEMPTS } from "../lib/agent/repair-loop.js";

const execFileAsync = promisify(execFile);

// Exact allowlist: no shell, no interpolation, no extra arguments.
const CHECKS = [
  { name: "tests", command: "npm", args: ["test"], blocking: true },
  { name: "lint", command: "npm", args: ["run", "lint"], blocking: true },
  { name: "secrets", command: "npm", args: ["run", "scan:secrets"], blocking: true },
  { name: "repo-audit", command: "npm", args: ["run", "audit:repo"], blocking: true },
  { name: "env", command: "npm", args: ["run", "check:env"], blocking: true },
  { name: "build", command: "npm", args: ["run", "build"], blocking: true },
];

const TIMEOUT_MS = 300_000;

function parseArgs(argv) {
  const options = { json: false, maxAttempts: DEFAULT_MAX_ATTEMPTS, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--max-attempts") options.maxAttempts = Number(argv[++index] ?? 0);
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  if (!Number.isInteger(options.maxAttempts) || options.maxAttempts < 1) {
    options.maxAttempts = DEFAULT_MAX_ATTEMPTS;
  }
  return options;
}

async function runCheck(check) {
  const started = Date.now();
  try {
    await execFileAsync(check.command, check.args, {
      timeout: TIMEOUT_MS,
      maxBuffer: 4 * 1024 * 1024,
      shell: false,
      env: process.env,
    });
    return { name: check.name, passed: true, durationMs: Date.now() - started };
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join("\n").trim();
    return {
      name: check.name,
      passed: false,
      durationMs: Date.now() - started,
      detail: limitText(redactSecrets(output), 4000),
    };
  }
}

function plan(failures, maxAttempts) {
  if (failures.length === 0) {
    return {
      status: "healthy",
      nextAction: "Nothing to repair. Deployment still requires a human decision.",
    };
  }
  return {
    status: "repair_needed",
    failingChecks: failures.map((failure) => failure.name),
    maxAttempts,
    nextAction:
      "Propose a patch under .agent-sandbox/proposals/ with `npm run agent -- --goal ...`, " +
      "then apply it on a branch and re-run `npm run repair`.",
    escalation:
      `Stop after ${maxAttempts} failed attempts. Do not retry silently, do not deploy, ` +
      "do not touch lib/billing/pricing.js, db/migrations/ or RLS policy files.",
  };
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log("Usage: npm run repair [-- --json] [--max-attempts 3]");
  console.log("Runs the allowlisted diagnostics and prints a bounded repair plan.");
  process.exit(0);
}

const results = [];
for (const check of CHECKS) {
  const result = await runCheck(check);
  results.push(result);
  if (!options.json) {
    const label = result.passed ? "PASS" : "FAIL";
    console.log(`[${label}] ${result.name} (${result.durationMs}ms)`);
  }
}

const failures = results.filter((result) => !result.passed);
const report = { checks: results, ...plan(failures, options.maxAttempts) };

if (options.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const failure of failures) {
    console.log(`\n--- ${failure.name} ---\n${failure.detail}`);
  }
  console.log(`\nStatus: ${report.status}`);
  console.log(`Next: ${report.nextAction}`);
  if (report.escalation) console.log(`Policy: ${report.escalation}`);
}

process.exit(failures.length > 0 ? 1 : 0);
