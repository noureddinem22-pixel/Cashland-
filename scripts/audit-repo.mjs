#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const checks = [];

function add(name, ok, detail) {
  checks.push({ name, ok: Boolean(ok), detail });
}

async function exists(relative) {
  try {
    await fs.access(`${ROOT}/${relative}`);
    return true;
  } catch {
    return false;
  }
}

async function read(relative) {
  return fs.readFile(`${ROOT}/${relative}`, "utf8").catch(() => "");
}

const packageJson = JSON.parse((await read("package.json")) || "{}");
add(
  "package.json",
  Boolean(packageJson.name),
  `${packageJson.name}@${packageJson.version}`,
);
add("ESM", packageJson.type === "module", `type=${packageJson.type ?? "missing"}`);
add(
  "Node engines",
  Boolean(packageJson.engines?.node),
  packageJson.engines?.node ?? "missing",
);
add("Lockfile", await exists("package-lock.json"), "package-lock.json");

let tracked = null;
try {
  const result = await execFileAsync("git", ["ls-files"], { cwd: ROOT });
  tracked = result.stdout.split("\n").filter(Boolean);
} catch {
  add("Tracked files", true, "git unavailable; skipped");
}

if (tracked) {
  const forbidden = [
    "node_modules/",
    ".next/",
    "coverage/",
    ".agent-sandbox/",
    "playwright-report/",
    "test-results/",
  ];
  const bad = forbidden.filter((prefix) =>
    tracked.some((file) => file.startsWith(prefix)),
  );
  if (tracked.includes(".env")) bad.push(".env");
  add(
    "No generated or secret files tracked",
    bad.length === 0,
    bad.join(", ") || "clean",
  );
}

const testFiles = await fs.readdir(`${ROOT}/tests`).catch(() => []);
const unitTests = testFiles.filter((name) => name.endsWith(".test.js"));
add("Unit tests", unitTests.length >= 5, `${unitTests.length} test files`);

const ci = await read(".github/workflows/chat-api-tests.yml");
add("CI installs from lockfile", ci.includes("npm ci"), "npm ci");
add(
  "CI runs tests",
  ci.includes("npm test") || ci.includes("npm run test:coverage"),
  "test step",
);
add("CI builds", ci.includes("npm run build"), "build step");
add("CI audits dependencies", ci.includes("npm audit"), "audit step");

const nextConfig = await read("next.config.mjs");
add("CSP configured", nextConfig.includes("Content-Security-Policy"), "next.config.mjs");
add(
  "HSTS not duplicated",
  !nextConfig.includes("Strict-Transport-Security"),
  "Vercel owns HSTS; next.config.mjs must not duplicate it",
);

add("README", await exists("README.md"), "README.md");
add(".env.example", await exists(".env.example"), ".env.example");
add("Agent documentation", await exists("docs/AGENT.md"), "docs/AGENT.md");
add(
  "Developer toolkit documentation",
  await exists("docs/DEVELOPER-TOOLKIT.md"),
  "docs/DEVELOPER-TOOLKIT.md",
);

for (const check of checks) {
  console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.name} — ${check.detail}`);
}

const failed = checks.filter((check) => !check.ok);
if (failed.length > 0) {
  console.error(`Repo audit: ${failed.length} check(s) failed.`);
  process.exit(1);
}

console.log(`Repo audit: ${checks.length} checks passed.`);
