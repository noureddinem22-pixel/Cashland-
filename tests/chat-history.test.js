import test from "node:test";
import assert from "node:assert/strict";
import {
  buildChatHistory,
  CHAT_HISTORY_MAX_BYTES,
  CHAT_HISTORY_MESSAGES,
  CHAT_MESSAGE_MAX_CHARS,
} from "../lib/chat-history.js";

test("filters error bubbles and empty content", () => {
  const history = buildChatHistory(
    [
      { role: "assistant", content: "Bonjour" },
      { role: "error", content: "Erreur réseau" },
      { role: "user", content: "   " },
    ],
    { role: "user", content: "Question" }
  );
  assert.deepEqual(history, [
    { role: "assistant", content: "Bonjour" },
    { role: "user", content: "Question" },
  ]);
});

test("keeps only the most recent messages", () => {
  const messages = Array.from({ length: 20 }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `m${index}`,
  }));
  const history = buildChatHistory(messages, { role: "user", content: "last" });
  assert.equal(history.length, CHAT_HISTORY_MESSAGES);
  assert.equal(history.at(-1).content, "last");
});

test("keeps the request under the server body cap", () => {
  const messages = Array.from({ length: 8 }, () => ({
    role: "user",
    content: "y".repeat(CHAT_MESSAGE_MAX_CHARS),
  }));
  const history = buildChatHistory(messages, {
    role: "user",
    content: "z".repeat(CHAT_MESSAGE_MAX_CHARS),
  });
  const bytes = new TextEncoder().encode(
    JSON.stringify({ messages: history })
  ).length;
  assert.ok(bytes <= CHAT_HISTORY_MAX_BYTES, `body was ${bytes} bytes`);
  assert.equal(history.at(-1).content, "z".repeat(CHAT_MESSAGE_MAX_CHARS));
});

test("truncates oversized content without splitting a surrogate pair", () => {
  const emoji = "😀";
  const content = emoji.repeat(CHAT_MESSAGE_MAX_CHARS);
  const history = buildChatHistory([], { role: "user", content });
  assert.equal(history[0].content.length, CHAT_MESSAGE_MAX_CHARS);
  assert.ok(!/[\uD800-\uDBFF]$/.test(history[0].content));
});
