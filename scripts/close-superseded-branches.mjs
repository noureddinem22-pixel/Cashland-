#!/usr/bin/env node
// Closes branches that branch-triage.mjs classifies as SUPERSEDED.
// Dry-run by default: it only prints the commands. Deleting requires BOTH --apply
// AND CONFIRM_DELETE_BRANCHES=yes, and never touches the base branch.
import { execFileSync } from "node:child_process";

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function gitLines(...args) {
  const out = git(...args);
  return out ? out.split("\n").filter(Boolean) : [];
}

const base = process.env.TRIAGE_BASE || "origin/main";
const baseName = base.replace(/^origin\//, "");
const apply = process.argv.includes("--apply");
const confirmed = process.env.CONFIRM_DELETE_BRANCHES === "yes";

const branches = gitLines("branch", "-r")
  .map((line) => line.trim())
  .filter(
    (line) =>
      line && !line.includes("->") && line !== base && !line.endsWith(`/${baseName}`),
  );

const superseded = branches.filter((branch) => {
  const uniqueCommits = gitLines("cherry", base, branch).filter((l) =>
    l.startsWith("+"),
  ).length;
  const branchOnlyFiles = gitLines("diff", "--name-status", base, branch).filter((l) =>
    l.startsWith("A"),
  );
  return uniqueCommits === 0 && branchOnlyFiles.length === 0;
});

if (superseded.length === 0) {
  console.log("No SUPERSEDED branches found. Nothing to do.");
  process.exit(0);
}

const names = superseded.map((b) => b.replace(/^origin\//, ""));
console.log(`SUPERSEDED branches (${names.length}):`);
for (const name of names) console.log(`  - ${name}`);

if (!apply) {
  console.log(
    "\nDry run. To delete, re-run with --apply and CONFIRM_DELETE_BRANCHES=yes:",
  );
  console.log(
    "  CONFIRM_DELETE_BRANCHES=yes node scripts/close-superseded-branches.mjs --apply",
  );
  process.exit(0);
}

if (!confirmed) {
  console.error("\nRefusing to delete: set CONFIRM_DELETE_BRANCHES=yes to confirm.");
  process.exit(1);
}

for (const name of names) {
  if (name === baseName) continue;
  console.log(`Deleting origin/${name} …`);
  git("push", "origin", "--delete", name);
}
console.log("\nDone. Re-run scripts/branch-triage.mjs to confirm.");
