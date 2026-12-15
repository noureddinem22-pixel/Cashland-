#!/usr/bin/env node
// Read-only branch triage: classifies remote branches against a base branch.
// It never merges, pushes or deletes. Output is Markdown for human review.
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

const branches = gitLines("branch", "-r")
  .map((line) => line.trim())
  .filter(
    (line) =>
      line && !line.includes("->") && line !== base && !line.endsWith(`/${baseName}`),
  );

const rows = branches.map((branch) => {
  const ahead = Number(git("rev-list", "--count", `${base}..${branch}`) || 0);
  const uniqueCommits = gitLines("cherry", base, branch).filter((l) =>
    l.startsWith("+"),
  ).length;
  const branchOnlyFiles = gitLines("diff", "--name-status", base, branch).filter((l) =>
    l.startsWith("A"),
  );
  const tipDate = git("log", "-1", "--format=%cs", branch);
  const verdict =
    branchOnlyFiles.length === 0 && uniqueCommits === 0 ? "SUPERSEDED" : "REVIEW";
  return {
    branch: branch.replace(/^origin\//, ""),
    ahead,
    uniqueCommits,
    branchOnly: branchOnlyFiles.length,
    branchOnlyFiles,
    tipDate,
    verdict,
  };
});

const superseded = rows.filter((r) => r.verdict === "SUPERSEDED");
const review = rows.filter((r) => r.verdict === "REVIEW");

const lines = [];
lines.push(`# Branch triage vs \`${base}\``);
lines.push("");
lines.push(`Generated: ${new Date().toISOString()}`);
lines.push(`Base: \`${base}\``);
lines.push("");
lines.push("Verdicts:");
lines.push(
  "- **SUPERSEDED**: no file exists only on the branch and no unique patch remains. Safe to close *after* review.",
);
lines.push(
  "- **REVIEW**: carries branch-only files or unique commits. Needs a human decision.",
);
lines.push("");
lines.push(`| Branch | Ahead | Unique commits | Branch-only files | Tip | Verdict |`);
lines.push("| --- | ---: | ---: | ---: | --- | --- |");
for (const r of [...superseded, ...review]) {
  lines.push(
    `| \`${r.branch}\` | ${r.ahead} | ${r.uniqueCommits} | ${r.branchOnly} | ${r.tipDate} | ${r.verdict} |`,
  );
}
lines.push("");
lines.push(
  `Summary: ${rows.length} branches — ${superseded.length} SUPERSEDED, ${review.length} REVIEW.`,
);
if (review.length > 0) {
  lines.push("");
  lines.push("## Branch-only files needing review");
  for (const r of review.filter((x) => x.branchOnlyFiles.length > 0)) {
    lines.push(
      `- \`${r.branch}\`: ${r.branchOnlyFiles.map((f) => f.replace(/^A\t/, "")).join(", ")}`,
    );
  }
}
lines.push("");
lines.push(
  "Nothing is closed automatically. Closing a branch is a destructive action that requires owner approval.",
);

process.stdout.write(`${lines.join("\n")}\n`);
