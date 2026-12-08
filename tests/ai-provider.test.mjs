import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { resolveChatProvider } from "../lib/ai-provider.mjs";

let server;
let base;
let seen = {};

before(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      seen = { url: req.url, auth: req.headers.authorization, body: JSON.parse(raw || "{}") };
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        id: "chatcmpl-test",
        choices: [{ message: { role: "assistant", content: "bonjour" } }]
      }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server?.close());

test("selects an OpenAI-compatible provider when configured", () => {
  const provider = resolveChatProvider({
    AI_BASE_URL: base + "/v1/",
    AI_API_KEY: "test-key",
    AI_MODEL: "test-model"
  });
  assert.equal(provider.kind, "openai");
  assert.equal(provider.baseUrl, base + "/v1");
  assert.equal(provider.model, "test-model");
});

test("falls back to the Worker provider", () => {
  const provider = resolveChatProvider({ DAHKA_WORKER_URL: "https://worker.example" });
  assert.equal(provider.kind, "worker");
  assert.equal(provider.url, "https://worker.example");
});

test("chat route calls the configured OpenAI-compatible endpoint", async () => {
  process.env.AI_BASE_URL = base + "/v1";
  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "test-model";
  delete process.env.DAHKA_WORKER_URL;

  const { POST } = await import(`../app/api/chat/route.js?provider=openai`);
  const response = await POST(new Request("http://local/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "bonjour" }] })
  }));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reply: "bonjour" });
  assert.equal(seen.url, "/v1/chat/completions");
  assert.equal(seen.auth, "Bearer test-key");
  assert.equal(seen.body.model, "test-model");
  assert.equal(seen.body.messages[0].content, "Utilisateur: bonjour");
});
