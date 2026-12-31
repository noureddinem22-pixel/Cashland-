import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  auditIndexability,
  auditJsonLd,
  auditLastModified,
  auditOrganization,
  auditRobots,
  auditSitemap,
  listRoutePatterns,
  summarize,
} from "./audit.js";

const SKIPPED = /(^|[/\\])(api|node_modules)([/\\]|$)/;

export function listPageSources(appDir) {
  const sources = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (!SKIPPED.test(`${relative(appDir, full)}${"/"}`)) walk(full);
      } else if (name === "page.js") {
        sources.push({
          file: relative(appDir, full).replace(/\\/g, "/"),
          source: readFileSync(full, "utf8"),
        });
      }
    }
  };
  walk(appDir);
  return sources.sort((a, b) => a.file.localeCompare(b.file));
}

function check(id, problems, detail) {
  return { id, ok: problems.length === 0, detail, problems };
}

export function buildSeoReport({
  root = process.cwd(),
  entries = [],
  secondEntries = null,
  robotsConfig = null,
  jsonLdDocuments = [],
  siteUrl = null,
} = {}) {
  const appDir = join(root, "app");
  const pageSources = listPageSources(appDir);
  const patterns = listRoutePatterns(pageSources.map((page) => page.file));

  const ogFiles = ["js", "jsx", "tsx", "ts"].map((ext) =>
    join(appDir, `opengraph-image.${ext}`),
  );
  const layoutSource = (() => {
    try {
      return readFileSync(join(appDir, "layout.js"), "utf8");
    } catch {
      return "";
    }
  })();
  const socialProblems = [];
  if (!ogFiles.some((file) => existsSync(file))) {
    socialProblems.push({ code: "OG_IMAGE_MISSING", detail: "app/opengraph-image.* introuvable" });
  }
  if (!/card:\s*"summary_large_image"/.test(layoutSource)) {
    socialProblems.push({
      code: "OG_CARD_SMALL",
      detail: "le layout racine déclare une carte Twitter « summary »",
    });
  }

  const checks = [
    check(
      "sitemap",
      auditSitemap(entries, { patterns, siteUrl }),
      `${entries.length} URL, ${patterns.length} pages`,
    ),
    check(
      "lastmod",
      auditLastModified(entries, { secondEntries }),
      "lastModified stable entre deux appels",
    ),
    check("robots", auditRobots(robotsConfig, { siteUrl }), "règles robots.txt"),
    check("jsonld", auditJsonLd(jsonLdDocuments), `${jsonLdDocuments.length} documents JSON-LD`),
    check(
      "indexability",
      auditIndexability(entries, pageSources),
      "aucune page noindex dans le sitemap",
    ),
    check(
      "organisation",
      auditOrganization(jsonLdDocuments),
      "entité Organization complète (nom, URL, logo, sameAs)",
    ),
    check("social", socialProblems, "image de partage et carte large"),
  ];

  const problems = checks.flatMap((item) => item.problems);
  return {
    siteUrl,
    pages: patterns.length,
    entries: entries.length,
    checks,
    problems,
    byCode: summarize(problems),
    ok: problems.length === 0,
  };
}
