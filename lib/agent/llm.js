import { redactSecrets } from "./guardrails.js";

export class LlmError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "LlmError";
    this.code = code;
  }
}

export function createLlmClient({
  baseUrl = "https://api.openai.com/v1",
  apiKey,
  model,
  timeoutMs = 30000,
  fetchImpl = globalThis.fetch,
} = {}) {
  const configured = Boolean(baseUrl && apiKey && model && fetchImpl);

  async function complete({ messages, temperature = 0.2, maxTokens = 1200 } = {}) {
    if (!configured) {
      throw new LlmError(
        "LLM_NOT_CONFIGURED",
        "Set AGENT_LLM_BASE_URL, AGENT_LLM_API_KEY and AGENT_LLM_MODEL.",
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new LlmError(
          "LLM_HTTP_ERROR",
          `LLM HTTP ${response.status}: ${redactSecrets(body).slice(0, 300)}`,
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new LlmError("LLM_INVALID_RESPONSE", "LLM returned no text content.");
      }

      return { content, usage: data.usage ?? null };
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new LlmError("LLM_TIMEOUT", `LLM timed out after ${timeoutMs} ms.`);
      }
      if (error instanceof LlmError) throw error;
      throw new LlmError(
        "LLM_NETWORK_ERROR",
        `LLM request failed: ${redactSecrets(error?.message ?? "unknown")}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    complete,
    isConfigured: () => configured,
    model: model ?? null,
  };
}

export function createLlmClientFromEnv(env = process.env) {
  return createLlmClient({
    baseUrl: env.AGENT_LLM_BASE_URL || "https://api.openai.com/v1",
    apiKey: env.AGENT_LLM_API_KEY,
    model: env.AGENT_LLM_MODEL,
    timeoutMs: Number(env.AGENT_LLM_TIMEOUT_MS || 30000),
  });
}
