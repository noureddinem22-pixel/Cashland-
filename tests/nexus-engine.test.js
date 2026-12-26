import test from "node:test";
import assert from "node:assert/strict";
import {
  NEXUS_BREAKDOWN_MAX,
  NEXUS_DEFAULTS,
  NEXUS_NEED_SIGNALS,
  NEXUS_TIMELINES,
  buildNexusCsv,
  calculateNexus,
  normalizeNexusInput,
  qualifyLead,
  scoreNexus,
} from "../lib/nexus/engine.js";
import { NEXUS_COPY } from "../lib/nexus/copy.js";

function shape(value) {
  if (Array.isArray(value)) return ["array", value.length];
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape(value[key])]),
    );
  }
  return typeof value;
}

test("the default profile scores 51 as tier B", () => {
  const { ok, result } = calculateNexus(NEXUS_DEFAULTS);
  assert.equal(ok, true);
  assert.equal(result.score, 51);
  assert.equal(result.tier, "B");
  assert.equal(result.recommendedPlan, "Business");
  assert.equal(result.nextActionCode, "SEND_PRICING");
  assert.deepEqual(result.matchedSignals, ["support", "darija"]);
  assert.deepEqual(result.breakdown, {
    size: 12,
    budget: 12,
    timeline: 12,
    need: 10,
    greenfield: 5,
  });
  assert.equal(result.totalPossible, 100);
  assert.deepEqual(result.breakdownMax, NEXUS_BREAKDOWN_MAX);
});

test("a large, immediate, funded project reaches 100 and tier A", () => {
  const { result } = calculateNexus({
    company: "Grand Compte",
    employees: 300,
    budgetEur: 6000,
    timeline: "immediate",
    need: "api sso integration support volume",
    existingTool: "aucun",
  });
  assert.equal(result.score, 100);
  assert.equal(result.tier, "A");
  assert.equal(result.recommendedPlan, "Enterprise");
  assert.equal(result.nextActionCode, "CALL_24H");
  assert.equal(result.matchedSignals.length, 5);
  assert.equal(result.breakdown.need, 20);
  assert.deepEqual(result.questionCodes, ["VOLUME"]);
  assert.deepEqual(result.riskCodes, []);
});

test("a low budget and a long cycle produce risks and nurture", () => {
  const { result } = calculateNexus({
    company: "Petit",
    employees: 5,
    budgetEur: 100,
    timeline: "year",
    need: "bonjour",
    existingTool: "outil",
  });
  assert.equal(result.tier, "C");
  // Budget below the paid floor: no paid plan is recommended.
  assert.equal(result.recommendedPlan, "Gratuit");
  assert.equal(result.nextActionCode, "NURTURE");
  assert.deepEqual(result.riskCodes, ["BUDGET_BELOW_PAID", "LONG_CYCLE"]);
  assert.deepEqual(result.questionCodes, ["BUDGET_OWNER", "DECISION_PROCESS", "MIGRATION"]);
});

test("missing integration and security confirmations raise questions", () => {
  const { result } = calculateNexus({
    company: "Groupe",
    employees: 400,
    budgetEur: 900,
    timeline: "year",
    need: "volume support",
    existingTool: "Zendesk",
  });
  assert.deepEqual(result.riskCodes, ["LONG_CYCLE", "INTEGRATION_UNCONFIRMED"]);
  assert.deepEqual(result.questionCodes, [
    "INTEGRATIONS",
    "DECISION_PROCESS",
    "SECURITY",
    "MIGRATION",
    "VOLUME",
  ]);
});

test("a high budget for a small team is flagged", () => {
  const { result } = calculateNexus({
    company: "TPE",
    employees: 5,
    budgetEur: 1500,
    timeline: "quarter",
    need: "support",
    existingTool: "aucun",
  });
  assert.deepEqual(result.riskCodes, ["BUDGET_HIGH_SMALL_TEAM"]);
});

test("need signals match whole words, not substrings", () => {
  const capital = scoreNexus(
    normalizeNexusInput({
      company: "X",
      employees: 10,
      budgetEur: 600,
      timeline: "quarter",
      need: "Nous avons du capital",
      existingTool: "aucun",
    }).input,
  );
  assert.deepEqual(capital.matchedSignals, []);

  const associer = scoreNexus(
    normalizeNexusInput({
      company: "X",
      employees: 10,
      budgetEur: 600,
      timeline: "quarter",
      need: "Nous allons associer nos outils",
      existingTool: "aucun",
    }).input,
  );
  assert.deepEqual(associer.matchedSignals, []);

  const plural = scoreNexus(
    normalizeNexusInput({
      company: "X",
      employees: 10,
      budgetEur: 600,
      timeline: "quarter",
      need: "Deux intégrations et automatisations",
      existingTool: "aucun",
    }).input,
  );
  assert.deepEqual(plural.matchedSignals, ["integration", "automatisation"]);
  assert.equal(plural.breakdown.need, 10);
});

test("normalization accepts spaces and commas, defaults missing fields", () => {
  const spaced = normalizeNexusInput({
    company: "  Atlas  ",
    employees: "1 200",
    budgetEur: "5 000,50",
    timeline: "immediate",
    need: " support ",
    existingTool: "",
  });
  assert.equal(spaced.ok, true);
  assert.equal(spaced.input.company, "Atlas");
  assert.equal(spaced.input.employees, 1200);
  assert.equal(spaced.input.budgetEur, 5000.5);
  assert.equal(spaced.input.existingTool, "");

  const defaults = normalizeNexusInput({});
  assert.equal(defaults.ok, true);
  assert.deepEqual(defaults.input, { ...NEXUS_DEFAULTS });
});

test("normalization rejects invalid fields with stable codes", () => {
  const cases = [
    [{ company: "   " }, "company", "NEXUS_COMPANY_REQUIRED"],
    [{ company: "x".repeat(121) }, "company", "NEXUS_COMPANY_TOO_LONG"],
    [{ employees: "abc" }, "employees", "NEXUS_EMPLOYEES_INVALID"],
    [{ employees: 40.5 }, "employees", "NEXUS_EMPLOYEES_INVALID"],
    [{ employees: 0 }, "employees", "NEXUS_EMPLOYEES_RANGE"],
    [{ budgetEur: -1 }, "budgetEur", "NEXUS_BUDGET_RANGE"],
    [{ budgetEur: 2000000 }, "budgetEur", "NEXUS_BUDGET_RANGE"],
    [{ timeline: "semester" }, "timeline", "NEXUS_TIMELINE_INVALID"],
    [{ need: "  " }, "need", "NEXUS_NEED_REQUIRED"],
    [{ need: "x".repeat(1001) }, "need", "NEXUS_NEED_TOO_LONG"],
    [{ existingTool: "x".repeat(121) }, "existingTool", "NEXUS_TOOL_TOO_LONG"],
  ];
  for (const [input, field, code] of cases) {
    const outcome = normalizeNexusInput(input);
    assert.equal(outcome.ok, false, code);
    assert.deepEqual(
      outcome.errors.find((error) => error.field === field && error.code === code),
      { field, code },
    );
  }

  const multiple = calculateNexus({ company: "", employees: 0, timeline: "x" });
  assert.equal(multiple.ok, false);
  assert.deepEqual(
    multiple.errors.map((error) => error.field),
    ["company", "employees", "timeline"],
  );
});

test("scoring is deterministic", () => {
  const first = calculateNexus(NEXUS_DEFAULTS);
  const second = calculateNexus({ ...NEXUS_DEFAULTS });
  assert.deepEqual(first, second);
});

test("the legacy DAHKA ONE contract keeps its shape and labels", () => {
  const legacy = qualifyLead(NEXUS_DEFAULTS);
  assert.deepEqual(Object.keys(legacy).sort(), [
    "breakdown",
    "company",
    "matchedSignals",
    "nextAction",
    "recommendedPlan",
    "risks",
    "score",
    "tier",
  ]);
  assert.equal(legacy.score, 51);
  assert.equal(legacy.nextAction, "Envoyer la grille tarifaire et un cas d'usage");
  assert.deepEqual(legacy.risks, []);

  const risky = qualifyLead({
    company: "Petit",
    employees: 5,
    budgetEur: 100,
    timeline: "year",
    need: "bonjour",
    existingTool: "outil",
  });
  assert.deepEqual(risky.risks, [
    "Budget inférieur au plan payant",
    "Cycle de décision long",
  ]);
});

test("CSV is BOM-prefixed, quoted, CRLF and formula-safe", () => {
  const { result } = calculateNexus({
    company: '=HYPERLINK("https://evil.example")',
    employees: 300,
    budgetEur: 6000,
    timeline: "immediate",
    need: "api sso integration support",
    existingTool: "aucun",
  });
  const csv = buildNexusCsv(result);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes("\r\n"));
  assert.ok(csv.includes(`"'=HYPERLINK(""https://evil.example"")"`));
  assert.ok(csv.includes('"Score";"100"'));
  assert.ok(csv.includes('"Palier";"A"'));
  assert.ok(csv.includes('"Plan recommande";"Enterprise"'));
  const lines = csv.split("\r\n").filter(Boolean);
  for (const line of lines) {
    const separators = (line.match(/;/g) || []).length;
    assert.ok([0, 1, 2].includes(separators), `${line} (${separators})`);
  }
});

test("copy is complete in FR, EN, AR and DZ", () => {
  const reference = JSON.stringify(shape(NEXUS_COPY.fr));
  for (const locale of ["en", "ar", "dz"]) {
    assert.equal(JSON.stringify(shape(NEXUS_COPY[locale])), reference, locale);
  }
  assert.equal(NEXUS_COPY.dz, NEXUS_COPY.ar);
  assert.equal(NEXUS_COPY.fr.faq.length, 5);

  const errorCodes = [
    "NEXUS_COMPANY_REQUIRED",
    "NEXUS_COMPANY_INVALID",
    "NEXUS_COMPANY_TOO_LONG",
    "NEXUS_EMPLOYEES_INVALID",
    "NEXUS_EMPLOYEES_RANGE",
    "NEXUS_BUDGET_INVALID",
    "NEXUS_BUDGET_RANGE",
    "NEXUS_TIMELINE_INVALID",
    "NEXUS_NEED_REQUIRED",
    "NEXUS_NEED_INVALID",
    "NEXUS_NEED_TOO_LONG",
    "NEXUS_TOOL_INVALID",
    "NEXUS_TOOL_TOO_LONG",
  ];
  const actionCodes = ["CALL_24H", "SEND_PRICING", "NURTURE"];
  const riskCodes = [
    "BUDGET_BELOW_PAID",
    "LONG_CYCLE",
    "INTEGRATION_UNCONFIRMED",
    "BUDGET_HIGH_SMALL_TEAM",
  ];
  const questionCodes = [
    "INTEGRATIONS",
    "BUDGET_OWNER",
    "DECISION_PROCESS",
    "SECURITY",
    "MIGRATION",
    "VOLUME",
  ];
  for (const copy of Object.values(NEXUS_COPY)) {
    for (const code of errorCodes) assert.ok(copy.errors[code], code);
    for (const code of actionCodes) assert.ok(copy.nextActions[code], code);
    for (const code of riskCodes) assert.ok(copy.riskCodes[code], code);
    for (const code of questionCodes) assert.ok(copy.questions[code], code);
    for (const signal of NEXUS_NEED_SIGNALS) assert.ok(copy.signals[signal], signal);
    for (const timeline of NEXUS_TIMELINES) {
      assert.ok(copy.form.timelineOptions[timeline], timeline);
    }
    for (const tier of ["A", "B", "C"]) assert.ok(copy.tiers[tier], tier);
    for (const plan of ["Pro", "Business", "Enterprise"]) {
      assert.ok(copy.plans[plan], plan);
    }
    assert.ok(copy.disclaimer.length > 80);
  }
});
