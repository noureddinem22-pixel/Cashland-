import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GUARDIAN_TIERS, getGuardianTiers } from "../lib/commerce-guardian/tiers.js";
import { getGuardianCopy } from "../lib/commerce-guardian/copy.js";

// Paliers de surveillance 9/19/29 € définis le 26/12/2026 : seuils
// cohérents avec le pilote (5 000 références maximum), offre à valider
// par l'usage, aucun abonnement encore vendu, aucune promesse de ventes.

test("tiers: prices, reference caps and check frequency are coherent with the pilot", () => {
  assert.deepEqual(
    GUARDIAN_TIERS.map((tier) => tier.priceEur),
    [9, 19, 29],
  );
  assert.deepEqual(
    GUARDIAN_TIERS.map((tier) => tier.maxReferences),
    [500, 2000, 5000],
  );
  assert.deepEqual(
    GUARDIAN_TIERS.map((tier) => tier.checksPerMonth),
    [1, 2, 4],
  );
  // Aucun palier ne promet plus que le pilote accompagné (5 000 références).
  for (const tier of GUARDIAN_TIERS) {
    assert.ok(tier.maxReferences <= 5000, tier.id);
  }
  // Prix croissant = plafond et fréquence croissants.
  for (let i = 1; i < GUARDIAN_TIERS.length; i += 1) {
    assert.ok(GUARDIAN_TIERS[i].maxReferences > GUARDIAN_TIERS[i - 1].maxReferences);
    assert.ok(GUARDIAN_TIERS[i].checksPerMonth > GUARDIAN_TIERS[i - 1].checksPerMonth);
  }
});

test("tiers: FR/EN/AR copy states caps, frequency, deliverables and honest limits", () => {
  const expectations = {
    fr: ["500 références", "2 000 références", "5 000 références", "à valider par l'usage"],
    en: ["500 references", "2,000 references", "5,000 references", "validated through real use"],
    ar: ["500 مرجع", "2000 مرجع", "5000 مرجع", "التحقق منها بالاستخدام"],
  };
  for (const locale of ["fr", "en", "ar"]) {
    const { tiers, note } = getGuardianTiers(locale);
    assert.equal(tiers.length, 3, locale);
    const all = tiers.map((tier) => `${tier.name} ${tier.body}`).join(" ") + " " + note;
    for (const expected of expectations[locale]) {
      assert.ok(all.includes(expected), `${locale}: ${expected}`);
    }
    for (const tier of tiers) {
      assert.match(tier.name, new RegExp(String(tier.priceEur)), `${locale} ${tier.id} price`);
      assert.ok(tier.body.length > 60, `${locale} ${tier.id} body`);
    }
    // Aucune promesse de résultats, aucun abonnement présenté comme vendu.
    assert.doesNotMatch(all, /garanti[es]? (?:des|une) ventes|guaranteed sales/i, locale);
  }
  assert.deepEqual(
    getGuardianTiers("dz").tiers.map((tier) => tier.name),
    getGuardianTiers("ar").tiers.map((tier) => tier.name),
  );
});

test("product copy and pricing page use the same tier thresholds", () => {
  for (const locale of ["fr", "en", "ar"]) {
    const body = getGuardianCopy(locale).offerSubBody;
    assert.match(body, /500/, `${locale} essentiel cap`);
    assert.match(body, /2.?000/, `${locale} croissance cap`);
    assert.match(body, /5.?000/, `${locale} pro cap`);
    assert.match(body, /9/, `${locale} 9`);
    assert.match(body, /19/, `${locale} 19`);
    assert.match(body, /29/, `${locale} 29`);
  }
  const tarifs = readFileSync(
    new URL("../app/tarifs-commerce-guardian/page.js", import.meta.url),
    "utf8",
  );
  assert.match(tarifs, /getGuardianTiers\("fr"\)/);
  assert.match(tarifs, /getGuardianTiers\("en"\)/);
  assert.match(tarifs, /getGuardianTiers\("ar"\)/);
  assert.match(tarifs, /lang="ar" dir="rtl"/);
});
