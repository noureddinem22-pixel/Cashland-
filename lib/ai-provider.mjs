export const DEFAULT_WORKER =
  "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function resolveChatProvider(env = process.env) {
  const baseUrl = clean(env.AI_BASE_URL).replace(/\/+$/, "");
  const apiKey = clean(env.AI_API_KEY);
  const model = clean(env.AI_MODEL);

  if (baseUrl && apiKey && model) {
    return { kind: "openai", baseUrl, apiKey, model };
  }

  return { kind: "worker", url: clean(env.DAHKA_WORKER_URL) || DEFAULT_WORKER };
}

export async function requestChat({ provider, message, timeoutMs = 25_000, fetchImpl = fetch }) {
  if (provider.kind === "openai") {
    const response = await fetchImpl(`${provider.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        authorization: `Bearer ${provider.apiKey}`
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: "user", content: message }],
        temperature: 0.2
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs)
    });
    const data = await response.json().catch(() => ({}));
    const reply = data?.choices?.[0]?.message?.content;
    return {
      ok: response.ok,
      status: response.status,
      data: {
        reply: typeof reply === "string" ? reply : undefined,
        error: data?.error?.code || data?.error?.message,
        requestId: typeof data?.id === "string" ? data.id : undefined
      }
    };
  }

  const response = await fetchImpl(`${provider.url}/api/chat`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      origin: provider.url
    },
    body: JSON.stringify({ message }),
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs)
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}
