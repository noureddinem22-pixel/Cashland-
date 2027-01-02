import test from "node:test";
import assert from "node:assert/strict";
import { answerLocally, ENGINE_NAME } from "../lib/boalem/engine.js";
import { looksDegenerate } from "../lib/boalem/quality.js";
import { composeUpstreamMessage, buildDirective } from "../lib/boalem/prompt.js";
import { PROVERBS } from "../lib/boalem/content.js";

const ARABIC = /[\u0600-\u06FF]/;

test("the local engine never claims to be a model", () => {
  const result = answerLocally({ message: "Salam, wach rak?", mode: "chat" });
  assert.equal(result.engine, ENGINE_NAME);
  assert.equal(result.degraded, true);
  assert.equal(result.generatedByModel, false);
  assert.ok(result.reply.length > 20);
});

test("the reply follows the requested script", () => {
  const arabic = answerLocally({ message: "Salam", mode: "chat", script: "ar" });
  const latin = answerLocally({ message: "Salam", mode: "chat", script: "latin" });
  const french = answerLocally({ message: "Salam", mode: "chat", script: "fr" });
  assert.match(arabic.reply, ARABIC);
  assert.doesNotMatch(latin.reply, ARABIC);
  assert.match(french.reply, /[éèàç]|Bonjour|Je /);
});

test("job mode refuses to invent experience", () => {
  const result = answerLocally({
    message: "3andi entretien ghedwa",
    mode: "job",
    script: "latin",
  });
  assert.match(result.reply, /STAR/);
  assert.match(result.reply, /invente|khetre3ch/i);
});

test("message mode returns a draft with placeholders", () => {
  const result = answerLocally({
    message: "commande en retard, je veux une réclamation",
    mode: "message",
    script: "fr",
  });
  assert.match(result.reply, /Brouillon/);
  assert.match(result.reply, /\[/);
});

test("plan mode asks for the missing numbers instead of inventing them", () => {
  const result = answerLocally({ message: "je veux un budget", mode: "plan", script: "fr" });
  assert.match(result.reply, /revenu|budget/i);
  assert.match(result.reply, /dinar|DA/i);
});

test("proverb mode keeps the cited meaning and never invents an origin", () => {
  const result = answerLocally({ message: "فسّرلي هذا المثل", mode: "proverb", script: "ar" });
  assert.ok(result.reply.includes(PROVERBS[0].text));
  assert.match(result.reply, /التراث الشفهي/);
  assert.doesNotMatch(result.reply, /wilaya|ولاية \w+/);
});

test("sensitive subjects are flagged for a human", () => {
  const result = answerLocally({ message: "عندي مرض، واش ندير؟", mode: "chat", script: "ar" });
  assert.equal(result.requiresHumanReview, true);
  assert.match(result.reply, /مختص/);
});

test("humour can be switched off", () => {
  const funny = answerLocally({ message: "salam", mode: "chat", script: "ar", humor: "gentle" });
  const serious = answerLocally({ message: "salam", mode: "chat", script: "ar", humor: "off" });
  assert.notEqual(funny.reply, serious.reply);
  assert.doesNotMatch(serious.reply, /نضحكوا/);
});

test("the directive carries script, mode, wilaya and local expression", () => {
  const directive = buildDirective({
    mode: "plan",
    script: "latin",
    wilaya: "Oran",
    local: "عندنا نقولو صحّة",
    humor: "off",
    persona: "zitoune",
  });
  assert.match(directive, /lettres latines/);
  assert.match(directive, /Mode plan/);
  assert.match(directive, /Oran/);
  assert.match(directive, /صحّة/);
  assert.match(directive, /zitoune|زيتون/);
});

test("the upstream message keeps the directive, a short history and the question", () => {
  const message = composeUpstreamMessage({
    message: "كيفاش نبدا؟",
    history: [
      { role: "user", content: "salam" },
      { role: "assistant", content: "وعليكم السلام" },
    ],
    mode: "chat",
  });
  assert.match(message, /directive/);
  assert.match(message, /\[آخر الهدرة\]/);
  assert.match(message, /كيفاش نبدا/);
  assert.ok(message.length < 4000);
});

test("a looping model answer is detected as degenerate", () => {
  const loop =
    "Kheml 3la l'khemla, 3ml 3la l'khemla, w 3ml 3la l'khemla. ".repeat(4);
  assert.equal(looksDegenerate(loop), true);
  assert.equal(looksDegenerate(""), true);
  assert.equal(
    looksDegenerate(
      "Salam, mabrouk 3la l'occasion. Goul 3la les competences li 3andek, koun 7a9i9, w ma t3mlch 7aja li ma 3miltihach. Wach 3andek 7aja 7a9i9iya?",
    ),
    false,
  );
});
