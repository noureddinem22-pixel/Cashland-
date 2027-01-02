import test from "node:test";
import assert from "node:assert/strict";
import { runAiInference, AI_MODEL, AI_FALLBACK_MODELS } from "../workers/dahka-chatbot-ai-live/ai-runtime.js";

test("uses the primary model and documented common parameters", async () => {
  const calls = [];
  const result = await runAiInference({
    async run(model, options) {
      calls.push({ model, options });
      return { response: "Bonjour" };
    },
  }, [{ role: "user", content: "Salut" }], { error() {} });

  assert.equal(result.reply, "Bonjour");
  assert.equal(result.model, AI_MODEL);
  assert.equal(result.fallback, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.max_completion_tokens, 256);
  assert.equal(calls[0].options.reasoning_effort, "low");
  assert.deepEqual(calls[0].options.chat_template_kwargs, { enable_thinking: false });
});

test("falls back on model capacity failures and records the selected model", async () => {
  const calls = [];
  const logs = [];
  const result = await runAiInference({
    async run(model) {
      calls.push(model);
      if (model === AI_MODEL) {
        throw Object.assign(new Error("capacity"), { internalCode: 3040, httpCode: 429 });
      }
      return { response: "Réponse de secours" };
    },
  }, [{ role: "user", content: "Salut" }], {
    error(line) { logs.push(JSON.parse(line)); },
  });

  assert.equal(result.reply, "Réponse de secours");
  assert.equal(result.model, AI_FALLBACK_MODELS[0]);
  assert.equal(result.fallback, true);
  assert.deepEqual(calls, [AI_MODEL, AI_FALLBACK_MODELS[0]]);
  assert.equal(logs[0].internalCode, 3040);
});

test("classifies capacity codes embedded in SDK error messages", async () => {
  const calls = [];
  const result = await runAiInference({
    async run(model) {
      calls.push(model);
      if (model === AI_MODEL) {
        throw Object.assign(new Error("AiError: 3040: Capacity temporarily exceeded"), {
          internalCode: null,
          httpCode: null,
          code: null,
        });
      }
      return { response: "Recovered" };
    },
  }, [{ role: "user", content: "Salut" }], { error() {} });
  assert.equal(result.reply, "Recovered");
  assert.equal(result.fallback, true);
  assert.equal(calls.length, 2);
});

test("does not retry account-wide quota exhaustion", async () => {
  const calls = [];
  await assert.rejects(() => runAiInference({
    async run(model) {
      calls.push(model);
      throw Object.assign(new Error("daily quota"), { internalCode: 3036, httpCode: 429 });
    },
  }, [{ role: "user", content: "Salut" }], { error() {} }));

  assert.deepEqual(calls, [AI_MODEL]);
});

test("does not retry account-wide daily quota exhaustion code 4006", async () => {
  const calls = [];
  await assert.rejects(() => runAiInference({
    async run(model) {
      calls.push(model);
      throw Object.assign(new Error("AiError: 4006: Daily neuron quota exceeded"), {
        internalCode: null,
        httpCode: 429,
        code: null,
      });
    },
  }, [{ role: "user", content: "Salut" }], { error() {} }));

  assert.deepEqual(calls, [AI_MODEL]);
});

test("does not return an empty model response", async () => {
  const calls = [];
  await assert.rejects(() => runAiInference({
    async run(model) {
      calls.push(model);
      return {};
    },
  }, [{ role: "user", content: "Salut" }], { error() {} }));
  assert.equal(calls.length, 1);
});
