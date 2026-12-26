import test from "node:test";
import assert from "node:assert/strict";
import { calculateNexus, rankNexusLeads } from "../lib/nexus/engine.js";
import { diagnose } from "../lib/apps/nexus-repair.js";
import { prepareConversation } from "../lib/apps/dzirigpt.js";

test("Business AI never recommends a paid plan below the budget floor", () => {
  const { result } = calculateNexus({
    company: "Grand Groupe",
    employees: 300,
    budgetEur: 0,
    timeline: "immediate",
    need: "api sso integration support volume",
    existingTool: "aucun",
  });
  assert.equal(result.score, 70);
  assert.equal(result.recommendedPlan, "Gratuit");
  assert.ok(result.riskCodes.includes("BUDGET_BELOW_PAID"));
});

test("Business AI ranks a lead portfolio deterministically", () => {
  const outcome = rankNexusLeads([
    { company: "Beta", employees: 5, budgetEur: 100, timeline: "year", need: "support" },
    { company: "Alpha", employees: 300, budgetEur: 9000, timeline: "immediate", need: "api integration sso" },
    { company: "", employees: 0, budgetEur: -1, timeline: "never", need: "" },
  ]);
  assert.equal(outcome.ok, true);
  assert.deepEqual(
    outcome.ranked.map((lead) => lead.company),
    ["Alpha", "Beta"],
  );
  assert.equal(outcome.rejected.length, 1);
  assert.equal(outcome.rejected[0].index, 2);
  assert.equal(rankNexusLeads("nope").ok, false);
});

test("Repair AI escalates smoke and swollen battery as a safety risk", () => {
  const result = diagnose({
    device: "phone",
    symptom: "Odeur de brûlé, fumée et batterie gonflée",
    ageMonths: 12,
  });
  assert.equal(result.safety, true);
  assert.equal(result.severity, "high");
  assert.equal(result.escalate, true);
  assert.ok(result.secondaryCauses.includes("Batterie usée"));
});

test("Repair AI flags water damage and keeps secondary causes", () => {
  const water = diagnose({
    device: "phone",
    symptom: "Tombé dans l'eau, il ne s'allume plus",
    ageMonths: 12,
  });
  assert.equal(water.safety, true);
  assert.equal(water.escalate, true);

  const multi = diagnose({
    device: "laptop",
    symptom: "Écran noir et il chauffe avec un bruit fort",
    ageMonths: 12,
  });
  assert.equal(multi.severity, "high");
  assert.ok(multi.secondaryCauses.includes("Écran ou nappe d'affichage"));
});

test("DziriGPT direction follows the written script, not the language", () => {
  const latin = prepareConversation({
    message: "wach kayen chi probleme, kifach ndir?",
    history: [],
  });
  assert.equal(latin.language, "darija");
  assert.equal(latin.script, "latin");
  assert.equal(latin.direction, "ltr");
  assert.equal(latin.fallbackReply.generatedByModel, false);
  assert.equal(latin.fallbackReply.source, "template");

  const arabic = prepareConversation({
    message: "واش راك؟ كيفاش نقدر نعاونك؟",
    history: [],
  });
  assert.equal(arabic.script, "arabic");
  assert.equal(arabic.direction, "rtl");
});

test("DziriGPT reports retained and truncated history honestly", () => {
  const history = Array.from({ length: 10 }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `message ${index}`,
  }));
  const result = prepareConversation({ message: "bonjour", history });
  assert.equal(result.historyCount, 10);
  assert.equal(result.retainedHistory, 8);
  assert.equal(result.truncatedHistory, 2);
  assert.equal(result.messages.length, 9);
});
