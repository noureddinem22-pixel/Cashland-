import assert from "node:assert/strict";
import test from "node:test";
import { chatFallback, fallbackProviders } from "../lib/ai/chat-fallback.js";
import { POST } from "../app/api/chat/route.js";

const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };
const GOOGLE_ENV = {
  AI_GATEWAY_GOOGLE_API_KEY: "test-key",
  AI_GATEWAY_GOOGLE_MODEL: "gemini-test",
};
const messages = [{ role: "user", content: "Bonjour" }];

function jsonReq(value) {
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}

function googleReply(text) {
  return Response.json({ choices: [{ message: { content: text } }] });
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = { ...originalEnv };
});

test("the worker is never proposed as its own fallback", () => {
  const names = fallbackProviders(GOOGLE_ENV).map((provider) => provider.name);
  assert.deepEqual(names, ["google"]);
});

test("no configured provider means no fallback at all", async () => {
  assert.equal(fallbackProviders({}).length, 0);
  assert.equal(await chatFallback({ messages, env: {} }), null);
});

test("a configured provider answers when the worker is down", async () => {
  globalThis.fetch = async () => googleReply("Bonjour, je suis là.");
  const result = await chatFallback({ messages, env: GOOGLE_ENV });
  assert.equal(result.reply, "Bonjour, je suis là.");
  assert.equal(result.provider, "google");
});

test("a failing fallback returns null instead of throwing", async () => {
  globalThis.fetch = async () => Response.json({ error: "boom" }, { status: 500 });
  assert.equal(await chatFallback({ messages, env: GOOGLE_ENV }), null);
});

test("the chat route serves the fallback reply and flags the degradation", async () => {
  process.env = { ...originalEnv, ...GOOGLE_ENV };
  globalThis.fetch = async (url) =>
    String(url).includes("/api/chat")
      ? Response.json(
          { error: "Service IA temporairement indisponible" },
          { status: 503 },
        )
      : googleReply("Réponse de secours.");

  const response = await POST(jsonReq({ messages }));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.reply, "Réponse de secours.");
  assert.equal(payload.degraded, true);
  assert.equal(response.headers.get("x-engine-fallback"), "google");
});

test("without a model the route answers in reduced mode, in the visitor's language", async () => {
  process.env = { ...originalEnv };
  delete process.env.AI_GATEWAY_GOOGLE_API_KEY;
  delete process.env.AI_GATEWAY_OPENAI_API_KEY;
  delete process.env.AI_GATEWAY_OPENAI_BASE_URL;
  delete process.env.AI_GATEWAY_OPENAI_MODEL;
  globalThis.fetch = async () => Response.json({ error: "down" }, { status: 503 });

  const response = await POST(jsonReq({ messages }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-engine-fallback"), "degraded-rules");
  const data = await response.json();
  assert.equal(data.degraded, true);
  assert.match(data.reply, /mode réduit/);
});
