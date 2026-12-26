import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditTools } from "../scripts/tools-audit.mjs";
import { TOOL_DEFINITIONS } from "../lib/tools/registry.js";

const ALL_CHECKS = [
  "page",
  "client",
  "api",
  "engine",
  "copy",
  "tests",
  "docs",
  "sitemap",
  "robots",
  "e2e",
  "hub",
];

function createFile(root, relative, content = "") {
  const path = join(root, relative);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, content);
}

test("every registered tool is complete", () => {
  const report = auditTools();
  assert.equal(
    report.ok,
    true,
    JSON.stringify(report.results.filter((result) => !result.ok)),
  );
  assert.equal(report.total, TOOL_DEFINITIONS.length);
  assert.equal(report.passed, TOOL_DEFINITIONS.length);
});

test("the audit lists every missing artifact for an empty project", () => {
  const root = mkdtempSync(join(tmpdir(), "tools-audit-empty-"));
  try {
    const report = auditTools({
      root,
      tools: [
        { slug: "ghost", path: "/ghost", module: "ghost", api: "ghost", docs: "GHOST" },
      ],
    });
    assert.equal(report.ok, false);
    assert.deepEqual(report.results[0].missing, ALL_CHECKS);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the audit flags a single missing document", () => {
  const root = mkdtempSync(join(tmpdir(), "tools-audit-docs-"));
  try {
    createFile(root, "app/ghost/page.js");
    createFile(root, "app/ghost/ghost-client.js");
    createFile(root, "app/api/ghost/route.js");
    createFile(root, "lib/ghost/engine.js");
    createFile(root, "lib/ghost/copy.js");
    createFile(root, "tests/ghost-engine.test.js");
    createFile(root, "tests/ghost-page.test.js");
    createFile(root, "app/sitemap.js", '{ path: "/ghost" },');
    createFile(root, "app/robots.js", '["/ghost"],');
    createFile(root, "tests/e2e/tools.spec.js", 'await page.goto("/ghost");');
    createFile(root, "app/outils/page.js", "listTools(\"fr\")");

    const report = auditTools({
      root,
      tools: [
        { slug: "ghost", path: "/ghost", module: "ghost", api: "ghost", docs: "GHOST" },
      ],
    });
    assert.equal(report.ok, false);
    assert.deepEqual(report.results[0].missing, ["docs"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
