import test from "node:test";
import assert from "node:assert/strict";
import { handleInference } from "../lib/ai-core/inference.js";

const TOKEN = "test-secret-value";
const baseEnv = {
  AI_CORE_INTERNAL_TOKEN: TOKEN,
  AI_CORE_INFERENCE_ENABLED: "true",
  VERCEL_ENV: "preview",
  DAHKA_AI_WORKER_URL: "https://dahka-preview.example.workers.dev",
};
const messages = { messages: [{ role: "user", content: "Bonjour" }] };

function req(body, token = TOKEN) {
  return new Request("https://example.test/api/ai-core/inference", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function upstreamJson(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("fails closed when the internal token is not configured", async () => {
  const response = await handleInference(req(messages), {
    env: { ...baseEnv, AI_CORE_INTERNAL_TOKEN: undefined },
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "AI_CORE_AUTH_NOT_CONFIGURED");
});

test("rejects an invalid bearer token", async () => {
  const response = await handleInference(req(messages, "wrong"), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "UNAUTHORIZED");
});

test("stays disabled unless explicitly enabled", async () => {
  const response = await handleInference(req(messages), {
    env: { ...baseEnv, AI_CORE_INFERENCE_ENABLED: "false" },
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "AI_CORE_INFERENCE_DISABLED");
});

test("rejects invalid JSON and invalid messages", async () => {
  const badJson = await handleInference(req("{not json"), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(badJson.status, 400);
  assert.equal((await badJson.json()).code, "INVALID_JSON");

  const badMessages = await handleInference(req({ messages: [] }), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(badMessages.status, 400);
  assert.equal((await badMessages.json()).code, "INVALID_MESSAGES");
});

test("rejects inference request bodies larger than the configured limit", async () => {
  const oversized = req({ messages: [{ role: "user", content: "x".repeat(66 * 1024) }] });
  const response = await handleInference(oversized, {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "must not be called" }),
  });
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "PAYLOAD_TOO_LARGE");
});

test("preview fails closed without a dedicated worker", async () => {
  const response = await handleInference(req(messages), {
    env: { ...baseEnv, DAHKA_AI_WORKER_URL: undefined },
    fetchImpl: async () => upstreamJson({ reply: "x" }),
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "PREVIEW_WORKER_NOT_CONFIGURED");
});

test("returns a remote reply and forwards a bounded transcript", async () => {
  let captured;
  const response = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async (url, options) => {
      captured = { url: String(url), options };
      return upstreamJson({ reply: "Salam", requestId: "req-1" });
    },
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.provider, "cloudflare-worker");
  assert.equal(body.reply, "Salam");
  assert.equal(body.degraded, false);
  assert.equal(body.requestId, "req-1");
  assert.match(captured.url, /\/api\/chat$/);
  assert.match(JSON.parse(captured.options.body).message, /Utilisateur: Bonjour/);
});

test("marks local mode as degraded", async () => {
  const response = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "local", mode: "local" }),
  });
  assert.equal((await response.json()).degraded, true);
});

test("maps upstream failures to stable codes", async () => {
  const serverError = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ error: "boom" }, 500),
  });
  assert.equal(serverError.status, 502);
  assert.equal((await serverError.json()).code, "UPSTREAM_ERROR");

  const rateLimited = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ error: "slow down" }, 429),
  });
  assert.equal(rateLimited.status, 429);

  const invalid = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async () => upstreamJson({ reply: "   " }),
  });
  assert.equal(invalid.status, 502);
  assert.equal((await invalid.json()).code, "INVALID_PROVIDER_RESPONSE");

  const down = await handleInference(req(messages), {
    env: baseEnv,
    fetchImpl: async () => {
      throw new Error("network");
    },
  });
  assert.equal(down.status, 503);
  assert.equal((await down.json()).code, "PROVIDER_UNAVAILABLE");
});

const fallbackEnv = {
  ...baseEnv,
  AI_GATEWAY_OPENAI_BASE_URL: "https://llm.example/v1",
  AI_GATEWAY_OPENAI_API_KEY: "fallback-key",
  AI_GATEWAY_OPENAI_MODEL: "fallback-model",
};

test("falls back to an OpenAI-compatible provider when the worker fails", async () => {
  const calls = [];
  const response = await handleInference(req(messages), {
    env: fallbackEnv,
    fetchImpl: async (url) => {
      calls.push(String(url));
      if (String(url).endsWith("/api/chat")) return upstreamJson({}, 500);
      return upstreamJson({
        id: "chat-1",
        choices: [{ message: { content: "Repli" } }],
      });
    },
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.provider, "openai-compatible");
  assert.equal(body.reply, "Repli");
  assert.equal(body.fallback, true);
  assert.equal(calls.length, 2);
});

test("keeps the original error when the fallback also fails", async () => {
  const response = await handleInference(req(messages), {
    env: fallbackEnv,
    fetchImpl: async (url) => {
      if (String(url).endsWith("/api/chat")) return upstreamJson({}, 500);
      return upstreamJson({}, 503);
    },
  });

  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "UPSTREAM_ERROR");
});

test("falls back after a network failure", async () => {
  const response = await handleInference(req(messages), {
    env: fallbackEnv,
    fetchImpl: async (url) => {
      if (String(url).endsWith("/api/chat")) throw new Error("network");
      return upstreamJson({ choices: [{ message: { content: "Repli réseau" } }] });
    },
  });

  assert.equal(response.status, 200);
  assert.equal((await response.json()).provider, "openai-compatible");
});
