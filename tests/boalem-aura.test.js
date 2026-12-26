import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAssistantBrief,
  buildReplyDraft,
  detectIntent,
  detectLanguage,
} from "../lib/apps/boalem.js";
import {
  evaluateCondition,
  executeAutomation,
  simulateAutomation,
} from "../lib/apps/aura.js";

const hasCode = (code) => (error) => error?.code === code;

test("BOALEM direction follows the script actually written", () => {
  const latin = detectLanguage("wach rak sahbi, kifach ntabba3 la commande ?");
  assert.equal(latin.language, "darija");
  assert.equal(latin.script, "latin");
  assert.equal(latin.direction, "ltr");

  const arabic = detectLanguage("واش راك خويا، كيفاش نتتبع الطلب؟");
  assert.equal(arabic.language, "darija");
  assert.equal(arabic.script, "arabic");
  assert.equal(arabic.direction, "rtl");
});

test("BOALEM flags an uncertain language instead of pretending", () => {
  const unknown = detectLanguage("Hola, quiero seguir mi pedido por favor");
  assert.equal(unknown.uncertain, true);
  assert.ok(unknown.confidence < 0.5);
  const draft = buildReplyDraft({ text: "Hola, quiero seguir mi pedido por favor" });
  assert.equal(draft.uncertainLanguage, true);
  assert.equal(draft.requiresHumanReview, true);
});

test("BOALEM detects intents across French, Arabic and Darija", () => {
  assert.equal(detectIntent("Bonjour, comment suivre ma commande ?"), "order_tracking");
  assert.equal(detectIntent("أريد معرفة حالة الطلب"), "order_tracking");
  assert.equal(detectIntent("chhal prix ta3 had el produit?"), "price");
  assert.equal(detectIntent("Je veux un remboursement"), "refund");
  assert.equal(detectIntent("واش راك خويا"), "greeting");
  assert.equal(detectIntent("Merci beaucoup"), "thanks");
  assert.equal(detectIntent("Quelque chose de totalement différent"), "other");
});

test("BOALEM reply draft is a labelled template in the reply language", () => {
  const darija = buildReplyDraft({ text: "wach rak sahbi, kifach ntabba3 la commande?" });
  assert.equal(darija.language, "darija");
  assert.equal(darija.direction, "ltr");
  assert.equal(darija.intent, "order_tracking");
  assert.equal(darija.source, "template");
  assert.equal(darija.generatedByModel, false);
  assert.equal(darija.requiresHumanReview, false);
  assert.ok(darija.text.length > 10);

  const arabic = buildReplyDraft({ text: "واش راك خويا، كيفاش نتتبع الطلب؟" });
  assert.equal(arabic.direction, "rtl");
  assert.match(arabic.text, /[\u0600-\u06FF]/);

  const refund = buildReplyDraft({ text: "Bonjour, je veux un remboursement" });
  assert.equal(refund.intent, "refund");
  assert.equal(refund.requiresHumanReview, true);
  assert.match(refund.text, /numéro de commande/);
  assert.match(refund.text, /jamais vos données bancaires/);

  const english = buildReplyDraft({ text: "Hello, how can I track my order please?" });
  assert.equal(english.language, "fr");
});

test("BOALEM brief embeds the draft without breaking the contract", () => {
  const brief = buildAssistantBrief({ text: "واش راك؟ كيفاش نقدر نعاونك اليوم؟" });
  assert.equal(brief.language, "darija");
  assert.equal(brief.direction, "rtl");
  assert.equal(brief.replyDraft.language, "darija");
  assert.equal(brief.uncertainLanguage, false);
});

const liveInput = {
  name: "Relance commande",
  trigger: "order_paid",
  steps: [
    { type: "log", message: "Commande reçue" },
    { type: "condition", field: "total", equals: ">=100" },
    { type: "http", url: "https://hooks.example.com/order", method: "POST" },
    { type: "email", to: "equipe@example.com" },
  ],
};

test("AURA simulation stays the default and executes nothing", () => {
  const simulation = simulateAutomation(liveInput);
  assert.equal(simulation.dryRun, true);
  assert.equal(simulation.executed, false);
});

test("AURA live mode refuses to run without explicit mode and approval", async () => {
  await assert.rejects(
    () => executeAutomation(liveInput, {}),
    hasCode("AURA_LIVE_NOT_ENABLED"),
  );
  await assert.rejects(
    () => executeAutomation(liveInput, { mode: "live" }),
    hasCode("AURA_APPROVAL_REQUIRED"),
  );
});

test("AURA condition evaluation compares numbers and strings", () => {
  assert.equal(evaluateCondition({ field: "total", equals: ">=100" }, { total: 150 }), true);
  assert.equal(evaluateCondition({ field: "total", equals: ">=100" }, { total: 50 }), false);
  assert.equal(evaluateCondition({ field: "plan", equals: "pro" }, { plan: "pro" }), true);
  assert.equal(evaluateCondition({ field: "plan", equals: "!=pro" }, { plan: "free" }), true);
  assert.equal(evaluateCondition({ field: "missing", equals: "x" }, {}), false);
});

test("AURA live run executes allowlisted steps with injected senders", async () => {
  const calls = [];
  const result = await executeAutomation(liveInput, {
    mode: "live",
    approved: true,
    allowedHosts: ["hooks.example.com"],
    context: { total: 150 },
    fetchImpl: async (url, init) => {
      calls.push(["http", url, init.method]);
      return { status: 200 };
    },
    sendEmail: async (mail) => {
      calls.push(["email", mail.to]);
    },
  });
  assert.equal(result.dryRun, false);
  assert.equal(result.executed, true);
  assert.equal(result.completed, true);
  assert.deepEqual(
    result.log.map((entry) => entry.status),
    ["done", "passed", "done", "done"],
  );
  assert.deepEqual(calls, [
    ["http", "https://hooks.example.com/order", "POST"],
    ["email", "equipe@example.com"],
  ]);
});

test("AURA live run blocks non-allowlisted hosts and unmet conditions", async () => {
  let fetched = false;
  const blocked = await executeAutomation(liveInput, {
    mode: "live",
    approved: true,
    allowedHosts: ["other.example.com"],
    context: { total: 150 },
    fetchImpl: async () => {
      fetched = true;
      return { status: 200 };
    },
    sendEmail: async () => {},
  });
  assert.equal(fetched, false);
  assert.equal(blocked.completed, false);
  assert.deepEqual(
    blocked.log.map((entry) => entry.status),
    ["done", "passed", "blocked", "skipped"],
  );
  assert.equal(blocked.log[2].reason, "HOST_NOT_ALLOWLISTED");

  const notMet = await executeAutomation(liveInput, {
    mode: "live",
    approved: true,
    allowedHosts: ["hooks.example.com"],
    context: { total: 10 },
    fetchImpl: async () => ({ status: 200 }),
    sendEmail: async () => {},
  });
  assert.deepEqual(
    notMet.log.map((entry) => entry.status),
    ["done", "not_met", "skipped", "skipped"],
  );
});

test("AURA live run fails closed without an email sender or above the delay cap", async () => {
  const noSender = await executeAutomation(
    {
      name: "Mail seul",
      trigger: "lead_created",
      steps: [{ type: "email", to: "equipe@example.com" }],
    },
    { mode: "live", approved: true },
  );
  assert.equal(noSender.log[0].status, "blocked");
  assert.equal(noSender.log[0].reason, "EMAIL_SENDER_NOT_CONFIGURED");

  const longDelay = await executeAutomation(
    {
      name: "Attente",
      trigger: "schedule",
      steps: [{ type: "delay", minutes: 60 }],
    },
    { mode: "live", sleep: async () => {} },
  );
  assert.equal(longDelay.log[0].status, "blocked");
  assert.equal(longDelay.log[0].reason, "DELAY_ABOVE_LIVE_CAP");
});
