import assert from "node:assert/strict";
import test from "node:test";
import {
  DEGRADED_INTENTS,
  DEGRADED_LOCALES,
  answerDegraded,
  detectDegradedIntent,
  degradedFacts,
} from "../lib/ai/degraded-engine.js";

test("every intent is detected from a question in each served language", () => {
  const probes = {
    pricing: [
      "combien coûte l'abonnement",
      "how much is the subscription",
      "cuánto cuesta",
      "quanto custa",
      "كم الثمن",
    ],
    order: [
      "je veux acheter",
      "how to order",
      "quiero comprar",
      "quero comprar",
      "أريد الشراء",
    ],
    activate: [
      "comment activer ma clé",
      "activate my key",
      "activar mi clave",
      "ativar a minha chave",
      "تفعيل المفتاح",
    ],
    languages: [
      "quelles langues",
      "which languages",
      "qué idiomas",
      "que línguas",
      "أي لغات",
    ],
    tools: ["vos outils gratuits", "free tools", "herramientas", "ferramentas", "أدوات"],
    apps: ["les applications", "the apps", "aplicaciones", "aplicações", "التطبيقات"],
    services: ["vos services", "your services", "servicios", "serviços", "الخدمات"],
    capabilities: [
      "peux-tu naviguer sur internet",
      "can you browse the web",
      "navegar por internet",
      "navegar na web",
      "تصفح الإنترنت",
    ],
    identity: ["qui es-tu", "who are you", "quién eres", "quem és", "من أنت"],
    privacy: ["mes données", "privacy policy", "privacidad", "privacidade", "الخصوصية"],
    legal: ["les cgv", "terms", "términos", "termos", "الشروط"],
    affiliate: ["l'affiliation", "affiliate links", "afiliación", "afiliação", "العمولة"],
    contact: ["vous contacter", "contact you", "contacto", "contato", "التواصل"],
  };
  assert.deepEqual(Object.keys(probes).sort(), [...DEGRADED_INTENTS].sort());
  for (const [intent, questions] of Object.entries(probes)) {
    for (const question of questions) {
      assert.equal(detectDegradedIntent(question), intent, `${intent} <- ${question}`);
    }
  }
});

test("a whole-word match never fires inside another word", () => {
  // "prix" must not match inside a longer token, and Arabic markers neither.
  assert.equal(detectDegradedIntent("le caprix est bizarre"), null);
  assert.equal(detectDegradedIntent("الاشتراكية"), null);
});

test("every intent answers in the six served locales, without a model", () => {
  for (const locale of DEGRADED_LOCALES) {
    for (const intent of DEGRADED_INTENTS) {
      const probe = {
        pricing: "prix",
        order: "acheter",
        activate: "clé",
        languages: "langue",
        tools: "outils",
        apps: "applications",
        services: "services",
        capabilities: "internet",
        identity: "dahka",
        privacy: "données",
        legal: "cgv",
        affiliate: "affiliation",
        contact: "contact",
      }[intent];
      const result = answerDegraded({ message: probe, locale, env: {} });
      assert.equal(result.intent, intent);
      assert.equal(result.locale, locale);
      assert.equal(result.degraded, true);
      assert.ok(result.reply.length > 40, `${locale}/${intent} trop court`);
    }
  }
});

test("the reply always announces reduced mode, in the visitor's language", () => {
  const notices = {
    fr: /mode réduit/,
    en: /reduced mode/,
    es: /modo reducido/,
    pt: /modo reduzido/,
    ar: /وضع محدود/,
    dz: /وضع محدود/,
  };
  for (const [locale, pattern] of Object.entries(notices)) {
    const result = answerDegraded({ message: "bonjour", locale, env: {} });
    assert.match(result.reply, pattern, locale);
  }
});

test("an unknown question still gives the real entry points instead of nothing", () => {
  const result = answerDegraded({
    message: "il fait beau à Alger",
    locale: "fr",
    env: {},
  });
  assert.equal(result.intent, "unknown");
  assert.match(result.reply, /\/pricing/);
  assert.match(result.reply, /\/outils/);
  assert.match(result.reply, /\/contact/);
});

test("the answer uses the live caps, never a hardcoded number", () => {
  const facts = degradedFacts({ FREE_DAILY_MESSAGES: "7", PRO_DAILY_MESSAGES: "123" });
  assert.equal(facts.freeDaily, 7);
  assert.equal(facts.proDaily, 123);
  const reply = answerDegraded({
    message: "prix",
    locale: "fr",
    env: { PRO_DAILY_MESSAGES: "123" },
  });
  assert.match(reply.reply, /123/);
});

test("the engine never calls the network", () => {
  const original = globalThis.fetch;
  let called = 0;
  globalThis.fetch = async () => {
    called += 1;
    throw new Error("interdit");
  };
  try {
    answerDegraded({ message: "combien coûte pro", locale: "fr", env: {} });
    assert.equal(called, 0);
  } finally {
    globalThis.fetch = original;
  }
});
