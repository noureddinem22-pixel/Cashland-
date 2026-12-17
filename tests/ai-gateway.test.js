import test from "node:test";
import assert from "node:assert/strict";

import {
  checkGateway,
  completeChat,
  GatewayError,
  normalizeMessages,
  resolveGatewayProviders,
} from "../lib/ai/gateway.js";

const OPENAI_ENV = {
  AI_GATEWAY_OPENAI_BASE_URL: "https://llm.example/v1",
  AI_GATEWAY_OPENAI_API_KEY: "test-key",
  AI_GATEWAY_OPENAI_MODEL: "test-model",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("normalizeMessages trims, validates and keeps the last window", () => {
  const messages = Array.from({ length: 10 }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `  message ${index}  `,
  }));
  const cleaned = normalizeMessages(messages);
  assert.equal(cleaned.length, 8);
  assert.equal(cleaned[0].content, "message 2");
  assert.equal(cleaned[7].content, "message 9");

  assert.throws(() => normalizeMessages([]), { code: "INVALID_MESSAGES" });
  assert.throws(() => normalizeMessages([{ role: "system", content: "x" }]), {
    code: "INVALID_MESSAGES",
  });
  assert.throws(() => normalizeMessages([{ role: "user", content: "   " }]), {
    code: "INVALID_MESSAGES",
  });
  assert.throws(() => normalizeMessages([{ role: "user", content: "x".repeat(4001) }]), {
    code: "INVALID_MESSAGES",
  });
});

test("checkGateway reports configured providers without secrets", () => {
  const base = checkGateway({});
  assert.equal(base.configured, true);
  assert.equal(base.providers[0].name, "cloudflare-worker");
  assert.equal(base.providers[0].configured, true);
  assert.equal(base.providers[1].configured, false);
  assert.equal(JSON.stringify(base).includes("test-key"), false);

  const withFallback = checkGateway(OPENAI_ENV);
  assert.equal(withFallback.providers[1].configured, true);
  assert.deepEqual(withFallback.order, ["cloudflare-worker", "openai-compatible"]);
});

test("resolveGatewayProviders honours AI_GATEWAY_ORDER", () => {
  const providers = resolveGatewayProviders({
    ...OPENAI_ENV,
    AI_GATEWAY_ORDER: "openai-compatible,cloudflare-worker",
  });
  assert.equal(providers[0].name, "openai-compatible");
  assert.equal(providers[1].name, "cloudflare-worker");
});

test("completeChat calls the Cloudflare worker and returns its reply", async () => {
  const calls = [];
  const result = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: {},
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse({ reply: "Salut", requestId: "req-1" });
    },
  });

  assert.equal(result.provider, "cloudflare-worker");
  assert.equal(result.reply, "Salut");
  assert.equal(result.requestId, "req-1");
  assert.equal(result.attempts.length, 1);
  assert.match(calls[0].url, /\/api\/chat$/);
  assert.match(JSON.parse(calls[0].init.body).message, /Bonjour/);
});

test("completeChat falls back to an OpenAI-compatible provider", async () => {
  const calls = [];
  const result = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: OPENAI_ENV,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      if (String(url).endsWith("/api/chat")) return jsonResponse({}, 503);
      return jsonResponse({ id: "chat-1", choices: [{ message: { content: "Repli" } }] });
    },
  });

  assert.equal(result.provider, "openai-compatible");
  assert.equal(result.reply, "Repli");
  assert.equal(result.requestId, "chat-1");
  assert.deepEqual(
    result.attempts.map((attempt) => attempt.code),
    ["UPSTREAM_ERROR", undefined],
  );

  const fallbackCall = calls[1];
  assert.match(fallbackCall.url, /\/chat\/completions$/);
  assert.equal(fallbackCall.init.headers.authorization, "Bearer test-key");
  const body = JSON.parse(fallbackCall.init.body);
  assert.equal(body.model, "test-model");
  assert.equal(body.messages[0].content, "Bonjour");
});

test("completeChat reports rate limits and upstream failures", async () => {
  await assert.rejects(
    () =>
      completeChat({
        messages: [{ role: "user", content: "Bonjour" }],
        env: OPENAI_ENV,
        fetchImpl: async () => jsonResponse({}, 429),
      }),
    (error) => {
      assert.ok(error instanceof GatewayError);
      assert.equal(error.code, "ALL_PROVIDERS_FAILED");
      assert.deepEqual(
        error.details.attempts.map((attempt) => attempt.code),
        ["RATE_LIMITED", "RATE_LIMITED"],
      );
      return true;
    },
  );
});

test("completeChat classifies network and timeout failures", async () => {
  await assert.rejects(
    () =>
      completeChat({
        messages: [{ role: "user", content: "Bonjour" }],
        env: {},
        providers: [resolveGatewayProviders({})[0]],
        fetchImpl: async () => {
          throw new TypeError("fetch failed");
        },
      }),
    (error) => {
      assert.equal(error.code, "ALL_PROVIDERS_FAILED");
      assert.equal(error.details.attempts[0].code, "PROVIDER_UNAVAILABLE");
      return true;
    },
  );

  const timeout = Object.assign(new Error("timeout"), { name: "TimeoutError" });
  const result = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: {},
    providers: [resolveGatewayProviders({})[0]],
    fetchImpl: async () => {
      throw timeout;
    },
  }).catch((error) => error);
  assert.equal(result.code, "ALL_PROVIDERS_FAILED");
});

test("completeChat rejects invalid provider responses", async () => {
  await assert.rejects(
    () =>
      completeChat({
        messages: [{ role: "user", content: "Bonjour" }],
        env: {},
        providers: [resolveGatewayProviders({})[0]],
        fetchImpl: async () => jsonResponse({}),
      }),
    (error) => {
      assert.equal(error.code, "ALL_PROVIDERS_FAILED");
      assert.equal(error.details.attempts[0].code, "INVALID_PROVIDER_RESPONSE");
      return true;
    },
  );
});

test("completeChat fails closed without any provider", async () => {
  await assert.rejects(
    () =>
      completeChat({
        messages: [{ role: "user", content: "Bonjour" }],
        env: {},
        providers: [],
      }),
    { code: "NO_PROVIDER_CONFIGURED" },
  );
});

test("gateway errors never expose provider secrets", async () => {
  const error = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: OPENAI_ENV,
    fetchImpl: async () => jsonResponse({}, 500),
  }).catch((caught) => caught);

  assert.equal(error.code, "ALL_PROVIDERS_FAILED");
  assert.equal(JSON.stringify(error).includes("test-key"), false);
  assert.equal(JSON.stringify(error.details).includes("test-key"), false);
});
