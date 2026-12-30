#!/usr/bin/env node
// Crawls a running server and verifies the international signals Google reads:
// <html lang>, rel=canonical, reciprocal hreflang in the head and in sitemap.xml.
//
//   npm run i18n:audit -- --base http://localhost:3100
//   npm run i18n:audit -- --base https://dahka-chatbot-repaired.vercel.app --json
import {
  getTranslatedCluster,
  normalizePath,
  resolvePathLocale,
} from "../lib/i18n/translated-routes.js";

const DEFAULT_BASE = "http://localhost:3100";
const CONCURRENCY = 8;

function parseArgs(argv) {
  const args = { base: DEFAULT_BASE, json: false, quiet: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--base") args.base = argv[++index] || DEFAULT_BASE;
    else if (arg === "--json") args.json = true;
    else if (arg === "--quiet") args.quiet = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg.startsWith("--base=")) args.base = arg.slice("--base=".length);
  }
  args.base = args.base.replace(/\/+$/, "");
  return args;
}

function attributes(tag) {
  const out = {};
  for (const match of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*"([^"]*)"/g)) {
    out[match[1].toLowerCase()] = match[2];
  }
  return out;
}

function parseHtmlSignals(html) {
  const langMatch = /<html[^>]*\slang="([^"]*)"/i.exec(html);
  const links = [];
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    const rel = (attrs.rel || "").toLowerCase();
    if (rel === "canonical" && attrs.href) links.push({ rel, href: attrs.href });
    if (rel === "alternate" && attrs.hreflang && attrs.href) {
      links.push({ rel, hreflang: attrs.hreflang.toLowerCase(), href: attrs.href });
    }
  }
  return {
    lang: langMatch ? langMatch[1].toLowerCase() : null,
    canonical: links.find((link) => link.rel === "canonical")?.href || null,
    alternates: links
      .filter((link) => link.rel === "alternate")
      .map(({ hreflang, href }) => ({ hreflang, href })),
  };
}

function parseSitemap(xml) {
  const entries = [];
  for (const match of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const block = match[1];
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(block)?.[1];
    if (!loc) continue;
    const alternates = [];
    for (const link of block.matchAll(/<xhtml:link\b[^>]*>/g)) {
      const attrs = attributes(link[0]);
      if (attrs.rel === "alternate" && attrs.hreflang) {
        alternates.push({ hreflang: attrs.hreflang.toLowerCase(), href: attrs.href });
      }
    }
    entries.push({ loc, alternates });
  }
  return entries;
}

function pathOf(url) {
  try {
    return normalizePath(new URL(url).pathname);
  } catch {
    return normalizePath(url);
  }
}

async function fetchText(url) {
  const response = await fetch(url, { redirect: "manual", headers: { accept: "*/*" } });
  const body =
    response.status >= 300 && response.status < 400 ? "" : await response.text();
  return { status: response.status, body, location: response.headers.get("location") };
}

function languageTag(locale) {
  return locale;
}

async function auditPage(base, path) {
  const expectedLocale = resolvePathLocale(path);
  const cluster = getTranslatedCluster(path);
  const problems = [];
  const { status, body } = await fetchText(`${base}${path}`);
  if (status !== 200) {
    problems.push({ check: "status", message: `HTTP ${status}` });
    return { path, expectedLocale, problems, signals: null };
  }
  const signals = parseHtmlSignals(body);
  if (signals.lang !== languageTag(expectedLocale)) {
    problems.push({
      check: "html-lang",
      message: `expected lang="${languageTag(expectedLocale)}", found ${signals.lang ? `"${signals.lang}"` : "none"}`,
    });
  }
  if (!signals.canonical) {
    problems.push({ check: "canonical", message: "no rel=canonical" });
  } else if (pathOf(signals.canonical) !== path) {
    problems.push({
      check: "canonical",
      message: `points to ${pathOf(signals.canonical)} instead of ${path}`,
    });
  }
  if (cluster) {
    const declared = new Map(
      signals.alternates.map((item) => [item.hreflang, pathOf(item.href)]),
    );
    for (const [lang, expected] of Object.entries(cluster)) {
      if (declared.get(lang) !== expected) {
        problems.push({
          check: "hreflang",
          message: `missing ${lang} -> ${expected} (found ${declared.get(lang) || "nothing"})`,
        });
      }
    }
    if (declared.get("x-default") !== cluster.fr) {
      problems.push({
        check: "hreflang",
        message: `x-default must be ${cluster.fr} (found ${declared.get("x-default") || "nothing"})`,
      });
    }
    for (const [lang, target] of declared) {
      if (lang === "x-default") continue;
      const targetCluster = getTranslatedCluster(target);
      if (!targetCluster) {
        problems.push({
          check: "hreflang",
          message: `${lang} points to unknown ${target}`,
        });
      } else if (targetCluster[lang] !== target) {
        problems.push({
          check: "hreflang",
          message: `${lang} points to ${target}, which is a ${resolvePathLocale(target)} page`,
        });
      }
    }
  }
  return { path, expectedLocale, problems, signals };
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(runners);
  return results;
}

function report(results, sitemapProblems, args) {
  const failed = results.filter((item) => item.problems.length > 0);
  const byCheck = new Map();
  for (const item of results) {
    for (const problem of item.problems) {
      byCheck.set(problem.check, (byCheck.get(problem.check) || 0) + 1);
    }
  }
  const payload = {
    base: args.base,
    pages: results.length,
    failingPages: failed.length,
    sitemapProblems,
    byCheck: Object.fromEntries(byCheck),
    failures: failed.map((item) => ({
      path: item.path,
      expectedLocale: item.expectedLocale,
      problems: item.problems,
    })),
  };
  if (args.json) {
    console.log(JSON.stringify(payload, null, 2));
    return payload;
  }
  console.log(`SEO/i18n audit — ${args.base}`);
  console.log(`Pages crawled: ${results.length} · failing: ${failed.length}`);
  if (sitemapProblems.length) {
    console.log(`\nSitemap problems (${sitemapProblems.length})`);
    for (const problem of sitemapProblems.slice(0, 20)) console.log(`  ✗ ${problem}`);
  }
  if (failed.length) {
    const grouped = new Map();
    for (const item of failed) {
      for (const problem of item.problems) {
        const key = `${problem.check}: ${problem.message}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item.path);
      }
    }
    console.log(`\nFailures by cause (${grouped.size})`);
    for (const [cause, paths] of [...grouped.entries()].sort()) {
      console.log(`  ✗ ${cause}`);
      console.log(`    ${paths.length} page(s), e.g. ${paths.slice(0, 4).join(", ")}`);
    }
  } else if (!sitemapProblems.length) {
    console.log("\n✓ html lang, canonical and reciprocal hreflang are consistent");
  }
  return payload;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: npm run i18n:audit -- [--base URL] [--json] [--quiet]");
    return;
  }
  const sitemapUrl = `${args.base}/sitemap.xml`;
  const sitemap = await fetchText(sitemapUrl);
  if (sitemap.status !== 200) {
    console.error(`Cannot read ${sitemapUrl} (HTTP ${sitemap.status})`);
    process.exitCode = 1;
    return;
  }
  const entries = parseSitemap(sitemap.body);
  const sitemapProblems = [];
  const seen = new Set();
  for (const entry of entries) {
    const path = pathOf(entry.loc);
    if (seen.has(path)) sitemapProblems.push(`${path} is listed twice`);
    seen.add(path);
    const cluster = getTranslatedCluster(path);
    if (!cluster) continue;
    const declared = new Map(
      entry.alternates.map((item) => [item.hreflang, pathOf(item.href)]),
    );
    for (const [lang, expected] of Object.entries(cluster)) {
      if (declared.get(lang) !== expected) {
        sitemapProblems.push(`${path}: sitemap hreflang missing ${lang} -> ${expected}`);
      }
    }
    if (declared.get("x-default") !== cluster.fr) {
      sitemapProblems.push(`${path}: sitemap x-default must be ${cluster.fr}`);
    }
  }

  const paths = [...seen];
  const results = await mapLimit(paths, CONCURRENCY, (path) =>
    auditPage(args.base, path),
  );
  const payload = report(results, sitemapProblems, args);
  if (!args.quiet && !args.json) {
    const locales = new Map();
    for (const item of results)
      locales.set(item.expectedLocale, (locales.get(item.expectedLocale) || 0) + 1);
    console.log(
      `Locales served: ${[...locales.entries()].map(([locale, count]) => `${locale} ${count}`).join(" · ")}`,
    );
  }
  if (payload.failingPages > 0 || sitemapProblems.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
