import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

let server;
let base;
let healthMode = "degraded";

before(async () => {
  server = http.createServer((req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.url === "/api/chat") {
      if (req.headers["x-test-mode"] === "ok") return send(200, { reply: "bonjour" });
      return send(503, { error: "AI_BINDING_MISSING", requestId: "up-123" });
    }
    if (req.url === "/health") {
      if (healthMode === "legacy") {
        return send(200, { status: "ok", aiConfigured: true, version: "2.0" });
      }
      return send(503, {
        status: "degraded",
        aiConfigured: true,
        modelConfigured: false,
        provider: "workers-ai"
      });
    }
    return send(404, { error: "not found" });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.DAHKA_WORKER_URL = base;
});

after(() => server?.close());

test("chat route returns local fallback and keeps upstream request IDs", async () => {
  const { POST } = await import(`../app/api/chat/route.js?case=503`);
  const response = await POST(new Request("http://local/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "bonjour" }] })
  }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.mode, "local");
  assert.equal(body.degraded, true);
  assert.equal(body.upstreamRequestId, "up-123");
  assert.match(body.requestId, /^[0-9a-f-]{36}$/);
});

test("chat route returns 200 when worker replies", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (url, init = {}) => original(url, {
    ...init,
    headers: { ...(init.headers || {}), "x-test-mode": "ok" }
  });
  try {
    const { POST } = await import(`../app/api/chat/route.js?case=200`);
    const response = await POST(new Request("http://local/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "bonjour" }] })
    }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { reply: "bonjour" });
  } finally {
    globalThis.fetch = original;
  }
});

test("health route reports explicit missing model as degraded", async () => {
  healthMode = "degraded";
  const { GET } = await import(`../app/api/health/route.js?case=degraded`);
  const response = await GET();
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.status, "degraded");
  assert.equal(body.modelConfigured, false);
  assert.equal(body.provider, "workers-ai");
  assert.match(body.requestId, /^[0-9a-f-]{36}$/);
});

test("health route accepts legacy Worker aiConfigured contract without claiming inference verified", async () => {
  healthMode = "legacy";
  const { GET } = await import(`../app/api/health/route.js?case=legacy`);
  const response = await GET();
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.engineConfigured, true);
  assert.equal(body.modelConfigured, true);
  assert.equal(body.inferenceVerified, false);
  assert.equal(body.provider, "workers-ai");
});
