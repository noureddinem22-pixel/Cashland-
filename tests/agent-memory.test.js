import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemory } from "../lib/agent/memory.js";

test("memory keeps the system message and drops the oldest turns", () => {
  const memory = createMemory({ system: "system", maxMessages: 3, maxChars: 1000 });
  memory.add({ role: "user", content: "one" });
  memory.add({ role: "assistant", content: "two" });
  memory.add({ role: "user", content: "three" });

  assert.deepEqual(
    memory.snapshot().map((message) => message.content),
    ["system", "two", "three"],
  );
});

test("memory respects the character budget", () => {
  const memory = createMemory({ system: "system", maxMessages: 10, maxChars: 12 });
  memory.add({ role: "user", content: "1234567890" });
  memory.add({ role: "assistant", content: "abcdefghij" });

  assert.ok(memory.chars() <= 12);
  assert.equal(memory.snapshot()[0].role, "system");
});

test("clear keeps the system message", () => {
  const memory = createMemory({ system: "system" });
  memory.add({ role: "user", content: "hello" });
  memory.clear();

  assert.deepEqual(memory.snapshot(), [{ role: "system", content: "system" }]);
});

test("memory rejects non-string content", () => {
  const memory = createMemory();
  assert.throws(() => memory.add({ role: "user", content: 42 }), TypeError);
});
