import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CHECKLIST_PAGE,
  PARTNERS_PAGE,
  REFERRAL_BLOCK,
  checklistItems,
  checklistMarkdown,
} from "../lib/growth/techniques.js";

test("checklist exposes exactly the 14 catalogue controls, ungated", () => {
  const items = checklistItems("fr");
  assert.equal(items.length, 14);
  assert.deepEqual(
    items.map((item) => item.id),
    ["R01","R02","R03","R04","R05","R06","R07","R08","R09","R10","R11","R12","R13","R14"],
  );
  for (const item of items) {
    assert.ok(item.name.length > 3);
    assert.ok(item.action.length > 10);
  }
  assert.match(CHECKLIST_PAGE.noGate, /Aucune inscription/);
  const md = checklistMarkdown("fr");
  assert.equal((md.match(/- \[ \]/g) ?? []).length, 14);
  assert.match(md, /149 €/);
});

test("growth pages stay honest: proven prices, no invented results", () => {
  const text = JSON.stringify({ PARTNERS_PAGE, CHECKLIST_PAGE, REFERRAL_BLOCK });
  assert.match(text, /149 €/);
  assert.match(text, /sans engagement|sans promesse|aucune promesse/i);
  assert.doesNotMatch(text, /augment\w+ (vos|les|des) ventes de \d/);
  assert.doesNotMatch(text, /\d+\s?% de (ventes|conversion|clients)/);
  assert.doesNotMatch(text, /commission de \d/);
  assert.doesNotMatch(text, /en 2 minutes/);
});

test("partners, checklist and referral are wired into the site", () => {
  const sitemap = readFileSync(new URL("../app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemap, /\/partenaires/);
  assert.match(sitemap, /\/checklist-catalogue/);
  const guardian = readFileSync(
    new URL("../app/commerce-guardian/page.js", import.meta.url),
    "utf8",
  );
  assert.match(guardian, /REFERRAL_BLOCK/);
  assert.match(guardian, /\/checklist-catalogue/);
  assert.match(guardian, /\/partenaires/);
  const download = readFileSync(
    new URL("../app/checklist-catalogue/telecharger/route.js", import.meta.url),
    "utf8",
  );
  assert.match(download, /attachment/);
  assert.doesNotMatch(download, /cookies|headers\(\)|searchParams/);
});
