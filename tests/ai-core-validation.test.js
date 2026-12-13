import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_MESSAGES,
  MAX_PAYLOAD_BYTES,
  validIdempotencyKey,
  validMessages,
  validPayload,
  validTaskType,
} from "../lib/ai-core/validation.js";

test("message validation enforces roles, length and bounds", () => {
  assert.equal(validMessages([{ role: "user", content: "Bonjour" }]), true);
  assert.equal(
    validMessages([
      { role: "user", content: "Bonjour" },
      { role: "assistant", content: "Salam" },
    ]),
    true,
  );
  assert.equal(validMessages([]), false);
  assert.equal(validMessages("nope"), false);
  assert.equal(validMessages([{ role: "system", content: "x" }]), false);
  assert.equal(validMessages([{ role: "user", content: "   " }]), false);
  assert.equal(validMessages([{ role: "user", content: "x".repeat(4001) }]), false);
  const tooMany = Array.from({ length: MAX_MESSAGES + 1 }, () => ({
    role: "user",
    content: "x",
  }));
  assert.equal(validMessages(tooMany), false);
});

test("task type accepts bounded identifiers only", () => {
  assert.equal(validTaskType("commerce.sync:run_1"), true);
  assert.equal(validTaskType("a"), false);
  assert.equal(validTaskType("has space"), false);
  assert.equal(validTaskType("x".repeat(81)), false);
  assert.equal(validTaskType(null), false);
});

test("payload must be a bounded object", () => {
  assert.equal(validPayload({ ok: true }), true);
  assert.equal(validPayload({}), true);
  assert.equal(validPayload([]), false);
  assert.equal(validPayload(null), false);
  assert.equal(validPayload("x"), false);
  const huge = { data: "x".repeat(MAX_PAYLOAD_BYTES) };
  assert.equal(validPayload(huge), false);
});

test("idempotency key is optional but bounded when present", () => {
  assert.equal(validIdempotencyKey(null), true);
  assert.equal(validIdempotencyKey("key-1"), true);
  assert.equal(validIdempotencyKey(""), false);
  assert.equal(validIdempotencyKey("x".repeat(129)), false);
  assert.equal(validIdempotencyKey(42), false);
});
