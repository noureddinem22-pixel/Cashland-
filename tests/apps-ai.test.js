import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_QUESTION_CHARS,
  MAX_ASSISTANT_MESSAGE_CHARS,
  assistantProviders,
  buildAppAssistantMessage,
} from "../lib/apps/ai.js";
import { getApp } from "../lib/apps/registry.js";

const app = getApp("nexus-business-ai");
const result = { score: 72, tier: "B", plan: "Pro" };

test("buildAppAssistantMessage grounds the prompt on the deterministic result", () => {
  const message = buildAppAssistantMessage({
    app,
    result,
    question: "Quel plan recommander ?",
    locale: "fr",
  });

  assert.ok(message.includes("NEXUS Business AI"));
  assert.ok(message.includes("nexus-business-ai"));
  assert.ok(message.includes("source de vérité"));
  assert.ok(message.includes('"score":72'));
  assert.ok(message.includes("Quel plan recommander ?"));
  assert.ok(message.length <= MAX_ASSISTANT_MESSAGE_CHARS);
});

test("buildAppAssistantMessage switches instructions to English", () => {
  const message = buildAppAssistantMessage({
    app,
    result,
    question: "Which plan should I recommend?",
    locale: "en",
  });

  assert.ok(message.includes("AI copilot"));
  assert.ok(message.includes("source of truth"));
  assert.ok(message.includes("Which plan should I recommend?"));
});

test("buildAppAssistantMessage bounds large results and questions", () => {
  const bigResult = { rows: Array.from({ length: 400 }, (_, i) => ({ i, label: "x".repeat(20) })) };
  const bigQuestion = "q".repeat(MAX_QUESTION_CHARS + 200);
  const message = buildAppAssistantMessage({
    app,
    result: bigResult,
    question: bigQuestion,
    locale: "fr",
  });

  assert.ok(message.length <= MAX_ASSISTANT_MESSAGE_CHARS);
  assert.equal(message.includes("q".repeat(MAX_QUESTION_CHARS + 1)), false);
});

test("assistantProviders excludes the chat Worker and fails closed", () => {
  assert.deepEqual(assistantProviders({}), []);
  const providers = assistantProviders({
    AI_GATEWAY_GOOGLE_API_KEY: "key",
    AI_GATEWAY_GOOGLE_MODEL: "gemini-test",
  });
  assert.deepEqual(
    providers.map((provider) => provider.name),
    ["google"],
  );
});

test("buildAppAssistantMessage falls back to the slug for unknown copy", () => {
  const message = buildAppAssistantMessage({
    app: { key: "missing", slug: "missing", action: "run" },
    result: {},
    question: "Que faire ?",
    locale: "en",
  });
  assert.ok(message.includes("missing"));
});
