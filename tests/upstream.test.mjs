import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";

const APP_PORT = Number(process.env.UPSTREAM_TEST_PORT || 3124);
const STUB_PORT = Number(process.env.STUB_PORT || 4100);
const BASE = `http://127.0.0.1:${APP_PORT}`;
let app;
let stub;
let lastPayload = null;

function readBody(request) {
  return new Promise((resolve) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => resolve(body));
  });
}

before(async () => {
  stub = createServer(async (request, response) => {
    response.on("error", () => {});
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "ok", aiConfigured: true, modelConfigured: true, provider: "workers-ai", version: "test" }));
      return;
    }
    if (request.method === "POST" && request.url === "/api/chat") {
      const raw = await readBody(request);
      let data = {};
      try { data = JSON.parse(raw); } catch {}
      lastPayload = data;
      const message = typeof data.message === "string" ? data.message : "";
      if (message.includes("RATE")) {
        response.writeHead(429, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "Trop de requetes" }));
        return;
      }
      if (message.includes("FAIL")) {
        response.writeHead(503, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "Service IA temporairement indisponible" }));
        return;
      }
      if (message.includes("BAD")) {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(JSON.stringify({ message: "Requete amont invalide" }));
        return;
      }
      if (message.includes("SLOW")) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ reply: "Trop tard" }));
        return;
      }
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ reply: "Reponse du Worker de test" }));
      return;
    }
    response.writeHead(404, { "content-type": "application/json" });
    response.end("{}");
  });
  await new Promise((resolve) => stub.listen(STUB_PORT, "127.0.0.1", resolve));

  app = spawn("npm", ["start"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      DAHKA_WORKER_URL: `http://127.0.0.1:${STUB_PORT}`,
      DAHKA_UPSTREAM_TIMEOUT_MS: "100"
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true
  });
  app.stdout.on("data", () => {});
  app.stderr.on("data", () => {});

  const started = Date.now();
  while (Date.now() - started < 30_000) {
    try {
      await fetch(`${BASE}/api/health`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw new Error("Next.js server did not start in time");
});

after(() => {
  if (app?.pid) {
    try { process.kill(-app.pid, "SIGTERM"); } catch {}
  }
  if (stub) {
    try { stub.close(); } catch {}
  }
});

function postChat(content) {
  return fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.90" },
    body: JSON.stringify({ messages: [{ role: "user", content }] })
  });
}

test("health uses the configured upstream", async () => {
  const response = await fetch(`${BASE}/api/health`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.engineConfigured, true);
});

test("forwards the conversation and returns the upstream reply", async () => {
  lastPayload = null;
  const response = await postChat("Bonjour");
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.reply, "Reponse du Worker de test");
  assert.equal(lastPayload.message, "Utilisateur: Bonjour");
});

test("maps an upstream 429 to 429", async () => {
  const response = await postChat("RATE");
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("uses the local fallback when upstream returns 503", async () => {
  const response = await postChat("FAIL");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const data = await response.json();
  assert.equal(data.mode, "local");
  assert.equal(data.degraded, true);
  assert.equal(data.intent, "fallback");
});

test("maps an upstream 400 to 502", async () => {
  const response = await postChat("BAD");
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("uses the local fallback when the upstream times out", async () => {
  const response = await postChat("SLOW");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const data = await response.json();
  assert.equal(data.mode, "local");
  assert.equal(data.degraded, true);
});

test("caps a long upstream payload and keeps its beginning", async () => {
  const response = await postChat("A".repeat(1500));
  assert.equal(response.status, 200);
  assert.ok(lastPayload.message.length <= 1500);
  assert.ok(lastPayload.message.startsWith("Utilisateur: AAAA"));
});

test("adds rate-limit and request headers to a successful reply", async () => {
  const response = await postChat("Bonjour");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-ratelimit-limit"), "20");
  assert.match(response.headers.get("x-request-id") || "", /^[0-9a-f-]{36}$/);
});
