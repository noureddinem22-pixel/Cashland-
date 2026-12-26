import { asEnum, asList, asNumber, asString, round2 } from "./validation.js";

function scoreOf(impact, effort, risk, confidence, strategicFit) {
  const raw =
    impact * 0.35 +
    confidence * 0.2 +
    strategicFit * 0.2 +
    (6 - effort) * 0.15 +
    (6 - risk) * 0.1;
  // Inputs span 1..5, so raw spans 1..5. Rescale to a true 0..100 instead
  // of the previous 20..100, where the worst possible idea scored 20.
  return round2(((raw - 1) / 4) * 100);
}

export function scoreIdea(input = {}) {
  const title = asString(input.title, { name: "title", max: 160 });
  const impact = asNumber(input.impact, { name: "impact", min: 1, max: 5 });
  const effort = asNumber(input.effort, { name: "effort", min: 1, max: 5 });
  const risk = asNumber(input.risk, { name: "risk", min: 1, max: 5 });
  const confidence = asNumber(input.confidence, {
    name: "confidence",
    min: 1,
    max: 5,
  });
  const strategicFit = asNumber(input.strategicFit, {
    name: "strategicFit",
    min: 1,
    max: 5,
  });

  const score = scoreOf(impact, effort, risk, confidence, strategicFit);
  const quickWin = impact >= 3.5 && effort <= 2.5;
  const bigBet = impact >= 3.5 && effort > 2.5;
  const fillIn = impact < 3.5 && effort <= 2.5;
  const quadrant = quickWin ? "quick-win" : bigBet ? "big-bet" : fillIn ? "fill-in" : "avoid";
  const recommendation = {
    "quick-win": "Lancer un pilote court et mesurer l'impact.",
    "big-bet": "Découper en étapes et valider le budget avant d'engager l'effort.",
    "fill-in": "Garder en réserve ; ne pas mobiliser l'équipe maintenant.",
    avoid: "Écarter ou reformuler l'idée avant tout investissement.",
  }[quadrant];
  const nextStep = {
    "quick-win": "Définir un pilote de deux semaines avec un indicateur unique.",
    "big-bet": "Écrire une note de cadrage avec jalons et risque principal.",
    "fill-in": "Revisiter au prochain cycle de priorisation.",
    avoid: "Chercher une variante à fort impact et faible effort.",
  }[quadrant];

  return {
    title,
    score,
    quadrant,
    recommendation,
    nextStep,
    inputs: { impact, effort, risk, confidence, strategicFit },
  };
}

/**
 * Rank a portfolio of ideas with the same barème as scoreIdea.
 * Deterministic: score descending, then title ascending, then input order.
 */
export function rankIdeas(input = {}) {
  const raw = asList(input.ideas, { name: "ideas", min: 1, max: 100 });
  const scored = raw.map((idea, index) => ({ index, ...scoreIdea(idea ?? {}) }));
  const ranked = scored
    .slice()
    .sort(
      (a, b) =>
        b.score - a.score || a.title.localeCompare(b.title) || a.index - b.index,
    )
    .map((idea, position) => {
      const { index: _index, ...rest } = idea;
      return { rank: position + 1, ...rest };
    });
  const quadrants = { "quick-win": 0, "big-bet": 0, "fill-in": 0, avoid: 0 };
  for (const idea of ranked) quadrants[idea.quadrant] += 1;
  return {
    ideaCount: ranked.length,
    ranked,
    quadrants,
    topPick: ranked[0]?.title ?? null,
  };
}

/**
 * Single entry point wired on /api/apps and /apps/innovatepro.
 * mode "single" (default, backward compatible) scores one idea;
 * mode "portfolio" ranks input.ideas with rankIdeas. Sending a
 * non-empty ideas array without a mode also selects the portfolio.
 */
export function evaluateIdeas(input = {}) {
  const hasIdeas = Array.isArray(input.ideas) && input.ideas.length > 0;
  const mode =
    input.mode === undefined || input.mode === null || input.mode === ""
      ? hasIdeas
        ? "portfolio"
        : "single"
      : asEnum(input.mode, ["single", "portfolio"], { name: "mode" });
  if (mode === "portfolio") return { mode, ...rankIdeas(input) };
  return { mode, ...scoreIdea(input) };
}
