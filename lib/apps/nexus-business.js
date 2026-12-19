import {
  asEnum,
  asNumber,
  asString,
  clampNumber,
  normalizeText,
  round2,
} from "./validation.js";

const TIMELINES = ["immediate", "quarter", "year"];
const NEED_SIGNALS = [
  "api",
  "sso",
  "integration",
  "support",
  "volume",
  "equipe",
  "team",
  "automatisation",
  "automation",
  "facturation",
  "billing",
  "darija",
  "multilingue",
];

export function qualifyLead(input = {}) {
  const company = asString(input.company, { name: "company", max: 120 });
  const employees = asNumber(input.employees, {
    name: "employees",
    min: 1,
    max: 100000,
  });
  const budgetEur = asNumber(input.budgetEur, {
    name: "budgetEur",
    min: 0,
    max: 1000000,
  });
  const timeline = asEnum(input.timeline, TIMELINES, { name: "timeline" });
  const need = asString(input.need, { name: "need", max: 1000 });
  const existingTool = asString(input.existingTool, {
    name: "existingTool",
    max: 120,
    required: false,
    fallback: "",
  });

  const breakdown = {
    size: employees >= 200 ? 25 : employees >= 50 ? 20 : employees >= 10 ? 12 : 5,
    budget:
      budgetEur >= 5000
        ? 30
        : budgetEur >= 1500
          ? 22
          : budgetEur >= 500
            ? 12
            : budgetEur > 0
              ? 5
              : 0,
    timeline: timeline === "immediate" ? 20 : timeline === "quarter" ? 12 : 5,
    need: 0,
    greenfield: 0,
  };

  const normalizedNeed = normalizeText(need);
  // Whole-token match (plus a plural) so "capital" does not match "api" and
  // "associer" does not match "sso".
  const needTokens = new Set(normalizedNeed.split(/[^a-z0-9]+/).filter(Boolean));
  const matchedSignals = NEED_SIGNALS.filter(
    (signal) => needTokens.has(signal) || needTokens.has(`${signal}s`),
  );
  breakdown.need = Math.min(20, matchedSignals.length * 5);

  const normalizedTool = normalizeText(existingTool);
  const greenfield = ["aucun", "none", "rien", "nothing", ""].includes(normalizedTool);
  breakdown.greenfield = greenfield ? 5 : 0;

  const score = clampNumber(
    breakdown.size +
      breakdown.budget +
      breakdown.timeline +
      breakdown.need +
      breakdown.greenfield,
    0,
    100,
  );
  const tier = score >= 75 ? "A" : score >= 50 ? "B" : "C";
  const recommendedPlan =
    score >= 75 && employees >= 50 ? "Enterprise" : score >= 50 ? "Business" : "Pro";
  const nextAction =
    tier === "A"
      ? "Planifier un appel découverte sous 24 h"
      : tier === "B"
        ? "Envoyer la grille tarifaire et un cas d'usage"
        : "Inscrire au nurturing e-mail";

  const risks = [];
  if (budgetEur < 500) risks.push("Budget inférieur au plan payant");
  if (timeline === "year") risks.push("Cycle de décision long");
  if (employees >= 200 && !matchedSignals.includes("integration")) {
    risks.push("Besoin d'intégration non confirmé");
  }
  if (employees < 10 && budgetEur >= 1500) {
    risks.push("Budget élevé pour un effectif réduit : vérifier le décideur");
  }

  return {
    company,
    score: round2(score),
    tier,
    recommendedPlan,
    nextAction,
    matchedSignals,
    breakdown,
    risks,
  };
}
