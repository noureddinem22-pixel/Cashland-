import {
  asEnum,
  asNumber,
  asString,
  clampNumber,
  normalizeText,
  round2,
} from "../apps/validation.js";

export const NEXUS_TIMELINES = Object.freeze(["immediate", "quarter", "year"]);

export const NEXUS_NEED_SIGNALS = Object.freeze([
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
]);

export const NEXUS_BREAKDOWN_MAX = Object.freeze({
  size: 25,
  budget: 30,
  timeline: 20,
  need: 20,
  greenfield: 5,
});

export const NEXUS_DEFAULTS = Object.freeze({
  company: "Atlas Logistique",
  employees: 40,
  budgetEur: 1200,
  timeline: "quarter",
  need: "Nous voulons automatiser les réponses au support en français et en darija.",
  existingTool: "aucun",
});

const NEXT_ACTION_LABELS = Object.freeze({
  CALL_24H: "Planifier un appel découverte sous 24 h",
  SEND_PRICING: "Envoyer la grille tarifaire et un cas d'usage",
  NURTURE: "Inscrire au nurturing e-mail",
});

const RISK_LABELS = Object.freeze({
  BUDGET_BELOW_PAID: "Budget inférieur au plan payant",
  LONG_CYCLE: "Cycle de décision long",
  INTEGRATION_UNCONFIRMED: "Besoin d'intégration non confirmé",
  BUDGET_HIGH_SMALL_TEAM: "Budget élevé pour un effectif réduit : vérifier le décideur",
});

function objectInput(raw) {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

function coerceNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  const cleaned = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

function pushError(errors, field, code) {
  errors.push({ field, code });
}

export function normalizeNexusInput(raw) {
  const source = objectInput(raw);
  const errors = [];
  const input = {};

  const companyRaw = source.company ?? NEXUS_DEFAULTS.company;
  if (typeof companyRaw !== "string") {
    pushError(errors, "company", "NEXUS_COMPANY_INVALID");
  } else {
    const company = companyRaw.trim();
    if (!company) pushError(errors, "company", "NEXUS_COMPANY_REQUIRED");
    else if (company.length > 120) pushError(errors, "company", "NEXUS_COMPANY_TOO_LONG");
    else input.company = company;
  }

  const numberField = (field, min, max, codePrefix, integer) => {
    const provided = source[field] ?? NEXUS_DEFAULTS[field];
    const value = coerceNumber(provided);
    if (!Number.isFinite(value)) {
      pushError(errors, field, `${codePrefix}_INVALID`);
      return;
    }
    if (integer && !Number.isInteger(value)) {
      pushError(errors, field, `${codePrefix}_INVALID`);
      return;
    }
    if (value < min || value > max) {
      pushError(errors, field, `${codePrefix}_RANGE`);
      return;
    }
    input[field] = value;
  };

  numberField("employees", 1, 100000, "NEXUS_EMPLOYEES", true);
  numberField("budgetEur", 0, 1000000, "NEXUS_BUDGET", false);

  const timeline = source.timeline ?? NEXUS_DEFAULTS.timeline;
  if (!NEXUS_TIMELINES.includes(timeline)) {
    pushError(errors, "timeline", "NEXUS_TIMELINE_INVALID");
  } else {
    input.timeline = timeline;
  }

  const needRaw = source.need ?? NEXUS_DEFAULTS.need;
  if (typeof needRaw !== "string") {
    pushError(errors, "need", "NEXUS_NEED_INVALID");
  } else {
    const need = needRaw.trim();
    if (!need) pushError(errors, "need", "NEXUS_NEED_REQUIRED");
    else if (need.length > 1000) pushError(errors, "need", "NEXUS_NEED_TOO_LONG");
    else input.need = need;
  }

  const toolRaw = source.existingTool ?? NEXUS_DEFAULTS.existingTool;
  if (typeof toolRaw !== "string") {
    pushError(errors, "existingTool", "NEXUS_TOOL_INVALID");
  } else {
    const existingTool = toolRaw.trim();
    if (existingTool.length > 120) pushError(errors, "existingTool", "NEXUS_TOOL_TOO_LONG");
    else input.existingTool = existingTool;
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, input };
}

export function scoreNexus(input) {
  const { company, employees, budgetEur, timeline, need, existingTool } = input;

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

  // Whole-token match (plus a plural) so "capital" does not match "api" and
  // "associer" does not match "sso".
  const needTokens = new Set(
    normalizeText(need)
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );
  const matchedSignals = NEXUS_NEED_SIGNALS.filter(
    (signal) => needTokens.has(signal) || needTokens.has(`${signal}s`),
  );
  breakdown.need = Math.min(20, matchedSignals.length * 5);

  const greenfield = ["aucun", "none", "rien", "nothing", ""].includes(
    normalizeText(existingTool),
  );
  breakdown.greenfield = greenfield ? 5 : 0;

  const score = round2(
    clampNumber(
      breakdown.size +
        breakdown.budget +
        breakdown.timeline +
        breakdown.need +
        breakdown.greenfield,
      0,
      100,
    ),
  );
  const tier = score >= 75 ? "A" : score >= 50 ? "B" : "C";
  // A paid plan is never recommended below the paid budget floor already
  // flagged by BUDGET_BELOW_PAID: qualify the budget owner first.
  const recommendedPlan =
    budgetEur < 500
      ? "Gratuit"
      : score >= 75 && employees >= 50
        ? "Enterprise"
        : score >= 50
          ? "Business"
          : "Pro";
  const nextActionCode =
    tier === "A" ? "CALL_24H" : tier === "B" ? "SEND_PRICING" : "NURTURE";

  const riskCodes = [];
  if (budgetEur < 500) riskCodes.push("BUDGET_BELOW_PAID");
  if (timeline === "year") riskCodes.push("LONG_CYCLE");
  if (employees >= 200 && !matchedSignals.includes("integration")) {
    riskCodes.push("INTEGRATION_UNCONFIRMED");
  }
  if (employees < 10 && budgetEur >= 1500) {
    riskCodes.push("BUDGET_HIGH_SMALL_TEAM");
  }

  const questionCodes = [];
  if (employees >= 200 && !matchedSignals.includes("integration")) {
    questionCodes.push("INTEGRATIONS");
  }
  if (budgetEur < 500) questionCodes.push("BUDGET_OWNER");
  if (timeline === "year") questionCodes.push("DECISION_PROCESS");
  if (employees >= 200 && !matchedSignals.includes("sso")) questionCodes.push("SECURITY");
  if (!greenfield) questionCodes.push("MIGRATION");
  if (matchedSignals.includes("volume")) questionCodes.push("VOLUME");

  return {
    company,
    score,
    tier,
    recommendedPlan,
    nextActionCode,
    matchedSignals,
    breakdown,
    riskCodes,
    questionCodes,
    input: { ...input },
  };
}

export function computeNexus(input) {
  const scored = scoreNexus(input);
  return {
    ...scored,
    breakdownMax: { ...NEXUS_BREAKDOWN_MAX },
    totalPossible: 100,
  };
}

export function calculateNexus(raw) {
  const normalized = normalizeNexusInput(raw);
  if (!normalized.ok) return { ok: false, errors: normalized.errors };
  return { ok: true, result: computeNexus(normalized.input) };
}

// Legacy DAHKA ONE contract: /apps and /api/apps keep French labels and codes.
export function qualifyLead(raw = {}) {
  const company = asString(raw.company, { name: "company", max: 120 });
  const employees = asNumber(raw.employees, {
    name: "employees",
    min: 1,
    max: 100000,
  });
  const budgetEur = asNumber(raw.budgetEur, {
    name: "budgetEur",
    min: 0,
    max: 1000000,
  });
  const timeline = asEnum(raw.timeline, [...NEXUS_TIMELINES], { name: "timeline" });
  const need = asString(raw.need, { name: "need", max: 1000 });
  const existingTool = asString(raw.existingTool, {
    name: "existingTool",
    max: 120,
    required: false,
    fallback: "",
  });

  const scored = scoreNexus({
    company,
    employees,
    budgetEur,
    timeline,
    need,
    existingTool,
  });

  return {
    company: scored.company,
    score: scored.score,
    tier: scored.tier,
    recommendedPlan: scored.recommendedPlan,
    nextAction: NEXT_ACTION_LABELS[scored.nextActionCode],
    matchedSignals: scored.matchedSignals,
    breakdown: scored.breakdown,
    risks: scored.riskCodes.map((code) => RISK_LABELS[code]),
  };
}

function safeText(value) {
  const text = String(value ?? "");
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function row(cells) {
  return cells
    .map((cell) => `"${safeText(cell).replace(/"/g, '""')}"`)
    .join(";");
}

export function buildNexusCsv(result) {
  const rows = [
    ["Champ", "Valeur"],
    ["Entreprise", result.company],
    ["Score", String(result.score)],
    ["Palier", result.tier],
    ["Plan recommande", result.recommendedPlan],
    ["Effectif", String(result.input.employees)],
    ["Budget (EUR)", String(result.input.budgetEur)],
    ["Echeance", result.input.timeline],
    ["Signaux detectes", result.matchedSignals.join(" ")],
    [],
    ["Critere", "Points", "Maximum"],
    ["Taille", String(result.breakdown.size), String(result.breakdownMax.size)],
    ["Budget", String(result.breakdown.budget), String(result.breakdownMax.budget)],
    ["Echeance", String(result.breakdown.timeline), String(result.breakdownMax.timeline)],
    ["Besoin", String(result.breakdown.need), String(result.breakdownMax.need)],
    ["Nouveau projet", String(result.breakdown.greenfield), String(result.breakdownMax.greenfield)],
    [],
    ["Risques", result.riskCodes.join(" ")],
    ["Questions", result.questionCodes.join(" ")],
  ];
  return "\uFEFF" + rows.map(row).join("\r\n") + "\r\n";
}

// Deterministic portfolio ranking: valid leads sorted by score descending,
// company name as a stable tie-break; invalid entries are reported, never
// silently dropped or scored.
export function rankNexusLeads(rawList) {
  if (!Array.isArray(rawList)) {
    return { ok: false, errors: [{ field: "leads", code: "NEXUS_LEADS_INVALID" }] };
  }
  if (rawList.length > 500) {
    return { ok: false, errors: [{ field: "leads", code: "NEXUS_LEADS_TOO_MANY" }] };
  }
  const ranked = [];
  const rejected = [];
  rawList.forEach((raw, index) => {
    const normalized = normalizeNexusInput(raw);
    if (!normalized.ok) {
      rejected.push({ index, errors: normalized.errors });
      return;
    }
    ranked.push({ index, ...computeNexus(normalized.input) });
  });
  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      a.company.localeCompare(b.company, "fr") ||
      a.index - b.index,
  );
  return { ok: true, ranked, rejected };
}
