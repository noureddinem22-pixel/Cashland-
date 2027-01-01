import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { APPS } from "../lib/apps/registry.js";
import { APP_LAYER_CHECKS, auditApps, parseHandlers } from "../scripts/apps-audit.mjs";

test("every registered application is complete across all layers", () => {
  const report = auditApps();
  assert.equal(report.total, APPS.length);
  assert.deepEqual(report.missing, []);
  assert.equal(report.ok, true);
  assert.equal(report.complete, APPS.length);
});

test("the audit declares every layer it checks", () => {
  const report = auditApps();
  assert.deepEqual(report.layers, [
    "handler",
    "copy",
    "page",
    "api",
    "export",
    "test",
    "doc",
    "status",
    "monetization",
  ]);
  assert.equal(APP_LAYER_CHECKS.length, report.layers.length);
});

test("parseHandlers reads quoted and bare slugs from run.js", () => {
  const handlers = parseHandlers();
  for (const app of APPS) {
    assert.ok(handlers[app.slug], `${app.slug} has no handler`);
    assert.match(handlers[app.slug], /^[A-Za-z_$][A-Za-z0-9_$]*$/);
  }
});

test("an empty tree fails the audit instead of passing by default", () => {
  const root = mkdtempSync(join(tmpdir(), "apps-audit-"));
  try {
    mkdirSync(join(root, "lib/apps"), { recursive: true });
    writeFileSync(join(root, "lib/apps/run.js"), "const HANDLERS = Object.freeze({});");
    const report = auditApps({ root });
    assert.equal(report.ok, false);
    assert.equal(report.complete, 0);
    assert.equal(report.missing.length, APPS.length);
    assert.ok(report.missing[0].missing.includes("handler"));
    assert.ok(report.missing[0].missing.includes("page"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
