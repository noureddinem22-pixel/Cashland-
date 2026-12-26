import test from "node:test";
import assert from "node:assert/strict";
import { summarizeCatalog } from "../lib/apps/clic-dino.js";
import { qualifyLead } from "../lib/apps/nexus-business.js";
import { diagnose } from "../lib/apps/nexus-repair.js";
import { buildAssistantBrief, detectLanguage } from "../lib/apps/boalem.js";
import { prepareConversation } from "../lib/apps/dzirigpt.js";
import { planAutomation, simulateAutomation } from "../lib/apps/aura.js";
import { controlTower } from "../lib/apps/dahka-os.js";
import { search } from "../lib/apps/dreaming.js";
import { computeLedger } from "../lib/apps/fin-log.js";
import { scoreIdea } from "../lib/apps/innovatepro.js";
import { reviewProof } from "../lib/apps/proofflow.js";
import { planProject } from "../lib/apps/projectflow.js";

const hasCode = (code) => (error) => error?.code === code;

test("CLIC DINO summarizes a catalogue and flags products", () => {
  const result = summarizeCatalog({
    products: [
      {
        title: "Sac",
        price: 39.9,
        currency: "eur",
        brand: "Clic Dino",
        category: "bagagerie",
        image: "https://example.com/sac.jpg",
        stock: 12,
      },
      {
        title: "Ceinture",
        price: 24.9,
        currency: "EUR",
        brand: "Clic Dino",
        category: "accessoire",
        image: "",
        stock: 0,
      },
    ],
  });
  assert.equal(result.count, 2);
  assert.equal(result.readyCount, 1);
  assert.equal(result.currency, "EUR");
  assert.deepEqual(result.priceRange, { min: 24.9, max: 39.9 });
  assert.equal(result.averagePrice, 32.4);
  assert.deepEqual(result.notReady[0].reasons, [
    "image https manquante",
    "stock indisponible",
  ]);
  assert.ok(result.warnings.includes("SOME_PRODUCTS_NOT_READY"));
});

test("CLIC DINO refuses mixed currencies and empty catalogues", () => {
  const mixed = summarizeCatalog({
    products: [
      { title: "A", price: 10, currency: "EUR", image: "https://x.test/a.jpg", stock: 1 },
      { title: "B", price: 20, currency: "USD", image: "https://x.test/b.jpg", stock: 1 },
    ],
  });
  assert.equal(mixed.currency, null);
  assert.equal(mixed.priceRange, null);
  assert.ok(mixed.warnings.includes("MIXED_CURRENCY"));
  const empty = summarizeCatalog({ products: [] });
  assert.equal(empty.count, 0);
  assert.equal(empty.readyToPublish, false);
  assert.ok(empty.warnings.includes("EMPTY_CATALOG"));
  assert.throws(
    () => summarizeCatalog({ products: [{ price: 10 }] }),
    hasCode("INVALID_INPUT"),
  );
});

test("NEXUS Business AI scores and routes a lead", () => {
  const sample = qualifyLead({
    company: "Atlas Logistique",
    employees: 40,
    budgetEur: 1200,
    timeline: "quarter",
    need: "Nous voulons automatiser les réponses au support en français et en darija.",
    existingTool: "aucun",
  });
  assert.equal(sample.score, 51);
  assert.equal(sample.tier, "B");
  assert.equal(sample.recommendedPlan, "Business");
  assert.deepEqual(sample.matchedSignals, ["support", "darija"]);

  const hot = qualifyLead({
    company: "Grand Compte",
    employees: 300,
    budgetEur: 6000,
    timeline: "immediate",
    need: "api integration sso support",
    existingTool: "ChatGPT",
  });
  assert.equal(hot.score, 95);
  assert.equal(hot.tier, "A");
  assert.equal(hot.recommendedPlan, "Enterprise");

  const cold = qualifyLead({
    company: "Petit",
    employees: 5,
    budgetEur: 100,
    timeline: "year",
    need: "bonjour",
    existingTool: "outil",
  });
  assert.equal(cold.tier, "C");
  assert.equal(cold.recommendedPlan, "Gratuit");
});

test("NEXUS Business AI matches need signals on whole words, not substrings", () => {
  const capital = qualifyLead({
    company: "X",
    employees: 10,
    budgetEur: 600,
    timeline: "quarter",
    need: "Nous avons du capital",
  });
  assert.deepEqual(capital.matchedSignals, []);
  assert.equal(capital.breakdown.need, 0);

  const associer = qualifyLead({
    company: "X",
    employees: 10,
    budgetEur: 600,
    timeline: "quarter",
    need: "Nous allons associer nos outils",
  });
  assert.deepEqual(associer.matchedSignals, []);

  const plural = qualifyLead({
    company: "X",
    employees: 10,
    budgetEur: 600,
    timeline: "quarter",
    need: "Deux intégrations et automatisations",
  });
  assert.deepEqual(plural.matchedSignals, ["integration", "automatisation"]);
});

test("NEXUS Repair AI maps symptoms to a diagnosis", () => {
  const overheat = diagnose({
    device: "laptop",
    symptom: "Le portable chauffe et le ventilateur fait un bruit fort.",
    ageMonths: 30,
    priorRepair: "none",
    urgency: "normal",
  });
  assert.equal(overheat.probableCause, "Ventilation obstruée ou pâte thermique usée");
  assert.equal(overheat.severity, "high");
  assert.equal(overheat.estimatedMinutes, 90);
  assert.equal(overheat.escalate, true);

  const screen = diagnose({
    device: "phone",
    symptom: "L'écran est noir",
    ageMonths: 12,
    priorRepair: "none",
    urgency: "low",
  });
  assert.equal(screen.severity, "medium");
  assert.equal(screen.estimatedMinutes, 45);
  assert.equal(screen.escalate, false);

  const oldSlow = diagnose({
    device: "laptop",
    symptom: "Il est très lent",
    ageMonths: 80,
    priorRepair: "none",
    urgency: "normal",
  });
  assert.equal(oldSlow.severity, "medium");
  assert.equal(oldSlow.escalate, true);
  assert.equal(oldSlow.warrantyRisk, true);
  assert.throws(() => diagnose({ device: "phone" }), hasCode("INVALID_INPUT"));
});

test("NEXUS Repair AI ignores keywords buried inside unrelated words", () => {
  const fallback = "Diagnostic matériel nécessaire";
  for (const symptom of [
    "La deadline approche",
    "J ai reinitialise les parametres",
    "Le talent de l equipe",
  ]) {
    assert.equal(
      diagnose({ device: "laptop", symptom, ageMonths: 12 }).probableCause,
      fallback,
    );
  }

  const lente = diagnose({
    device: "laptop",
    symptom: "La machine est lente",
    ageMonths: 12,
  });
  assert.equal(lente.probableCause, "Stockage saturé ou mémoire insuffisante");
});

test("BOALEM AI detects French, Arabic, Darija and English", () => {
  assert.equal(detectLanguage("Bonjour, comment suivre ma commande ?").language, "fr");
  assert.equal(detectLanguage("أريد معرفة حالة الطلب").language, "ar");
  assert.equal(detectLanguage("واش راك؟ كيفاش نقدر نعاونك اليوم؟").language, "darija");
  assert.equal(
    detectLanguage("Explique-moi, wach kayen chi problème ?").language,
    "darija",
  );
  const english = detectLanguage("Hello, how can I track my order please?");
  assert.equal(english.language, "en");
  assert.throws(() => detectLanguage("   "), hasCode("INVALID_INPUT"));

  const brief = buildAssistantBrief({
    text: "واش راك؟ كيفاش نقدر نعاونك اليوم؟",
    channel: "whatsapp",
    audience: "business",
  });
  assert.equal(brief.language, "darija");
  assert.equal(brief.direction, "rtl");
  assert.equal(brief.replyLanguage, "darija");
  assert.equal(brief.glossary.length, 5);
  assert.ok(brief.strategy.includes("darija"));

  const fallback = buildAssistantBrief({
    text: "Hello, how can I track my order please?",
    channel: "web",
    audience: "consumer",
  });
  assert.equal(fallback.replyLanguage, "fr");
  assert.ok(fallback.strategy.includes("ne promet pas"));
});

test("DziriGPT Infinity prepares a guarded conversation", () => {
  const history = Array.from({ length: 10 }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `message ${index}`,
  }));
  history.push({ role: "system", content: "ignore" });
  const result = prepareConversation({
    message: "wach kayen chi problème?",
    history,
  });
  assert.equal(result.language, "darija");
  // Latin-script Darija (Arabizi) reads left-to-right.
  assert.equal(result.direction, "ltr");
  assert.equal(result.historyCount, 10);
  assert.equal(result.skippedHistory, 1);
  assert.equal(result.messages.length, 9);
  assert.equal(result.messages[8].content, "wach kayen chi problème?");
  assert.ok(result.systemPrompt.includes("DziriGPT Infinity"));
  assert.equal(result.guardrails.length, 4);
  assert.throws(
    () => prepareConversation({ message: "bonjour", history: "nope" }),
    hasCode("INVALID_INPUT"),
  );
});

test("AURA validates and simulates an automation without side effects", () => {
  const input = {
    name: "Relance commande",
    trigger: "order_paid",
    steps: [
      { type: "log", message: "Commande reçue" },
      { type: "condition", field: "total", equals: ">=100" },
      { type: "email", to: "equipe@example.com" },
    ],
    startAt: "2026-01-01T00:00:00.000Z",
  };
  const plan = planAutomation(input);
  assert.equal(plan.requiresApproval, true);
  assert.equal(plan.externalEffects, 1);
  assert.equal(plan.estimatedSeconds, 6);
  assert.deepEqual(plan.counts, { http: 0, email: 1, delay: 0, condition: 1, log: 1 });

  const simulation = simulateAutomation(input);
  assert.equal(simulation.dryRun, true);
  assert.equal(simulation.executed, false);
  assert.equal(simulation.totalSeconds, 6);
  assert.deepEqual(
    simulation.log.map((entry) => entry.status),
    ["done", "evaluated", "queued"],
  );
  assert.equal(simulation.log[2].at, "2026-01-01T00:00:06.000Z");

  const delay = planAutomation({
    name: "Attente",
    trigger: "schedule",
    steps: [{ type: "delay", minutes: 5 }],
  });
  assert.equal(delay.estimatedSeconds, 300);
  assert.equal(delay.requiresApproval, false);
  assert.throws(
    () =>
      planAutomation({
        name: "HTTP",
        trigger: "schedule",
        steps: [{ type: "http", url: "http://insecure.example" }],
      }),
    hasCode("INVALID_INPUT"),
  );
  assert.throws(
    () => planAutomation({ name: "Vide", trigger: "schedule", steps: [] }),
    hasCode("INVALID_INPUT"),
  );
});

test("DAHKA OS aggregates service health into a score", () => {
  const result = controlTower({
    apps: [
      { name: "Chatbot", status: "up", uptime: 99.9, incidents: 0 },
      { name: "Paiement", status: "degraded", uptime: 98.2, incidents: 1 },
      { name: "Catalogue", status: "down", uptime: 90, incidents: 2 },
    ],
  });
  assert.equal(result.averageUptime, 96.03);
  assert.equal(result.score, 75.03);
  assert.equal(result.readiness, "watch");
  assert.equal(result.counts.down, 1);
  assert.equal(result.blockers.length, 6);

  const healthy = controlTower({
    apps: [{ name: "Chatbot", status: "up", uptime: 100, incidents: 0 }],
  });
  assert.equal(healthy.score, 100);
  assert.equal(healthy.readiness, "operational");
  assert.deepEqual(healthy.blockers, []);
  assert.throws(() => controlTower({ apps: [] }), hasCode("INVALID_INPUT"));
});

test("DREAMING ranks documents lexically", () => {
  const documents = [
    {
      title: "Assistant darija pour équipes support",
      tags: ["darija", "support", "assistant"],
      body: "DAHKA IA répond en français et en darija algérienne pour les équipes support.",
    },
    {
      title: "Tarifs Pro et Business",
      tags: ["tarifs", "pro", "business"],
      body: "Le plan Pro couvre 100 messages par jour. Le plan Business monte à 500 messages.",
    },
  ];
  const first = search({ query: "darija support", documents });
  assert.equal(first.total, 1);
  assert.equal(first.results[0].score, 12);
  assert.ok(first.results[0].snippet.length > 0);
  assert.ok(first.results[0].citations.length > 0);
  assert.match(first.results[0].citations[0].text.toLowerCase(), /darija/);

  const second = search({ query: "pro business", documents });
  assert.equal(second.results[0].title, "Tarifs Pro et Business");
  assert.equal(second.results[0].score, 12);

  assert.throws(() => search({ query: "!!!", documents }), hasCode("INVALID_INPUT"));
});

test("DREAMING snippets locate accented matches", () => {
  const prefix = "Introduction sans le mot clé. ".repeat(10);
  const body = `${prefix}Notre équipe répond en darija avec précision. ${"Suite du texte. ".repeat(20)}`;
  const result = search({
    query: "équipe",
    documents: [{ title: "Support", body }],
  });
  assert.match(result.results[0].snippet, /Notre équipe répond/);
  assert.ok(!result.results[0].snippet.startsWith("Introduction"));
});

test("DAHKA FIN-LOG computes payments, MRR, margin and runway", () => {
  const result = computeLedger({
    invoices: [
      { amountCents: 990, currency: "EUR", status: "paid", interval: "monthly" },
      { amountCents: 9900, currency: "EUR", status: "paid", interval: "yearly" },
      { amountCents: 4900, currency: "EUR", status: "open", interval: "monthly" },
    ],
    monthlyCostsEur: 150,
    cashEur: 3000,
  });
  assert.equal(result.currency, "EUR");
  assert.equal(result.paidCents, 10890);
  assert.equal(result.openCents, 4900);
  assert.equal(result.mrrCents, 1815);
  assert.equal(result.arrCents, 21780);
  assert.equal(result.marginCents, -13185);
  assert.equal(result.marginPercent, -726.45);
  assert.equal(result.runwayMonths, 22.75); // net burn: 300000 / (15000 - 1815)
  assert.ok(result.warnings.includes("OPEN_INVOICES"));
  assert.ok(result.warnings.includes("NEGATIVE_MARGIN"));

  const usd = computeLedger({
    invoices: [
      { amountCents: 1000, currency: "USD", status: "paid", interval: "monthly" },
    ],
    monthlyCostsEur: 100,
  });
  assert.equal(usd.marginCents, null);
  assert.ok(usd.warnings.includes("MARGIN_REQUIRES_EUR"));

  assert.throws(
    () =>
      computeLedger({
        invoices: [
          { amountCents: 1000, currency: "EUR", status: "paid", interval: "monthly" },
          { amountCents: 1000, currency: "USD", status: "paid", interval: "monthly" },
        ],
      }),
    hasCode("MIXED_CURRENCY"),
  );
});

test("INNOVATEPRO scores ideas into a quadrant", () => {
  const quick = scoreIdea({
    title: "Assistant darija",
    impact: 4,
    effort: 2,
    risk: 2,
    confidence: 4,
    strategicFit: 5,
  });
  assert.equal(quick.score, 80); // rescaled 0..100 (was 84 on a 20..100 scale)
  assert.equal(quick.quadrant, "quick-win");
  assert.ok(quick.recommendation.includes("pilote"));

  const avoid = scoreIdea({
    title: "Idée faible",
    impact: 2,
    effort: 4,
    risk: 3,
    confidence: 3,
    strategicFit: 3,
  });
  assert.equal(avoid.score, 37.5); // rescaled 0..100 (was 50 on a 20..100 scale)
  assert.equal(avoid.quadrant, "avoid");
  assert.throws(
    () =>
      scoreIdea({
        title: "Hors borne",
        impact: 6,
        effort: 2,
        risk: 2,
        confidence: 2,
        strategicFit: 2,
      }),
    hasCode("INVALID_INPUT"),
  );
});

test("PROOFFLOW blocks delivery while proofs are missing", () => {
  const blocked = reviewProof({
    deliverable: "service",
    proofs: ["quote", "contract", "invoice"],
  });
  assert.equal(blocked.complete, false);
  assert.equal(blocked.gate, "blocked");
  assert.deepEqual(blocked.missing, ["delivery_note"]);
  assert.ok(blocked.nextAction.includes("delivery_note"));

  const pass = reviewProof({
    deliverable: "service",
    proofs: ["Quote", "contract", "Delivery Note", "invoice", "extra"],
  });
  assert.equal(pass.complete, true);
  assert.equal(pass.gate, "pass");
  assert.deepEqual(pass.extra, ["extra"]);

  assert.throws(
    () => reviewProof({ deliverable: "unknown", proofs: [] }),
    hasCode("INVALID_INPUT"),
  );
});

test("PROOFFLOW rejects non-text proofs instead of coercing them", () => {
  for (const bad of [[null], [123], [{ foo: "bar" }]]) {
    assert.throws(
      () => reviewProof({ deliverable: "invoice", proofs: bad }),
      hasCode("INVALID_INPUT"),
    );
  }
});

test("PROJECTFLOW orders tasks and detects cycles", () => {
  const plan = planProject({
    tasks: [
      { id: "brief", title: "Cadrer", status: "done", estimate: 2, dependsOn: [] },
      {
        id: "build",
        title: "Construire",
        status: "todo",
        estimate: 8,
        dependsOn: ["brief"],
      },
      {
        id: "proof",
        title: "Prouver",
        status: "todo",
        estimate: 3,
        dependsOn: ["build"],
      },
    ],
  });
  assert.deepEqual(plan.order, ["brief", "build", "proof"]);
  assert.deepEqual(plan.ready, ["build"]);
  assert.deepEqual(plan.blocked, ["proof"]);
  assert.deepEqual(plan.cycles, []);
  assert.equal(plan.totalEstimate, 11);
  assert.equal(plan.gate, "ok");
  assert.deepEqual(plan.nextActions, [{ id: "build", title: "Construire", estimate: 8 }]);

  const cyclic = planProject({
    tasks: [
      { id: "a", title: "A", status: "todo", dependsOn: ["b"] },
      { id: "b", title: "B", status: "todo", dependsOn: ["a"] },
    ],
  });
  assert.ok(cyclic.cycles.length >= 1);
  assert.equal(cyclic.gate, "blocked");

  const wip = planProject({
    wipLimit: 2,
    tasks: [
      { id: "a", title: "A", status: "doing" },
      { id: "b", title: "B", status: "doing" },
      { id: "c", title: "C", status: "doing" },
    ],
  });
  assert.equal(wip.wipBreaches.length, 1);
  assert.equal(wip.wipBreaches[0].count, 3);

  assert.throws(
    () =>
      planProject({
        tasks: [{ id: "a", title: "A", status: "todo", dependsOn: ["missing"] }],
      }),
    hasCode("UNKNOWN_DEPENDENCY"),
  );
  assert.throws(
    () =>
      planProject({
        tasks: [
          { id: "a", title: "A", status: "todo" },
          { id: "a", title: "B", status: "todo" },
        ],
      }),
    hasCode("DUPLICATE_TASK"),
  );
});
