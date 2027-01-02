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

const GOOGLE_ENV = {
  AI_GATEWAY_GOOGLE_API_KEY: "google-key",
  AI_GATEWAY_GOOGLE_MODEL: "gemini-test",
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
  assert.deepEqual(base.order, [
    "google",
    "cloudflare-worker",
    "openai-compatible",
  ]);
  const worker = base.providers.find((provider) => provider.name === "cloudflare-worker");
  assert.equal(worker.configured, true);
  const openai = base.providers.find((provider) => provider.name === "openai-compatible");
  assert.equal(openai.configured, false);
  const google = base.providers.find((provider) => provider.name === "google");
  assert.equal(google.configured, false);
  assert.equal(JSON.stringify(base).includes("test-key"), false);

  const withFallback = checkGateway(OPENAI_ENV);
  assert.equal(
    withFallback.providers.find((provider) => provider.name === "openai-compatible")
      .configured,
    true,
  );

  const withGoogle = checkGateway(GOOGLE_ENV);
  assert.equal(
    withGoogle.providers.find((provider) => provider.name === "google").configured,
    true,
  );
  assert.equal(JSON.stringify(withGoogle).includes("google-key"), false);
});

test("resolveGatewayProviders honours AI_GATEWAY_ORDER", () => {
  const providers = resolveGatewayProviders({
    ...OPENAI_ENV,
    AI_GATEWAY_ORDER: "openai-compatible,cloudflare-worker",
  });
  assert.equal(providers[0].name, "openai-compatible");
  assert.equal(providers[1].name, "cloudflare-worker");
  assert.equal(providers[2].name, "google");
});

test("a configured Google key is preferred and uses Gemini's OpenAI endpoint", async () => {
  const calls = [];
  const result = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: GOOGLE_ENV,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse({
        id: "gemini-1",
        choices: [{ message: { content: "Réponse Gemini" } }],
      });
    },
  });

  assert.equal(result.provider, "google");
  assert.equal(result.reply, "Réponse Gemini");
  assert.equal(result.requestId, "gemini-1");
  assert.equal(result.attempts.length, 1);
  assert.equal(
    calls[0].url,
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  );
  assert.equal(calls[0].init.headers.authorization, "Bearer google-key");
  assert.equal(JSON.parse(calls[0].init.body).model, "gemini-test");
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
        providers: [resolveGatewayProviders({}).find((p) => p.name === "cloudflare-worker")],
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
    providers: [resolveGatewayProviders({}).find((p) => p.name === "cloudflare-worker")],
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
        providers: [resolveGatewayProviders({}).find((p) => p.name === "cloudflare-worker")],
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

test("Gemini gets room to think and a low reasoning effort", async () => {
  const calls = [];
  await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: GOOGLE_ENV,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse({ choices: [{ message: { content: "ok" } }] });
    },
  });

  const body = JSON.parse(calls[0].init.body);
  // 512 tokens are eaten by hidden thinking: no visible answer would come back.
  assert.ok(body.max_tokens >= 2048, `max_tokens=${body.max_tokens}`);
  assert.equal(body.reasoning_effort, "low");
});

test("a thinking model that runs out of budget is retried once, then answered", async () => {
  const bodies = [];
  const result = await completeChat({
    messages: [{ role: "user", content: "Explique le plan Pro" }],
    env: GOOGLE_ENV,
    fetchImpl: async (url, init) => {
      bodies.push(JSON.parse(init.body));
      if (bodies.length === 1) {
        // What Gemini returns when the budget dies during reasoning.
        return jsonResponse({
          choices: [{ message: { content: "" }, finish_reason: "length" }],
        });
      }
      return jsonResponse({ choices: [{ message: { content: "Réponse" } }] });
    },
  });

  assert.equal(result.reply, "Réponse");
  assert.equal(bodies.length, 2);
  assert.ok(bodies[1].max_tokens > bodies[0].max_tokens);
});

test("a truncated reply keeps its own code instead of looking invalid", async () => {
  const error = await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: GOOGLE_ENV,
    providers: resolveGatewayProviders(GOOGLE_ENV).filter(
      (provider) => provider.name === "google",
    ),
    fetchImpl: async () =>
      jsonResponse({
        choices: [{ message: { content: null }, finish_reason: "length" }],
      }),
  }).then(
    () => null,
    (failure) => failure,
  );

  assert.equal(error.code, "ALL_PROVIDERS_FAILED");
  assert.deepEqual(
    error.details.attempts.map((attempt) => attempt.code),
    ["TRUNCATED_REPLY"],
  );
  assert.equal(error.details.attempts[0].provider, "google");
});

test("no provider ever borrows another provider's key", async () => {
  const calls = [];
  // A Google provider forced in without its own key must not carry the OpenAI
  // key to Google's host: that would leak one provider's secret to another.
  const providers = [
    {
      name: "google",
      kind: "openai-compatible",
      configured: true,
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "gemini-test",
      apiKey: "",
    },
  ];
  await completeChat({
    messages: [{ role: "user", content: "Bonjour" }],
    env: OPENAI_ENV,
    providers,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), headers: init.headers });
      return jsonResponse({ choices: [{ message: { content: "ok" } }] });
    },
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.authorization, undefined);
  assert.equal(JSON.stringify(calls[0].headers).includes("test-key"), false);
});
