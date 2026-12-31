#!/usr/bin/env node
// Offline audit of what Google needs to crawl, index and share the site:
// sitemap integrity, lastmod honesty, robots rules, JSON-LD shape, noindex
// conflicts and the social card. No server needed — `npm run i18n:audit`
// stays the live crawl for <html lang>, canonical and hreflang.
//
//   npm run seo:audit
//   npm run seo:audit -- --json
//   npm run seo:audit -- --root . --base https://dahka-chatbot-repaired.vercel.app
import { pathToFileURL } from "node:url";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import {
  buildHomeJsonLd,
  buildPricingJsonLd,
  buildServicesJsonLd,
} from "../lib/marketing/structured-data.js";
import { getPrice } from "../lib/billing/pricing.js";
import { buildSeoReport } from "../lib/seo/report.js";
import { getSiteUrl } from "../lib/site.js";
import { resolveOrganizationContactEmail } from "../lib/seo/organization.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseArgs(argv) {
  const args = { root: process.cwd(), base: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") args.json = true;
    else if (arg === "--root") args.root = argv[++index] || args.root;
    else if (arg === "--base") args.base = argv[++index] || null;
    else if (arg.startsWith("--root=")) args.root = arg.slice("--root=".length);
    else if (arg.startsWith("--base=")) args.base = arg.slice("--base=".length);
  }
  return args;
}

function jsonLdDocuments(siteUrl) {
  const monthly = { amount: getPrice("pro", "monthly", "eur"), chargeCurrency: "eur" };
  const yearly = { amount: getPrice("pro", "yearly", "eur"), chargeCurrency: "eur" };
  return [
    {
      label: "home",
      value: buildHomeJsonLd({
        siteUrl,
        contactEmail: resolveOrganizationContactEmail(),
      }),
    },
    {
      label: "pricing",
      value: buildPricingJsonLd({
        siteUrl,
        locale: "fr",
        messages: { pageTitle: "Tarifs", subtitle: "Choisissez votre offre" },
        monthly,
        yearly,
      }),
    },
    { label: "services", value: buildServicesJsonLd({ siteUrl, locale: "fr" }) },
  ];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const siteUrl = args.base ? args.base.replace(/\/+$/, "") : getSiteUrl();

  const entries = sitemap();
  await sleep(5);
  const secondEntries = sitemap();

  const report = buildSeoReport({
    root: args.root,
    entries,
    secondEntries,
    robotsConfig: robots(),
    jsonLdDocuments: jsonLdDocuments(siteUrl),
    siteUrl,
  });

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Audit SEO hors ligne — ${siteUrl}`);
    for (const item of report.checks) {
      console.log(`${item.ok ? "PASS" : "FAIL"}  ${item.id} — ${item.detail}`);
    }
    for (const problem of report.problems) {
      console.log(`  ${problem.code}: ${problem.detail}`);
    }
    console.log(
      `${report.checks.filter((item) => item.ok).length}/${report.checks.length} contrôles conformes, ${report.problems.length} problème(s)`,
    );
  }

  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
