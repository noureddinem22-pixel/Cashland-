import { getWorkerConfig } from "../config.js";

export class GatewayError extends Error {
  constructor(code, status = 503, details = {}) {
    super(code);
    this.name = "GatewayError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const ROLES = new Set(["user", "assistant"]);
const MAX_TOKENS_CEILING = 8192;
const TRUNCATED_REPLY_RETRIES = 1;

function positiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
const DEFAULT_ORDER = "google,cloudflare-worker,openai-compatible";
const MAX_FORWARD_CHARS = 1100;
const DEFAULT_GOOGLE_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_GOOGLE_MODEL = "gemini-2.5-pro";

export function normalizeMessages(
  messages,
  { max = 20, maxChars = 4000, window = 8 } = {},
) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new GatewayError("INVALID_MESSAGES", 400);
  }
  if (messages.length > max) {
    throw new GatewayError("INVALID_MESSAGES", 400);
  }
  const cleaned = [];
  for (const message of messages) {
    if (!message || !ROLES.has(message.role) || typeof message.content !== "string") {
      throw new GatewayError("INVALID_MESSAGES", 400);
    }
    const content = message.content.trim();
    if (!content || content.length > maxChars) {
      throw new GatewayError("INVALID_MESSAGES", 400);
    }
    cleaned.push({ role: message.role, content });
  }
  return cleaned.slice(-window);
}

export function resolveGatewayProviders(env = process.env) {
  const worker = getWorkerConfig(env);
  const openaiBase = String(env.AI_GATEWAY_OPENAI_BASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const openaiKey = String(env.AI_GATEWAY_OPENAI_API_KEY || "").trim();
  const openaiModel = String(env.AI_GATEWAY_OPENAI_MODEL || "").trim();

  // Gemini exposes an OpenAI-compatible endpoint, so it reuses the same caller.
  const googleBase =
    String(env.AI_GATEWAY_GOOGLE_BASE_URL || DEFAULT_GOOGLE_BASE_URL)
      .trim()
      .replace(/\/+$/, "");
  const googleKey = String(env.AI_GATEWAY_GOOGLE_API_KEY || "").trim();
  const googleModel = String(
    env.AI_GATEWAY_GOOGLE_MODEL || DEFAULT_GOOGLE_MODEL,
  ).trim();

  const known = {
    google: {
      name: "google",
      kind: "openai-compatible",
      configured: Boolean(googleKey && googleModel),
      baseUrl: googleBase,
      model: googleModel,
      apiKey: googleKey,
      // Gemini 2.5+ spends output tokens on hidden thinking before writing any
      // text: with a 512-token budget the answer arrives empty with
      // finish_reason "length", which looks like a broken model. One word of
      // reasoning effort and a floor keep room for the visible answer.
      reasoningEffort:
        String(env.AI_GATEWAY_GOOGLE_REASONING_EFFORT ?? "low").trim() || "low",
      minOutputTokens: positiveInt(env.AI_GATEWAY_GOOGLE_MIN_OUTPUT_TOKENS, 2048),
    },
    "cloudflare-worker": {
      name: "cloudflare-worker",
      kind: "cloudflare-worker",
      configured: Boolean(worker.url),
      baseUrl: worker.url,
    },
    "openai-compatible": {
      name: "openai-compatible",
      kind: "openai-compatible",
      configured: Boolean(openaiBase && openaiKey && openaiModel),
      baseUrl: openaiBase,
      model: openaiModel,
      apiKey: openaiKey,
    },
  };

  const requested = String(env.AI_GATEWAY_ORDER || DEFAULT_ORDER)
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const ordered = [];
  for (const name of requested) {
    if (known[name] && !ordered.includes(known[name])) ordered.push(known[name]);
  }
  for (const provider of Object.values(known)) {
    if (!ordered.includes(provider)) ordered.push(provider);
  }
  return ordered;
}

export function checkGateway(env = process.env) {
  const providers = resolveGatewayProviders(env);
  return {
    configured: providers.some((provider) => provider.configured),
    order: providers.map((provider) => provider.name),
    providers: providers.map((provider) => ({
      name: provider.name,
      kind: provider.kind,
      configured: provider.configured,
    })),
  };
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function callCloudflareWorker(provider, context) {
  const message = context.messages
    .map((item) => (item.role === "user" ? "Utilisateur" : "DAHKA") + ": " + item.content)
    .join("\n")
    .slice(-MAX_FORWARD_CHARS);
  const endpoint = new URL("/api/chat", provider.baseUrl);
  const response = await context.fetchImpl(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message }),
    cache: "no-store",
    signal: AbortSignal.timeout(context.timeoutMs),
  });
  const data = await readJson(response);
  if (!response.ok) {
    throw new GatewayError(
      response.status === 429 ? "RATE_LIMITED" : "UPSTREAM_ERROR",
      response.status,
      { provider: provider.name },
    );
  }
  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new GatewayError("INVALID_PROVIDER_RESPONSE", 502, {
      provider: provider.name,
    });
  }
  return {
    reply: data.reply,
    degraded: data.degraded === true || data.mode === "local",
    requestId: typeof data.requestId === "string" ? data.requestId : null,
  };
}

async function callOpenAiCompatible(provider, context) {
  const endpoint = `${provider.baseUrl}/chat/completions`;
  const headers = { "content-type": "application/json" };
  // Only this provider's own key is ever sent: borrowing another provider's key
  // would hand it to a third-party host.
  if (provider.apiKey) headers.authorization = `Bearer ${provider.apiKey}`;

  let maxTokens = Math.max(
    context.maxTokens,
    positiveInt(provider.minOutputTokens, 0),
  );

  for (let attempt = 0; ; attempt += 1) {
    const body = {
      model: provider.model,
      messages: context.messages,
      temperature: context.temperature,
      max_tokens: maxTokens,
    };
    if (provider.reasoningEffort) body.reasoning_effort = provider.reasoningEffort;

    const response = await context.fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(context.timeoutMs),
    });
    const data = await readJson(response);
    if (!response.ok) {
      throw new GatewayError(
        response.status === 429 ? "RATE_LIMITED" : "UPSTREAM_ERROR",
        response.status,
        { provider: provider.name },
      );
    }

    const choice = data?.choices?.[0];
    const reply = choice?.message?.content;
    if (typeof reply === "string" && reply.trim()) {
      return {
        reply,
        degraded: false,
        requestId: typeof data.id === "string" ? data.id : null,
      };
    }

    // finish_reason "length" with no text means the budget ran out while the
    // model was still thinking. That is not an invalid answer: give it room,
    // once, then say so with its own code.
    const truncated = choice?.finish_reason === "length";
    if (truncated && attempt < TRUNCATED_REPLY_RETRIES && maxTokens < MAX_TOKENS_CEILING) {
      maxTokens = Math.min(maxTokens * 2, MAX_TOKENS_CEILING);
      continue;
    }
    throw new GatewayError(
      truncated ? "TRUNCATED_REPLY" : "INVALID_PROVIDER_RESPONSE",
      502,
      { provider: provider.name, maxTokens },
    );
  }
}

const CALLERS = {
  "cloudflare-worker": callCloudflareWorker,
  "openai-compatible": callOpenAiCompatible,
};

function toGatewayError(error, provider) {
  if (error instanceof GatewayError) return error;
  return new GatewayError("PROVIDER_UNAVAILABLE", 503, {
    provider: provider.name,
    reason:
      error?.name === "AbortError" || error?.name === "TimeoutError"
        ? "TIMEOUT"
        : "NETWORK",
  });
}

export async function completeChat({
  messages,
  env = process.env,
  fetchImpl,
  timeoutMs = 25000,
  temperature = 0.2,
  maxTokens = 512,
  providers,
} = {}) {
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));
  const cleaned = normalizeMessages(messages);
  const resolved = providers || resolveGatewayProviders(env);
  const available = resolved.filter((provider) => provider.configured);
  if (available.length === 0) {
    throw new GatewayError("NO_PROVIDER_CONFIGURED", 503);
  }

  const attempts = [];
  for (const provider of available) {
    const caller = CALLERS[provider.kind];
    if (!caller) {
      attempts.push({
        provider: provider.name,
        status: "error",
        code: "UNKNOWN_PROVIDER",
      });
      continue;
    }
    try {
      const result = await caller(provider, {
        messages: cleaned,
        env,
        fetchImpl: doFetch,
        timeoutMs,
        temperature,
        maxTokens,
      });
      attempts.push({ provider: provider.name, status: "ok" });
      return {
        status: "ok",
        provider: provider.name,
        reply: result.reply,
        degraded: result.degraded,
        requestId: result.requestId,
        attempts,
      };
    } catch (error) {
      const gatewayError = toGatewayError(error, provider);
      attempts.push({
        provider: provider.name,
        status: "error",
        code: gatewayError.code,
        httpStatus: gatewayError.status || null,
      });
    }
  }

  throw new GatewayError("ALL_PROVIDERS_FAILED", 503, { attempts });
}
