import test from "node:test";
import assert from "node:assert/strict";
import { diagnose } from "../lib/repair/engine.js";
import { diagnose as diagnoseShared } from "../lib/apps/nexus-repair.js";

test("the public engine is the shared DAHKA ONE engine", () => {
  assert.equal(diagnose, diagnoseShared);
});

test("smoke, burning smell and swollen battery force safety escalation", () => {
  const result = diagnose({
    device: "phone",
    symptom: "Odeur de brûlé, fumée et batterie gonflée",
    ageMonths: 12,
  });
  assert.equal(result.safety, true);
  assert.equal(result.severity, "high");
  assert.equal(result.escalate, true);
  assert.match(result.steps[0], /Éteindre/);
  assert.ok(result.secondaryCauses.includes("Batterie usée"));
});

test("water damage is a safety risk even when the device will not start", () => {
  const result = diagnose({
    device: "phone",
    symptom: "Tombé dans l'eau, il ne s'allume plus",
    ageMonths: 12,
  });
  assert.equal(result.safety, true);
  assert.equal(result.severity, "high");
  assert.equal(result.escalate, true);
  assert.match(result.probableCause, /Dégât des eaux/);
});

test("ordinary faults triage without a safety flag", () => {
  const slow = diagnose({
    device: "laptop",
    symptom: "Il est lent et rame au démarrage",
    ageMonths: 12,
  });
  assert.equal(slow.safety, false);
  assert.equal(slow.severity, "low");
  assert.equal(slow.escalate, false);
  assert.equal(slow.estimatedMinutes, 20);
  assert.equal(slow.matched, true);
});

test("unknown symptoms stay honest: unmatched, hardware diagnosis", () => {
  const result = diagnose({
    device: "other",
    symptom: "Un comportement bizarre et intermittent",
    ageMonths: 12,
  });
  assert.equal(result.matched, false);
  assert.equal(result.safety, false);
  assert.match(result.probableCause, /Diagnostic matériel/);
});

test("age, prior repairs and urgency aggravate severity", () => {
  const result = diagnose({
    device: "laptop",
    symptom: "Il est lent",
    ageMonths: 80,
    priorRepair: "twice",
    urgency: "high",
  });
  assert.equal(result.severity, "high");
  assert.equal(result.escalate, true);
  assert.equal(result.warrantyRisk, true);
  assert.ok(result.reasons.length >= 2);
});

test("B2B intake sheet: code, queue priority, data risk, checklist, summary", () => {
  const storage = diagnose({
    device: "laptop",
    symptom: "Disque non reconnu, données perdues",
    ageMonths: 30,
  });
  assert.equal(storage.triageCode, "STORAGE_DATA");
  assert.equal(storage.queuePriority, "P1");
  assert.equal(storage.dataRisk, "high");
  assert.ok(storage.intakeChecklist.some((item) => /Priorité données/.test(item)));
  assert.ok(storage.intakeChecklist.some((item) => /atelier uniquement/.test(item)));
  assert.match(storage.technicianSummary, /Code de triage: STORAGE_DATA/);
  assert.match(storage.technicianSummary, /Priorité de file: P1/);

  const slow = diagnose({ device: "laptop", symptom: "Il est lent", ageMonths: 12 });
  assert.equal(slow.queuePriority, "P3");
  const screen = diagnose({ device: "phone", symptom: "Écran noir fissuré", ageMonths: 12 });
  assert.equal(screen.queuePriority, "P2");
  assert.equal(screen.dataRisk, "none");
});

test("safety wins in all five languages, result localized", () => {
  const cases = [
    ["fr", "fumée et batterie gonflée", /Risque sécurité/],
    ["en", "smoke and swollen battery", /Safety risk/],
    ["ar", "دخان وبطارية منتفخة", /خطر على السلامة/],
    ["es", "humo y batería hinchada", /Riesgo de seguridad/],
    ["pt", "fumo e bateria inchada", /Risco de segurança/],
  ];
  for (const [locale, symptom, cause] of cases) {
    const result = diagnose({ device: "phone", symptom, ageMonths: 12, locale });
    assert.equal(result.triageCode, "SAFETY_FIRE", locale);
    assert.equal(result.safety, true, locale);
    assert.equal(result.queuePriority, "P1", locale);
    assert.equal(result.locale, locale);
    assert.match(result.probableCause, cause, locale);
    assert.ok(result.steps.length >= 3, locale);
    assert.match(result.technicianSummary, /SAFETY_FIRE/, locale);
  }
  // dz reuses Arabic, unknown locale falls back to French, default unchanged.
  assert.equal(
    diagnose({ device: "phone", symptom: "smoke", locale: "dz" }).locale,
    "ar",
  );
  const fallback = diagnose({ device: "phone", symptom: "fumée", locale: "xx" });
  assert.equal(fallback.locale, "fr");
  assert.match(fallback.probableCause, /Risque sécurité/);
});

test("new B2B families: ports, network, system, keyboard", () => {
  const cases = [
    ["port usb et charge intermittente", "PORTS"],
    ["le wifi coupe, plus de connexion internet", "NETWORK"],
    ["écran bleu après mise à jour", "SYSTEM_UPDATE"],
    ["clavier : plusieurs touches mortes", "KEYBOARD_INPUT"],
  ];
  for (const [symptom, code] of cases) {
    const result = diagnose({ device: "laptop", symptom, ageMonths: 12 });
    assert.equal(result.triageCode, code, symptom);
    assert.equal(result.matched, true, symptom);
    assert.equal(result.safety, false, symptom);
  }
});
