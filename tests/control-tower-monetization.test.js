import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { controlTowerCopy } from "../lib/control-tower/snapshot.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";

// `node --test` cannot compile JSX, so the page is checked at the source level:
// it must render the flow engine, and the copy must cover every blocker code
// the engine can emit. A hardcoded revenue figure or a French-only section would
// make the tower lie, which is exactly what these assertions prevent.

const page = readFileSync(new URL("../app/nexus-control-tower/page.js", import.meta.url), "utf8");
const snapshot = readFileSync(
  new URL("../lib/control-tower/snapshot.js", import.meta.url),
  "utf8",
);
const flowSource = readFileSync(new URL("../lib/revenue/flow.js", import.meta.url), "utf8");

test("the tower renders the financial flow, not a copied table", () => {
  assert.match(page, /buildFinancialFlow\(\{ env: process\.env, measured \}\)/);
  assert.match(page, /flow\.summary\.sellableCurrencies/);
  assert.match(page, /flow\.applicationsReady/);
  assert.match(page, /flow\.blockers\.map/);
});

test("the proven revenue is computed, never typed as a number", () => {
  assert.match(page, /revenueText\(copy, revenue\)/);
  assert.equal(/revenus prouvés :\s*[1-9]/i.test(page), false);
  assert.equal(/proven revenue:\s*[1-9]/i.test(page), false);
});

test("every blocker code the engine can emit has localized copy", () => {
  const codes = [...flowSource.matchAll(/code:\s*"([A-Z_]+)"/g)].map((match) => match[1]);
  // The manual-licence codes come from the readiness layer and are listed in the
  // copy on purpose, even when this deployment cannot emit them.
  const expected = new Set([...codes, "MISSING_PRIVATE_KEY", "PAIR_MISMATCH"]);
  assert.ok(expected.size >= 5);
  for (const code of expected) {
    const occurrences = (snapshot.match(new RegExp(`\\b${code}:`, "g")) || []).length;
    assert.equal(occurrences, 3, `${code} doit exister en fr, en et ar`);
  }
});

test("a burned-in English sentence is never the only blocker text", () => {
  // The engine keeps stable English `nextAction` strings for the CLI; the page
  // must prefer the localized copy and only fall back to the engine text.
  assert.match(page, /copy\.monetization\.blocker\[blocker\.code\] \|\| blocker\.nextAction/);
});

test("the waves section reads the measured earnings, not a target", () => {
  assert.match(page, /flow\.revenueByMarket\.waves\.find\(/);
  assert.match(page, /copy\.monetization\.marketEarning/);
  assert.match(page, /copy\.monetization\.revenue\.unmeasuredShort/);
  for (const locale of ["fr", "en", "ar"]) {
    const copy = controlTowerCopy(locale);
    assert.ok(copy.monetization.marketEarning.length > 0, locale);
    assert.ok(copy.monetization.revenue.unmeasuredShort.length > 0, locale);
  }
});

test("the flow answers with a blocked path when nothing is configured", () => {
  const flow = buildFinancialFlow({ env: {} });
  assert.equal(flow.summary.provenRevenue.state, "unmeasured");
  assert.equal(flow.summary.provenRevenueCents, null);
  assert.equal(flow.summary.sellableCurrencies, 0);
  assert.equal(flow.applicationsReady, 0);
  assert.ok(flow.blockers.some((blocker) => blocker.code === "LEGAL_NOT_CONFIGURED"));
  for (const blocker of flow.blockers) {
    assert.ok(["agent", "owner", "market"].includes(blocker.owner), blocker.code);
  }
});
