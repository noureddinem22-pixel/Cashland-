// Request/response adapters for providers whose API is not OpenAI-compatible.
//
// Each adapter is a pair of pure functions (build the request, read the answer),
// so the wire contract can be tested exactly against a documented shape without
// a key, a network call or a token spent. The transport is injected.
//
// A provider is only routable when its adapter exists AND a probe passed; the
// registry decides that, this module only knows how to talk.

export const ADAPTER_SHAPES = Object.freeze({
  openai_compatible: "openai_compatible",
  anthropic_messages: "anthropic_messages",
  cohere_chat: "cohere_chat",
  google_gemini: "google_gemini",
});

const ANTHROPIC_VERSION = "2023-06-01";
const DEFAULT_MAX_TOKENS = 1024;

/**
 * Anthropic Messages API: /v1/messages, system prompt is a top-level field, and
 * messages must alternate user/assistant.
 */
export function buildAnthropicRequest({ provider, model, messages, maxTokens }) {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");
  const conversation = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.content,
    }));

  return {
    url: `${provider.baseUrl}/messages`,
    headers: {
      "x-api-key": "<injected>",
      "anthropic-version": ANTHROPIC_VERSION,
      "Content-Type": "application/json",
    },
    body: {
      model: model || provider.knownModels[0],
      max_tokens: Number.isFinite(maxTokens) ? maxTokens : DEFAULT_MAX_TOKENS,
      ...(system ? { system } : {}),
      messages: conversation,
    },
  };
}

export function readAnthropicResponse(payload) {
  const blocks = Array.isArray(payload?.content) ? payload.content : [];
  const text = blocks
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n")
    .trim();
  return {
    text,
    tokensIn: integerOr(payload?.usage?.input_tokens),
    tokensOut: integerOr(payload?.usage?.output_tokens),
    model: typeof payload?.model === "string" ? payload.model : null,
    stopReason: typeof payload?.stop_reason === "string" ? payload.stop_reason : null,
  };
}

/**
 * Cohere Chat API: /v1/chat with a `message` field; the answer comes back in
 * `text`, and generation stats carry the token counts.
 */
export function buildCohereRequest({ provider, model, messages, maxTokens }) {
  const conversation = messages.slice(0, -1).map((message) => ({
    role: message.role === "assistant" ? "CHATBOT" : "USER",
    message: message.content,
  }));
  const last = messages.at(-1);

  return {
    url: `${provider.baseUrl}/chat`,
    headers: { Authorization: "<injected>", "Content-Type": "application/json" },
    body: {
      model: model || provider.knownModels[0],
      message: last ? last.content : "",
      ...(conversation.length ? { chat_history: conversation } : {}),
      ...(Number.isFinite(maxTokens) ? { max_tokens: maxTokens } : {}),
    },
  };
}

export function readCohereResponse(payload) {
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  const stats = payload?.meta?.tokens || payload?.meta?.billed_units || {};
  return {
    text,
    tokensIn: integerOr(stats.input_tokens),
    tokensOut: integerOr(stats.output_tokens),
    model: typeof payload?.meta?.model === "string" ? payload.meta.model : null,
    stopReason: null,
  };
}

/**
 * Google Gemini uses the OpenAI-compatible surface already used by
 * lib/ai/gateway.js, so no separate body builder is needed there.
 */
export function buildGoogleRequest({ provider, model, messages, maxTokens }) {
  return {
    url: `${provider.baseUrl}/chat/completions`,
    headers: { Authorization: "<injected>", "Content-Type": "application/json" },
    body: {
      model: model || provider.knownModels[0],
      messages: messages.map((message) => ({
        role: message.role === "assistant" ? "assistant" : "user",
        content: message.content,
      })),
      ...(Number.isFinite(maxTokens) ? { max_tokens: maxTokens } : {}),
    },
  };
}

export function readOpenAiStyleResponse(payload) {
  const choice = Array.isArray(payload?.choices) ? payload.choices[0] : null;
  const content = choice?.message?.content;
  return {
    text: typeof content === "string" ? content.trim() : "",
    tokensIn: integerOr(payload?.usage?.prompt_tokens),
    tokensOut: integerOr(payload?.usage?.completion_tokens),
    model: typeof payload?.model === "string" ? payload.model : null,
    stopReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : null,
  };
}

const ADAPTERS = Object.freeze({
  [ADAPTER_SHAPES.anthropic_messages]: {
    build: buildAnthropicRequest,
    read: readAnthropicResponse,
  },
  [ADAPTER_SHAPES.cohere_chat]: { build: buildCohereRequest, read: readCohereResponse },
  [ADAPTER_SHAPES.google_gemini]: {
    build: buildGoogleRequest,
    read: readOpenAiStyleResponse,
  },
  [ADAPTER_SHAPES.openai_compatible]: {
    build: buildGoogleRequest,
    read: readOpenAiStyleResponse,
  },
});

/**
 * Whether a caller exists for this shape. Bedrock (SigV4) and Cloudflare
 * (account-scoped) have no entry on purpose: no adapter, no routing.
 */
export function hasAdapter(shape) {
  return Object.hasOwn(ADAPTERS, shape);
}

export function adapterFor(shape) {
  return ADAPTERS[shape] || null;
}

/**
 * Normalise a chat completion across shapes. Throws nothing: an unreadable
 * answer is reported so the orchestrator can fail that provider alone.
 */
export function readCompletion(shape, payload) {
  const adapter = adapterFor(shape);
  if (!adapter)
    return { text: "", tokensIn: 0, tokensOut: 0, model: null, stopReason: null };
  return adapter.read(payload);
}

export function buildCompletionRequest(shape, args) {
  const adapter = adapterFor(shape);
  if (!adapter) return null;
  return adapter.build(args);
}

function integerOr(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}
