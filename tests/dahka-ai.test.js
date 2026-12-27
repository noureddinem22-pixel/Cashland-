import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DAHKA_AI_COPY,
  DAHKA_AI_INTENT_IDS,
  DAHKA_AI_PATH,
  DAHKA_AI_ROUTES,
  buildAssistantReply,
  detectAssistantIntent,
  detectAssistantLanguage,
  getAssistantAnswer,
  getDahkaAiCopy,
} from "../lib/dahka-ai.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("dahka ai copy has FR/EN/AR parity and honest local framing", () => {
  const fr = Object.keys(getDahkaAiCopy("fr")).sort();
  assert.deepEqual(Object.keys(getDahkaAiCopy("en")).sort(), fr);
  assert.deepEqual(Object.keys(getDahkaAiCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getDahkaAiCopy("dz")).sort(), fr);
  assert.equal(DAHKA_AI_PATH, "/dahka-ai");
  for (const locale of ["fr", "en", "ar"]) {
    const copy = DAHKA_AI_COPY[locale];
    assert.equal(copy.suggestions.length, 6);
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/);
    assert.match(all, /49 €|€49/);
    assert.match(all, /0,00 €|€0\.00/);
    assert.doesNotMatch(all, /buy\.stripe\.com/);
    assert.doesNotMatch(all.replace(/100\s*%/g, ""), /\d+\s*%/);
  }
  assert.match(DAHKA_AI_COPY.fr.lead, /pas un modèle externe/);
  assert.match(DAHKA_AI_COPY.en.lead, /not an external model/);
  assert.match(DAHKA_AI_COPY.fr.honestBody, /Aucune donnée|aucune donnée|ne promet/);
});

test("dahka ai routes every intent to a real app with proven prices", () => {
  assert.deepEqual(Object.keys(DAHKA_AI_ROUTES).sort(), [...DAHKA_AI_INTENT_IDS].sort());
  for (const intent of DAHKA_AI_INTENT_IDS) {
    const route = DAHKA_AI_ROUTES[intent];
    assert.match(route.href, /^\//, intent);
    assert.ok(route.app.length > 0, intent);
    for (const locale of ["fr", "en", "ar"]) {
      const content = getAssistantAnswer(intent, locale);
      assert.ok(content.answer.length > 40, `${intent}/${locale}`);
      assert.ok(content.price.length > 0, `${intent}/${locale}`);
      assert.ok(content.plan.length >= 3, `${intent}/${locale}`);
      assert.doesNotMatch(content.answer, /buy\.stripe\.com/);
    }
  }
  assert.equal(DAHKA_AI_ROUTES.catalogue.href, "/commerce-guardian");
  assert.equal(DAHKA_AI_ROUTES.discover.href, "/dahka-one-universe");
  assert.match(getAssistantAnswer("pricing", "fr").price, /149 €/);
  assert.match(getAssistantAnswer("pricing", "fr").price, /9\/19\/29 €/);
  assert.match(getAssistantAnswer("proofflow", "en").price, /€49/);
});

test("dahka ai understands FR, EN, AR and Darija intents", () => {
  const cases = [
    ["Mon catalogue a des erreurs de stock", "fr", "catalogue"],
    ["Combien coûte le pilote ?", "fr", "pricing"],
    ["Je veux un devis pour démarrer", "fr", "quote"],
    ["How much is the monitoring?", "en", "pricing"],
    ["My phone is broken, swollen battery", "en", "repair"],
    ["I need more leads and clients", "en", "business"],
    ["Bghit nchri, chhal taman ?", "dz", "quote"],
    ["Salam, bghit flous", "dz", "funds"],
    ["كيف أُولّد أموالًا مع DAHKA؟", "ar", "funds"],
    ["أريد إصلاح هاتفي", "ar", "repair"],
    ["Bonjour, je découvre vos applications", "fr", "discover"],
  ];
  for (const [question, language, intent] of cases) {
    const reply = buildAssistantReply(question);
    assert.equal(reply.language, language, question);
    assert.equal(reply.intent, intent, question);
    assert.equal(reply.local, true);
    assert.equal(reply.generatedByModel, false);
    assert.ok(reply.plan.length >= 3, question);
  }
  assert.equal(detectAssistantLanguage("wach bghit"), "dz");
  assert.equal(detectAssistantIntent("").intent, "discover");
  // On répond dans la langue de la question, même sur une page EN.
  const frenchOnEnglishPage = buildAssistantReply("Combien coûte le pilote ?", "en");
  assert.equal(frenchOnEnglishPage.language, "fr");
  assert.match(frenchOnEnglishPage.answer, /prix prouvés/);
  // Question ambiguë : repli sur la locale de page.
  const ambiguous = buildAssistantReply("ProofFlow", "en");
  assert.equal(ambiguous.language, "en");
  assert.equal(ambiguous.intent, "proofflow");
});

test("dahka ai page, sitemap, robots, funnel and cross-links are wired", () => {
  const page = readFileSync(new URL("../app/dahka-ai/page.js", import.meta.url), "utf8");
  assert.match(page, /dahka_ai_view/);
  assert.match(page, /dahka_ai_test_click/);
  assert.match(page, /AssistantClient/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /buy\.stripe\.com/);

  const client = readFileSync(
    new URL("../app/dahka-ai/assistant-client.js", import.meta.url),
    "utf8",
  );
  assert.match(client, /buildAssistantReply/);
  assert.match(client, /dahka_ai_ask/);
  assert.match(client, /dahka_ai_route_click/);
  // La question ne part jamais sur le réseau : aucun fetch, aucun beacon direct.
  assert.doesNotMatch(client, /fetch\(|sendBeacon|XMLHttpRequest/);

  const universe = readFileSync(
    new URL("../app/universe-app-page.js", import.meta.url),
    "utf8",
  );
  assert.match(universe, /href="\/dahka-ai"/);
  const cashLinks = readFileSync(
    new URL("../app/cash-apps-links.js", import.meta.url),
    "utf8",
  );
  assert.match(cashLinks, /href="\/dahka-ai"/);

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/dahka-ai")));
  assert.ok(robots().rules[0].allow.includes("/dahka-ai"));

  for (const event of [
    "dahka_ai_view",
    "dahka_ai_ask",
    "dahka_ai_route_click",
    "dahka_ai_test_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "dahka_ai_view", total: 20 },
    { day: "2026-12-27", event: "dahka_ai_ask", total: 10 },
    { day: "2026-12-27", event: "dahka_ai_route_click", total: 5 },
    { day: "2026-12-27", event: "dahka_ai_test_click", total: 2 },
  ]);
  assert.equal(summary.rates.dahka_ai_ask_per_view, 50);
  assert.equal(summary.rates.dahka_ai_route_per_ask, 50);
  assert.equal(summary.rates.dahka_ai_test_per_view, 10);
});
