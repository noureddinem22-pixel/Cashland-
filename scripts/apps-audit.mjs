#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { APPS } from "../lib/apps/registry.js";
import { getAppStatus, APP_STATUSES } from "../lib/apps/status.js";
import { getAppMessages } from "../lib/apps/messages.js";
import { APP_CHANNELS, getAppRevenueModel } from "../lib/apps/revenue-model.js";

const REQUIRED_COPY = ["name", "tagline", "capability"];

function readText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

// run.js maps slugs to handler functions, with quoted and unquoted keys.
export function parseHandlers(root = process.cwd()) {
  const source = readText(join(root, "lib/apps/run.js"));
  const start = source.indexOf("HANDLERS = Object.freeze({");
  if (start === -1) return {};
  const block = source.slice(start, source.indexOf("});", start));
  const handlers = {};
  for (const match of block.matchAll(
    /(?:"([a-z0-9-]+)"|'([a-z0-9-]+)'|([a-z][a-zA-Z0-9]*))\s*:\s*([A-Za-z0-9_]+)/g,
  )) {
    handlers[match[1] || match[2] || match[3]] = match[4];
  }
  return handlers;
}

function appTestSources(root) {
  const dir = join(root, "tests");
  if (!existsSync(dir)) return "";
  return readdirSync(dir)
    .filter((file) => /^apps-.*\.test\.js$/.test(file))
    .map((file) => readText(join(dir, file)))
    .join("\n");
}

// Every layer an application needs to work end to end, in the order a user
// meets them: catalogue entry, copy, page, engine, API, export, tests, doc.
export const APP_LAYER_CHECKS = [
  {
    id: "handler",
    label: "moteur",
    run: ({ handlers, app }) => Boolean(handlers[app.slug]),
  },
  {
    id: "copy",
    label: "copie FR+EN",
    run: ({ app }) => {
      for (const locale of ["fr", "en"]) {
        const copy = getAppMessages(locale)?.apps?.[app.key];
        if (!copy) return false;
        if (REQUIRED_COPY.some((field) => !String(copy[field] || "").trim())) {
          return false;
        }
      }
      return true;
    },
  },
  {
    id: "page",
    label: "page",
    run: ({ root }) => existsSync(join(root, "app/(apps)/apps/[slug]/page.js")),
  },
  {
    id: "api",
    label: "API",
    run: ({ root }) =>
      ["route.js", "export/route.js", "ai/route.js"].every((file) =>
        existsSync(join(root, "app/api/apps", file)),
      ),
  },
  {
    id: "export",
    label: "export",
    run: ({ root }) => existsSync(join(root, "lib/apps/export.js")),
  },
  {
    id: "test",
    label: "tests",
    run: ({ tests, handlers, app }) =>
      tests.includes(app.slug) ||
      Boolean(handlers[app.slug] && tests.includes(handlers[app.slug])),
  },
  {
    id: "doc",
    label: "doc",
    run: ({ root, app }) =>
      readText(join(root, "docs/APPLICATIONS.md")).includes(app.slug),
  },
  {
    id: "status",
    label: "statut",
    run: ({ app, env }) => APP_STATUSES.includes(getAppStatus(app.slug, env).status),
  },
  {
    // A tool nobody can bill is a demo. The revenue model must name at least
    // one real channel and a value unit, and both locales must be able to label
    // them, or `/apps` would render an undefined channel.
    id: "monetization",
    label: "revenus",
    run: ({ app }) => {
      const model = getAppRevenueModel(app.slug);
      if (!model) return false;
      if (!Array.isArray(model.channels) || model.channels.length === 0) return false;
      if (!model.channels.every((channel) => APP_CHANNELS.includes(channel)))
        return false;
      if (!String(model.valueUnit || "").trim()) return false;
      for (const locale of ["fr", "en"]) {
        const copy = getAppMessages(locale);
        if (!copy.valueUnits?.[model.valueUnit]) return false;
        for (const channel of model.channels) {
          if (!copy.channels?.[channel]) return false;
        }
      }
      return true;
    },
  },
];

export function auditApps({ root = process.cwd(), env = {} } = {}) {
  const handlers = parseHandlers(root);
  const tests = appTestSources(root);
  const rows = APPS.map((app) => {
    const layers = APP_LAYER_CHECKS.map((check) => ({
      id: check.id,
      label: check.label,
      ok: Boolean(check.run({ root, app, env, handlers, tests })),
    }));
    return {
      slug: app.slug,
      category: app.category,
      status: getAppStatus(app.slug, env).status,
      layers,
      complete: layers.every((layer) => layer.ok),
    };
  });

  const missing = rows
    .filter((row) => !row.complete)
    .map((row) => ({
      slug: row.slug,
      missing: row.layers.filter((layer) => !layer.ok).map((layer) => layer.id),
    }));

  return {
    ok: missing.length === 0,
    total: rows.length,
    complete: rows.filter((row) => row.complete).length,
    layers: APP_LAYER_CHECKS.map((check) => check.id),
    rows,
    missing,
  };
}

function formatReport(report) {
  const lines = [];
  const header = ["application", ...report.layers].map((value, index) =>
    index === 0 ? value.padEnd(24) : value.padStart(8),
  );
  lines.push(header.join(" "));
  for (const row of report.rows) {
    const cells = row.layers.map((layer) => (layer.ok ? "ok" : "MANQUE").padStart(8));
    lines.push([row.slug.padEnd(24), ...cells].join(" "));
  }
  lines.push("");
  lines.push(`${report.complete}/${report.total} applications complètes de A à Z.`);
  for (const item of report.missing) {
    lines.push(`  ${item.slug}: manque ${item.missing.join(", ")}`);
  }
  return lines.join("\n");
}

async function main() {
  const report = auditApps({ root: process.cwd(), env: process.env });
  console.log(formatReport(report));
  if (!report.ok) process.exitCode = 1;
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`apps:audit failed: ${error.message}`);
    process.exit(1);
  });
}
