import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { UNIVERSE_APP_IDS, buildUniverseExample } from "../lib/universe-apps.js";
import { getBadgeCopy } from "../lib/commerce-guardian/badge.js";
import { getProofFlowCopy, buildProofFlowExample } from "../lib/cash-apps.js";

function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("qualité: aucun code interne brut dans les exemples publics FR/EN/AR", () => {
  for (const locale of ["fr", "en", "ar"]) {
    for (const id of UNIVERSE_APP_IDS) {
      const text = buildUniverseExample(id, locale).flat().join(" ");
      assert.doesNotMatch(text, /\b(true|false|dryRun|executed|order_tracking|OPEN_INVOICES|NEGATIVE_MARGIN|quick-win|delivery_note)\b/, `${locale}/${id}`);
    }
  }
  const fr = buildUniverseExample("dahka-fin-log", "fr").flat().join(" ");
  assert.match(fr, /21,41 mois/);
  assert.doesNotMatch(fr, /21\.41/);
});

test("qualité: badge sans promesse de vérification ni numérotation doublée", () => {
  for (const locale of ["fr", "en", "ar"]) {
    const copy = getBadgeCopy(locale);
    assert.doesNotMatch(copy.lead, /lien de vérification|verification link|رابط تحقق/);
    for (const step of [copy.howStep1, copy.howStep2, copy.howStep3]) {
      assert.doesNotMatch(step, /^\d\.\s/);
    }
  }
});

test("qualité: ProofFlow affiche des libellés humains localisés", () => {
  const { incomplete } = buildProofFlowExample();
  assert.deepEqual(incomplete.missing, ["delivery_note"]);
  assert.equal(getProofFlowCopy("fr").proofLabels.delivery_note, "bon de livraison");
  assert.equal(getProofFlowCopy("en").proofLabels.delivery_note, "delivery note");
  assert.ok(getProofFlowCopy("ar").proofLabels.delivery_note.length > 0);
  assert.match(read("app/proofflow/page.js"), /proofLabels\[proof\]/);
});

test("qualité: focus clavier visible global et offre services alignée", () => {
  const css = read("app/globals.css");
  assert.match(css, /a:focus-visible/);
  assert.match(css, /button:focus-visible/);
  const messages = read("lib/i18n/messages.js");
  assert.doesNotMatch(messages, /50 SKU|50 منتج|ESSAI 5 SKU|5-SKU TRIAL/);
  assert.match(messages, /5 000 références/);
});
