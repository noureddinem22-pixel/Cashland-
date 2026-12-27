import test from "node:test";
import assert from "node:assert/strict";
import {
  STRUCTURE_COPY,
  STRUCTURE_FOLDERS,
  STRUCTURE_ITEMS,
  getStructureCopy,
  nextStructureAction,
  structureReadiness,
  summarizeStructure,
} from "../lib/structure-one-universe.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("structure: 5 dossiers, 39 éléments tels que fournis", () => {
  assert.equal(STRUCTURE_FOLDERS.length, 5);
  assert.equal(STRUCTURE_ITEMS.length, 39);
  const s = summarizeStructure();
  assert.deepEqual(s.byFolder, {
    apps: 16, packages: 10, infrastructure: 4, documentation: 4, scripts: 5,
  });
  assert.deepEqual(s.byStatus, { confirmed: 4, toVerify: 6, prepared: 28, blocked: 1 });
  assert.equal(s.readinessPct, 50);
  assert.equal(s.provenRevenueCents, 0);
  assert.equal(s.provenSales, 0);
  assert.equal(s.finishedApps, 0);
});

test("structure: aucun élément à vérifier ou bloqué n'a de lien", () => {
  for (const item of STRUCTURE_ITEMS) {
    if (item.status === "toVerify" || item.status === "blocked") {
      assert.equal(item.path, null, item.id);
    }
  }
  const ids = STRUCTURE_ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("structure: préparation déterministe", () => {
  assert.equal(structureReadiness([]), null);
  assert.equal(structureReadiness([{ status: "confirmed" }]), 100);
  assert.equal(structureReadiness([{ status: "blocked" }]), 0);
});

test("structure: prochaine action sur signaux déclarés", () => {
  assert.equal(nextStructureAction().gate, "toVerifyProof");
  assert.equal(nextStructureAction({ toVerifyProof: true }).gate, "billingSettled");
  assert.equal(
    nextStructureAction({ toVerifyProof: true, billingSettled: true }).gate,
    "firstSale",
  );
  assert.equal(
    nextStructureAction({ toVerifyProof: true, billingSettled: true, firstSale: true }).gate,
    null,
  );
});

test("structure: copies 5 langues complètes et honnêtes", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getStructureCopy(locale);
    assert.ok(copy.title.includes("DAHKA_ONE_UNIVERSE"));
    assert.ok(copy.lead.includes("0,00 €") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.folderNames).length, 5);
  }
  assert.equal(getStructureCopy("dz"), STRUCTURE_COPY.ar);
  assert.equal(getStructureCopy("xx"), STRUCTURE_COPY.fr);
});

test("structure: funnel agrégé porté à 196 événements", () => {
  assert.equal(FUNNEL_EVENTS.size, 196);
  for (const event of [
    "structure_view", "structure_quote_click", "structure_test_click",
    "structure_tower_click", "structure_schema_click",
    "structure_folder_click", "structure_item_click",
  ]) assert.ok(isFunnelEvent(event), event);
});
