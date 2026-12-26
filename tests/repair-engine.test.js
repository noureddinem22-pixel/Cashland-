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
