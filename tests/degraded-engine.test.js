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
    trial: [
      "y a-t-il un essai gratuit",
      "free trial",
      "prueba gratis",
      "teste grátis",
      "تجربة مجانية",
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

test("natural inflections reach the intent instead of the unknown fallback", () => {
  // A buyer writes "des factures", not "facture": an exact-match detector sent
  // those questions to "je ne peux pas répondre sans le moteur IA".
  const cases = {
    order: [
      "Est-ce que vous faites des factures ?",
      "Do you issue invoices?",
      "quels sont vos moyens de paiements",
    ],
    activate: ["mes clés ne marchent pas", "my keys do not work"],
    pricing: [
      "je cherche des abonnements mensuels",
      "combien coûtent vos prestations",
    ],
    capabilities: ["les APIs sont-elles ouvertes"],
  };
  for (const [intent, questions] of Object.entries(cases)) {
    for (const question of questions) {
      assert.equal(detectDegradedIntent(question), intent, `${intent} <- ${question}`);
    }
  }
});

test("inflection never turns a short keyword into an unrelated word", () => {
  // "cod" must not capture "code", "data" must not capture "date".
  assert.equal(detectDegradedIntent("j aime coder du code"), null);
  assert.equal(detectDegradedIntent("quelle est la date de sortie"), null);
  assert.equal(detectDegradedIntent("planter des tomates"), null);
  assert.equal(detectDegradedIntent("il a paypal"), null);
});

test("the price answer quotes the price book, not a redirect alone", () => {
  const reply = answerDegraded({ message: "combien coûte Pro ?", locale: "fr", env: {} });
  assert.equal(reply.intent, "pricing");
  // EUR monthly 999 / yearly 9900 from lib/billing/pricing.js.
  assert.match(reply.reply, /9,99\s*€/);
  assert.match(reply.reply, /99,00\s*€/);
  assert.match(reply.reply, /EUR/);
});

test("a trial is claimed only when a checkout can start it", () => {
  const closed = answerDegraded({ message: "essai gratuit ?", locale: "fr", env: {} });
  assert.equal(closed.intent, "trial");
  assert.match(closed.reply, /Aucun essai gratuit/);

  const enabled = answerDegraded({
    message: "free trial?",
    locale: "en",
    env: {
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: "x".repeat(40),
      STRIPE_SECRET_KEY: "sk_live_test",
      STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
      BILLING_TRIAL_DAYS: "14",
    },
  });
  assert.equal(enabled.intent, "trial");
  assert.match(enabled.reply, /14-day trial/);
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
        trial: "essai",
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
