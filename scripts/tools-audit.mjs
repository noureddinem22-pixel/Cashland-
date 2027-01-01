#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { TOOL_DEFINITIONS } from "../lib/tools/registry.js";
import robotsRoute from "../app/robots.js";

function readText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

function hasClientFile(root, slug) {
  const dir = join(root, "app", slug);
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((file) => file.endsWith("-client.js"));
}

const CHECKS = [
  {
    id: "page",
    run: ({ root, tool }) => existsSync(join(root, "app", tool.slug, "page.js")),
  },
  { id: "client", run: ({ root, tool }) => hasClientFile(root, tool.slug) },
  {
    id: "api",
    run: ({ root, tool }) => existsSync(join(root, "app/api", tool.api, "route.js")),
  },
  {
    id: "engine",
    run: ({ root, tool }) => existsSync(join(root, "lib", tool.module, "engine.js")),
  },
  {
    id: "copy",
    run: ({ root, tool }) => existsSync(join(root, "lib", tool.module, "copy.js")),
  },
  {
    id: "tests",
    run: ({ root, tool }) =>
      existsSync(join(root, "tests", `${tool.module}-engine.test.js`)) &&
      existsSync(join(root, "tests", `${tool.module}-page.test.js`)),
  },
  {
    id: "docs",
    run: ({ root, tool }) => existsSync(join(root, "docs", `${tool.docs}.md`)),
  },
  {
    id: "sitemap",
    run: ({ sitemap, tool }) => sitemap.includes(`"${tool.path}"`),
  },
  {
    id: "robots",
    // robots derives its allow list from the tools registry, so a literal path
    // is no longer expected: run the real function instead of grepping the file.
    run: ({ robots, tool }) => {
      if (robots.includes(`"${tool.path}"`)) return true;
      try {
        return robotsRoute().rules[0].allow.includes(tool.path);
      } catch {
        return false;
      }
    },
  },
  {
    id: "e2e",
    run: ({ e2e, tool }) => e2e.includes(`"${tool.path}"`),
  },
  {
    id: "hub",
    run: ({ toolsPage }) => toolsPage.includes("listTools"),
  },
];

export function auditTools({ root = process.cwd(), tools = TOOL_DEFINITIONS } = {}) {
  const context = {
    root,
    sitemap: readText(join(root, "app/sitemap.js")),
    robots: readText(join(root, "app/robots.js")),
    e2e: readText(join(root, "tests/e2e/tools.spec.js")),
    toolsPage: readText(join(root, "app/outils/page.js")),
  };
  const results = tools.map((tool) => {
    const missing = CHECKS.filter((check) => !check.run({ ...context, tool })).map(
      (check) => check.id,
    );
    return {
      slug: tool.slug,
      path: tool.path,
      ok: missing.length === 0,
      missing,
    };
  });
  return {
    ok: results.every((result) => result.ok),
    passed: results.filter((result) => result.ok).length,
    total: results.length,
    results,
  };
}

function main() {
  const args = process.argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : process.cwd();
  const asJson = args.includes("--json");
  const report = auditTools({ root });

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const result of report.results) {
      const detail = result.ok ? "conforme" : `manque : ${result.missing.join(", ")}`;
      console.log(
        `${result.ok ? "PASS" : "FAIL"}  ${result.slug} (${result.path}) — ${detail}`,
      );
    }
    console.log(`${report.passed}/${report.total} outils conformes`);
  }

  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
