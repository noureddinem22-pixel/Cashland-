import test from "node:test";
import assert from "node:assert/strict";
import { afterEach } from "node:test";
import { GET } from "../app/api/control-tower/supervision/route.js";

const ADMIN_TOKEN = "supervision-admin-token-0123456789";
// The route caches the engine verdict to protect production inference; tests
// need one real measurement per call.
process.env.SUPERVISION_PROBE_TTL_MS = "0";
const originalFetch = globalThis.fetch;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function probeRequest({ token } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  return new Request("http://localhost/api/control-tower/supervision?probe=inference", {
    headers,
  });
}

function publicRequest() {
  return new Request("http://localhost/api/control-tower/supervision");
}

function stubFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || "GET", options });
    return handler(String(url), options);
  };
  return calls;
}

const HEALTHY_WORKER = {
  status: "ok",
  aiBinding: "configured",
  chatLimiter: "configured",
  inference: "not_probed",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.LEADS_ADMIN_TOKEN;
  delete process.env.ADMIN_API_TOKEN;
});

test("public supervision probes the engine for real and answers no-store", async () => {
  const calls = stubFetch((url) =>
    url.endsWith("/health")
      ? jsonResponse(HEALTHY_WORKER)
      : jsonResponse({ reply: "SMOKE_OK" }),
  );
  const response = await GET(publicRequest());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.status, "ok");
  assert.equal(payload.supervision.probes.workerHealth, true);
  assert.equal(payload.supervision.probes.engine, "ok");
  assert.equal(payload.supervision.probes.inference, "not_run");
  assert.equal(payload.supervision.verdict, "unverified");
  const worker = payload.supervision.checks.find(
    (entry) => entry.id === "worker_reachable",
  );
  assert.equal(worker.status, "ok");
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /\/health$/);
  assert.equal(calls[0].method, "GET");
  assert.match(calls[1].url, /\/api\/chat$/);
  assert.equal(calls[1].method, "POST");
});

test("public supervision reports a dead engine instead of trusting /health", async () => {
  // The 31/12/2026 incident: /health announced aiBinding=configured while every
  // chat answered 503. The public board must now say broken.
  stubFetch((url) =>
    url.endsWith("/health")
      ? jsonResponse(HEALTHY_WORKER)
      : jsonResponse({ error: "Service IA temporairement indisponible" }, 503),
  );
  const payload = await (await GET(publicRequest())).json();
  const engine = payload.supervision.checks.find(
    (entry) => entry.id === "inference_engine",
  );
  assert.equal(engine.status, "fail");
  assert.match(engine.evidence, /503/);
  assert.equal(payload.supervision.verdict, "broken");
});

test("an unreachable Worker is reported broken, not thrown as a 500", async () => {
  stubFetch(() => {
    throw new Error("ECONNREFUSED");
  });
  const response = await GET(publicRequest());
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.supervision.verdict, "broken");
  const worker = payload.supervision.checks.find(
    (entry) => entry.id === "worker_reachable",
  );
  assert.equal(worker.status, "fail");
});

test("a Worker health error status is reported broken", async () => {
  stubFetch(() => jsonResponse({ error: "down" }, 503));
  const response = await GET(publicRequest());
  const payload = await response.json();
  assert.equal(payload.supervision.verdict, "broken");
});

test("the inference probe refuses to run without an admin token", async () => {
  stubFetch(() => jsonResponse(HEALTHY_WORKER));
  const response = await GET(probeRequest({ token: ADMIN_TOKEN }));
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.equal(payload.code, "SUPERVISION_PROBE_NOT_CONFIGURED");
});

test("the inference probe rejects a wrong admin token", async () => {
  process.env.LEADS_ADMIN_TOKEN = ADMIN_TOKEN;
  const calls = stubFetch(() => jsonResponse(HEALTHY_WORKER));
  const response = await GET(probeRequest({ token: "wrong-token-0123456789" }));
  assert.equal(response.status, 401);
  const payload = await response.json();
  assert.equal(payload.code, "SUPERVISION_PROBE_UNAUTHORIZED");
  assert.equal(calls.length, 0);
});

test("an authenticated probe proves the inference path end to end", async () => {
  process.env.LEADS_ADMIN_TOKEN = ADMIN_TOKEN;
  const calls = stubFetch((url) => {
    if (url.endsWith("/health")) return jsonResponse(HEALTHY_WORKER);
    return jsonResponse({ reply: "Pong", requestId: "abc" });
  });
  const response = await GET(probeRequest({ token: ADMIN_TOKEN }));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.supervision.probes.inference, "ok");
  const probe = payload.supervision.checks.find(
    (entry) => entry.id === "inference_proven",
  );
  assert.equal(probe.status, "ok");
  assert.match(probe.evidence, /ms\./);
  const chatCall = calls.find((call) => call.url.endsWith("/api/chat"));
  assert.ok(chatCall, "chat round-trip was called");
  assert.equal(chatCall.method, "POST");
  assert.equal(JSON.parse(chatCall.options.body).message.length > 0, true);
});

test("a failing model keeps its upstream code in the evidence", async () => {
  process.env.LEADS_ADMIN_TOKEN = ADMIN_TOKEN;
  stubFetch((url) => {
    if (url.endsWith("/health")) return jsonResponse(HEALTHY_WORKER);
    return jsonResponse(
      { error: "moteur indisponible", code: "UPSTREAM_UNAVAILABLE" },
      503,
    );
  });
  const response = await GET(probeRequest({ token: ADMIN_TOKEN }));
  const payload = await response.json();
  assert.equal(payload.supervision.probes.inference, "fail");
  assert.equal(payload.supervision.verdict, "broken");
  const probe = payload.supervision.checks.find(
    (entry) => entry.id === "inference_proven",
  );
  assert.equal(probe.status, "fail");
  assert.match(probe.evidence, /UPSTREAM_UNAVAILABLE/);
});

test("an empty reply is an invalid provider response, not a success", async () => {
  process.env.LEADS_ADMIN_TOKEN = ADMIN_TOKEN;
  stubFetch((url) => {
    if (url.endsWith("/health")) return jsonResponse(HEALTHY_WORKER);
    return jsonResponse({ reply: "   " });
  });
  const response = await GET(probeRequest({ token: ADMIN_TOKEN }));
  const payload = await response.json();
  const probe = payload.supervision.checks.find(
    (entry) => entry.id === "inference_proven",
  );
  assert.equal(probe.status, "fail");
  assert.match(probe.evidence, /INVALID_PROVIDER_RESPONSE/);
});
