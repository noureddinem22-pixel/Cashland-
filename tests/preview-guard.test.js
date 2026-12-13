import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { GET } from "../app/api/health/route.js";

const ENV_KEYS = [
  "VERCEL_ENV",
  "DAHKA_PREVIEW_STRICT",
  "DAHKA_PREVIEW_WORKER_URL",
  "DAHKA_WORKER_URL",
];
const originalFetch = globalThis.fetch;

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
  globalThis.fetch = originalFetch;
});

function chatRequest() {
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Bonjour" }],
    }),
  });
}

test("chat refuses the live worker in strict preview", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.DAHKA_PREVIEW_STRICT = "true";
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return Response.json({ reply: "Salut" });
  };

  const response = await POST(chatRequest());
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, "PREVIEW_WORKER_NOT_CONFIGURED");
  assert.equal(called, false);
});

test("health refuses the live worker in strict preview", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.DAHKA_PREVIEW_STRICT = "true";
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return Response.json({ status: "ok" });
  };

  const response = await GET();
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, "PREVIEW_WORKER_NOT_CONFIGURED");
  assert.equal(body.ready, false);
  assert.equal(called, false);
});

test("chat uses the dedicated preview worker", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.DAHKA_PREVIEW_STRICT = "true";
  process.env.DAHKA_PREVIEW_WORKER_URL = "https://preview.example.test";
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return Response.json({ reply: "Salut" });
  };

  const response = await POST(chatRequest());
  assert.equal(response.status, 200);
  assert.equal(requestedUrl, "https://preview.example.test/api/chat");
});

test("strict preview is inert outside preview", async () => {
  process.env.VERCEL_ENV = "production";
  process.env.DAHKA_PREVIEW_STRICT = "true";
  globalThis.fetch = async () => Response.json({ reply: "Salut" });

  const response = await POST(chatRequest());
  assert.equal(response.status, 200);
});
