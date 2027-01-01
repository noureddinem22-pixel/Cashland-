#!/usr/bin/env node
// Keeps the published sitemap lastmod honest: it must move when content ships,
// and it must be a real commit date rather than "now" (Google ignores the latter).
//   npm run seo:lastmod            → report only, never fails
//   npm run seo:lastmod -- --strict → exit 1 while the date lags the content
//   npm run seo:lastmod -- --apply  → write the last content commit date
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { compareLastModified } from "../lib/seo/lastmod.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_PATHS = ["app", "lib", "public", "docs"];
const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");
const apply = args.has("--apply");

function git(args, fallback = "") {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return fallback;
  }
}

const configPath = join(ROOT, "vercel.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
const configured = config?.env?.SITEMAP_LAST_MODIFIED || "";
const contentCommit = git(["log", "-1", "--format=%cI", "--", ...CONTENT_PATHS]);

const verdict = compareLastModified(configured, contentCommit);
const day = (value) => (value ? value.toISOString().slice(0, 10) : "—");

console.log(`lastmod publié : ${configured || "absent"}`);
console.log(`dernier commit de contenu : ${contentCommit || "inconnu"}`);

if (verdict.status === "fresh") {
  console.log("✓ lastmod à jour");
  process.exit(0);
}

if (verdict.status === "stale") {
  console.log(
    `⚠ lastmod en retard de ${verdict.daysBehind} jour(s) : le sitemap annonce une date plus ancienne que le contenu livré`,
  );
  if (apply) {
    const next = day(verdict.contentCommit);
    config.env.SITEMAP_LAST_MODIFIED = next;
    writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
    console.log(`→ vercel.json mis à jour : ${next}`);
    process.exit(0);
  }
} else if (verdict.status === "missing") {
  console.log("⚠ SITEMAP_LAST_MODIFIED absent : le sitemap ne publie aucun lastmod");
} else if (verdict.status === "invalid") {
  console.log("⚠ SITEMAP_LAST_MODIFIED n'est pas une date ISO 8601 valide");
} else {
  console.log("⚠ impossible de dater le dernier commit de contenu (dépôt superficiel ?)");
}

process.exit(strict && verdict.status !== "fresh" ? 1 : 0);
