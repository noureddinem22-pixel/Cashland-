import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ADAPTER_SHAPES,
  adapterFor,
  buildAnthropicRequest,
  buildCohereRequest,
  buildCompletionRequest,
  hasAdapter,
  readAnthropicResponse,
  readCohereResponse,
  readCompletion,
  readOpenAiStyleResponse,
} from "../lib/ai/providers/adapters.js";
import { getProvider } from "../lib/ai/providers/catalog.js";
import { callerShapeFor, hasCaller, resolveProviderState } from "../lib/ai/providers/status.js";

const anthropic = getProvider("anthropic");
const cohere = getProvider("cohere");

test("only shapes with a written adapter are routable", () => {
  assert.equal(hasAdapter(ADAPTER_SHAPES.anthropic_messages), true);
  assert.equal(hasAdapter(ADAPTER_SHAPES.cohere_chat), true);
  assert.equal(hasAdapter(ADAPTER_SHAPES.openai_compatible), true);
  assert.equal(hasAdapter(ADAPTER_SHAPES.google_gemini), true);
  // Never written: SigV4 signing and the account-scoped Cloudflare surface.
  assert.equal(hasAdapter("aws_sigv4"), false);
  assert.equal(hasAdapter("cloudflare_ai"), false);
  assert.equal(adapterFor("aws_sigv4"), null);
  assert.equal(buildCompletionRequest("aws_sigv4", {}), null);
});

test("caller shape is derived from the provider kind, not guessed", () => {
  assert.equal(callerShapeFor(anthropic), "anthropic_messages");
  assert.equal(callerShapeFor(cohere), "cohere_chat");
  assert.equal(callerShapeFor(getProvider("google")), "google_gemini");
  assert.equal(callerShapeFor(getProvider("bedrock")), "aws_sigv4");
  assert.equal(callerShapeFor(getProvider("cloudflare-workers-ai")), "cloudflare_ai");
  assert.equal(callerShapeFor(getProvider("openai")), "openai_compatible");
});

test("a probed provider is routable only when its adapter exists", () => {
  const probe = { code: "PROVIDER_OK", ok: true, models: ["m"] };
  const anth = resolveProviderState(anthropic, { env: { ANTHROPIC_API_KEY: "k" }, probe });
  assert.equal(anth.canInfer, true);

  const bedrock = resolveProviderState(getProvider("bedrock"), {
    env: { AWS_ACCESS_KEY_ID: "k" },
    probe,
  });
  assert.equal(bedrock.canInfer, false);
});

test("the Anthropic request uses the documented Messages shape", () => {
  const request = buildAnthropicRequest({
    provider: anthropic,
    model: "claude-sonnet-4",
    messages: [
      { role: "system", content: "Tu es concis." },
      { role: "user", content: "Bonjour" },
      { role: "assistant", content: "Salut" },
      { role: "user", content: "Continue" },
    ],
    maxTokens: 256,
  });
  assert.match(request.url, /\/messages$/);
  assert.equal(request.body.model, "claude-sonnet-4");
  assert.equal(request.body.max_tokens, 256);
  // The system prompt is a top-level field, never a message.
  assert.equal(request.body.system, "Tu es concis.");
  assert.deepEqual(request.body.messages, [
    { role: "user", content: "Bonjour" },
    { role: "assistant", content: "Salut" },
    { role: "user", content: "Continue" },
  ]);
  assert.equal(request.headers["anthropic-version"], "2023-06-01");
  assert.ok(request.headers["x-api-key"]);
});

test("the Anthropic request omits system when there is none and defaults max_tokens", () => {
  const request = buildAnthropicRequest({
    provider: anthropic,
    model: "claude-sonnet-4",
    messages: [{ role: "user", content: "hi" }],
  });
  assert.equal("system" in request.body, false);
  assert.equal(request.body.max_tokens, 1024);
});

test("the Anthropic answer keeps only text blocks and its real token counts", () => {
  const answer = readAnthropicResponse({
    model: "claude-sonnet-4",
    stop_reason: "end_turn",
    content: [
      { type: "text", text: "Bonjour" },
      { type: "tool_use", id: "t1" },
      { type: "text", text: " monde" },
    ],
    usage: { input_tokens: 12, output_tokens: 7 },
  });
  assert.equal(answer.text, "Bonjour\n monde");
  assert.equal(answer.tokensIn, 12);
  assert.equal(answer.tokensOut, 7);
  assert.equal(answer.stopReason, "end_turn");
});

test("an unreadable Anthropic answer yields empty text instead of throwing", () => {
  for (const payload of [null, {}, { content: "nope" }, { content: [] }]) {
    const answer = readAnthropicResponse(payload);
    assert.equal(answer.text, "");
    assert.equal(answer.tokensIn, 0);
  }
});

test("the Cohere request uses the documented chat shape", () => {
  const request = buildCohereRequest({
    provider: cohere,
    model: "command-r",
    messages: [
      { role: "user", content: "Bonjour" },
      { role: "assistant", content: "Salut" },
      { role: "user", content: "Encore" },
    ],
    maxTokens: 100,
  });
  assert.match(request.url, /\/chat$/);
  assert.equal(request.body.message, "Encore");
  assert.equal(request.body.model, "command-r");
  assert.equal(request.body.max_tokens, 100);
  assert.deepEqual(request.body.chat_history, [
    { role: "USER", message: "Bonjour" },
    { role: "CHATBOT", message: "Salut" },
  ]);
});

test("a single-message Cohere request sends no empty chat history", () => {
  const request = buildCohereRequest({
    provider: cohere,
    model: "command-r",
    messages: [{ role: "user", content: "hi" }],
  });
  assert.equal("chat_history" in request.body, false);
});

test("the Cohere answer reads text and billed units", () => {
  const answer = readCohereResponse({
    text: "Voici la réponse",
    meta: { tokens: { input_tokens: 9, output_tokens: 4 }, model: "command-r" },
  });
  assert.equal(answer.text, "Voici la réponse");
  assert.equal(answer.tokensIn, 9);
  assert.equal(answer.tokensOut, 4);
  assert.equal(answer.model, "command-r");
});

test("the OpenAI-style answer reads choices and usage", () => {
  const answer = readOpenAiStyleResponse({
    model: "gpt-4o",
    choices: [{ message: { content: " hello " }, finish_reason: "stop" }],
    usage: { prompt_tokens: 3, completion_tokens: 2 },
  });
  assert.equal(answer.text, "hello");
  assert.equal(answer.tokensIn, 3);
  assert.equal(answer.tokensOut, 2);
  assert.equal(answer.stopReason, "stop");
});

test("dispatch goes to the adapter of the requested shape", () => {
  const anthropicAnswer = readCompletion(ADAPTER_SHAPES.anthropic_messages, {
    content: [{ type: "text", text: "a" }],
    usage: { input_tokens: 1, output_tokens: 1 },
  });
  assert.equal(anthropicAnswer.text, "a");

  const cohereAnswer = readCompletion(ADAPTER_SHAPES.cohere_chat, { text: "b" });
  assert.equal(cohereAnswer.text, "b");

  // An unknown shape returns an empty answer rather than a wrong one.
  assert.equal(readCompletion("aws_sigv4", { choices: [{ message: { content: "x" } }] }).text, "");
});

test("adapters never carry a real credential in the built request", () => {
  const request = buildAnthropicRequest({
    provider: anthropic,
    model: "claude-sonnet-4",
    messages: [{ role: "user", content: "hi" }],
  });
  // The key is injected by the transport, not baked into the adapter output.
  assert.equal(request.headers["x-api-key"], "<injected>");
});

test("adapter output is deterministic", () => {
  const args = {
    provider: anthropic,
    model: "claude-sonnet-4",
    messages: [{ role: "user", content: "hi" }],
  };
  assert.deepEqual(buildAnthropicRequest(args), buildAnthropicRequest(args));
  assert.deepEqual(
    readAnthropicResponse({ content: [{ type: "text", text: "x" }] }),
    readAnthropicResponse({ content: [{ type: "text", text: "x" }] }),
  );
});

test("hasCaller agrees with the adapter registry", () => {
  for (const id of ["openai", "anthropic", "cohere", "google", "bedrock", "cloudflare-workers-ai"]) {
    const provider = getProvider(id);
    assert.equal(hasCaller(provider), hasAdapter(callerShapeFor(provider)), id);
  }
});
