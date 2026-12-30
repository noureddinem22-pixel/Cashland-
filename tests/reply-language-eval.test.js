import test from "node:test";
import assert from "node:assert/strict";
import {
  REPLY_LANGUAGE_GOLD_SET,
  evaluateReplyLanguageDetector,
  identifyReplyLanguage,
} from "../lib/ai/eval/reply-language.js";
import { REPLY_CASES } from "../lib/ai/eval/reply-cases.js";
import {
  REPLY_LOCALES,
  normalizeReplyLocale,
  resolveReplyLocale,
} from "../lib/i18n/reply-locales.js";

test("the reply language detector is measured before it measures the model", () => {
  const report = evaluateReplyLanguageDetector();
  assert.deepEqual(report.failures, []);
  assert.ok(report.accuracy >= report.threshold, `accuracy ${report.accuracy}`);
  assert.ok(REPLY_LANGUAGE_GOLD_SET.length >= 20);
});

test("darija markers only match whole words", () => {
  // "rak" inside another word used to be enough to label a reply as Darija.
  assert.equal(identifyReplyLanguage("La baraka du commerce, rak est un mot darija.").language, "dz");
  assert.notEqual(identifyReplyLanguage("Le travail est terminé, la baraka.").language, "dz");
  const spanish = identifyReplyLanguage(
    "No dispongo de información sobre los precios. Gracias por su paciencia.",
  );
  assert.equal(spanish.language, "es");
});

test("a reply that mixes Spanish and Darija is reported as mixed, not as pure Darija", () => {
  const analysis = identifyReplyLanguage(
    "Su pedido está en preparación y llegará mañana por la mañana. Wach n3awnek b chi haja okhra?",
  );
  assert.equal(analysis.language, "es");
  assert.equal(analysis.mixed, true);
});

test("arabic script separates standard Arabic from Darija", () => {
  assert.equal(identifyReplyLanguage("طلبك قيد التحضير وسوف تتلقى رسالة.").language, "ar");
  assert.equal(identifyReplyLanguage("واش راك، الطلب تاعك مازال ما وصلش.").language, "dz");
});

test("reply locales accept the content locales without touching the UI locales", () => {
  assert.deepEqual([...REPLY_LOCALES], ["fr", "en", "ar", "dz", "es", "pt"]);
  assert.equal(normalizeReplyLocale("es-ES"), "es");
  assert.equal(normalizeReplyLocale("pt_BR"), "pt");
  assert.equal(normalizeReplyLocale("de"), "");
});

test("the page language wins over the interface cookie for translated pages", () => {
  assert.equal(resolveReplyLocale({ pathLocale: "es", uiLocale: "fr" }), "es");
  assert.equal(resolveReplyLocale({ pathLocale: "pt", uiLocale: "en" }), "pt");
  // A French page keeps the explicit interface choice.
  assert.equal(resolveReplyLocale({ pathLocale: "fr", uiLocale: "en" }), "en");
  assert.equal(resolveReplyLocale({ pathLocale: null, uiLocale: "dz" }), "dz");
  assert.equal(resolveReplyLocale({}), "fr");
  assert.equal(resolveReplyLocale({ pathLocale: "de", uiLocale: "it" }), "fr");
});

test("every evaluation case asks for a language the app can actually forward", () => {
  assert.ok(REPLY_CASES.length >= 10);
  for (const item of REPLY_CASES) {
    assert.ok(REPLY_LOCALES.includes(item.locale), `unknown locale ${item.locale}`);
    assert.ok(REPLY_LOCALES.includes(item.expect), `unknown expectation ${item.expect}`);
    assert.ok(item.prompt.trim().length > 5, `${item.id} needs a real prompt`);
  }
  const ids = REPLY_CASES.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
});
