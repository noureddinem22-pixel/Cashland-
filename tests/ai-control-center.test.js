import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AI_COPY, aiCopy, normalizeAiLocale } from "../lib/ai/copy.js";
import { PROVIDER_STATUS } from "../lib/ai/providers/status.js";
import { AGENT_ROLES, PERMISSION_LEVEL } from "../lib/ai/agents/roster.js";
import { buildInventory } from "../lib/ai/handler.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function keysOf(value, prefix = "") {
  if (value === null || typeof value !== "object") return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix ? `${prefix}.${key}` : key),
  );
}

test("fr, en and ar expose exactly the same keys", () => {
  const fr = keysOf(AI_COPY.fr).sort();
  for (const locale of ["en", "ar"]) {
    assert.deepEqual(keysOf(AI_COPY[locale]).sort(), fr, `${locale} key parity`);
  }
});

test("dz reuses the Arabic copy and an unknown locale falls back to French", () => {
  assert.deepEqual(aiCopy("dz"), AI_COPY.ar);
  assert.deepEqual(aiCopy("de-DE"), AI_COPY.fr);
  assert.equal(normalizeAiLocale("dz"), "dz");
  assert.equal(normalizeAiLocale("es"), "fr");
});

test("every provider status has a label in every locale", () => {
  for (const locale of ["fr", "en", "ar"]) {
    for (const status of Object.values(PROVIDER_STATUS)) {
      assert.ok(AI_COPY[locale].status[status], `${locale} missing status ${status}`);
    }
  }
});

test("every permission level and provider kind has a label", () => {
  for (const locale of ["fr", "en", "ar"]) {
    for (const permission of Object.values(PERMISSION_LEVEL)) {
      assert.ok(AI_COPY[locale].permission[permission], `${locale}/${permission}`);
    }
    assert.ok(Object.keys(AI_COPY[locale].kind).length >= 8, locale);
  }
});

test("the page requires a heading and a nav label in every locale", () => {
  for (const locale of ["fr", "en", "ar"]) {
    assert.ok(AI_COPY[locale].title.length > 3);
    assert.ok(AI_COPY[locale].navLabel.length > 3);
    assert.ok(AI_COPY[locale].lead.length > 20);
    assert.equal(Object.keys(AI_COPY[locale].nav).length, 5);
  }
});

test("the page is private and absent from the sitemap", () => {
  const page = read("app/ai-control-center/page.js");
  assert.match(page, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
  const sitemap = read("app/sitemap.js");
  assert.ok(!sitemap.includes("ai-control-center"));
});

test("the page and its client never claim a provider is connected", () => {
  const page = read("app/ai-control-center/page.js");
  const client = read("app/ai-control-center/ai-console.js");
  for (const source of [page, client]) {
    // No hardcoded success claim anywhere in the UI.
    assert.ok(!/connected:\s*true/.test(source));
    assert.ok(!/status:\s*["']connected["']/.test(source));
  }
});

test("no provider key is ever referenced from a client component", () => {
  const client = read("app/ai-control-center/ai-console.js");
  // A client bundle must not even mention the server-side env names.
  assert.ok(!/API_KEY/.test(client));
  assert.ok(!/process\.env/.test(client));
});

test("the inventory reports 20 providers and no connection without a probe", () => {
  const inventory = buildInventory({ env: {} });
  assert.equal(inventory.counts.total, 20);
  assert.equal(inventory.connectedCount, 0);
  assert.equal(inventory.inferableCount, 0);
  assert.equal(inventory.historyPersisted, false);
  // Usage must be measured-or-null, never invented.
  assert.equal(inventory.usage.calls, 0);
  assert.equal(inventory.usage.errorRate, null);
});

test("every agent in the inventory is honest about having no usable provider", () => {
  const inventory = buildInventory({ env: {} });
  assert.equal(inventory.agents.length, AGENT_ROLES.length);
  for (const agent of inventory.agents) {
    assert.equal(agent.usable, false, agent.id);
    assert.deepEqual(agent.allowedProviders, []);
  }
});

test("the routes are thin wrappers with no-store caching", () => {
  for (const path of [
    "app/api/ai/providers/route.js",
    "app/api/ai/plan/route.js",
    "app/api/ai/probe/route.js",
  ]) {
    const source = read(path);
    assert.match(source, /isSameOrigin/);
    assert.match(source, /force-dynamic/);
    assert.ok(source.includes("jsonOk") || source.includes("jsonError"));
  }
});

test("the copy never advertises a capability the code does not have", () => {
  for (const locale of ["fr", "en", "ar"]) {
    const text = JSON.stringify(AI_COPY[locale]).toLowerCase();
    // Forbidden promises for a read-only planner.
    assert.ok(!text.includes("illimité"));
    assert.ok(!text.includes("unlimited"));
  }
});
