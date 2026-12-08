import test from "node:test";
import assert from "node:assert/strict";
import { localReply } from "../lib/local-assistant.mjs";

test("answers pricing without inventing a price", () => {
  const result = localReply("Quel est le prix ?");
  assert.equal(result.intent, "pricing");
  assert.match(result.reply, /audit/i);
  assert.match(result.reply, /Aucun prix final/i);
});

test("answers CLIC DINO with its real blocked status", () => {
  const result = localReply("Où en est CLIC DINO sur Shopify ?");
  assert.equal(result.intent, "commerce");
  assert.match(result.reply, /vérification/i);
  assert.match(result.reply, /Aucun stock/i);
});

test("warns against sending secrets", () => {
  const result = localReply("Voici mon token API");
  assert.equal(result.intent, "security");
  assert.match(result.reply, /Ne transmettez jamais/i);
});

test("returns a bounded fallback for unknown questions", () => {
  const result = localReply("Quelle est la météo à Alger ?");
  assert.equal(result.intent, "fallback");
  assert.match(result.reply, /indisponible/i);
  assert.doesNotMatch(result.reply, /degré|pluie|soleil/i);
});
