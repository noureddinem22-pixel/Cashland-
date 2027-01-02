import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/api/health/route.js";
import { createAppInferenceProbe } from "../lib/health/inference.js";

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

const workerHealthy = {
  status: "ok",
  aiBinding: "configured",
  chatLimiter: "configured",
  inference: "ok",
  model: "test-model",
  version: "1.0.0",
};

function routeFetch(chatAnswer) {
  return async (url) => {
    const href = typeof url === "string" ? url : url.url;
    if (href.endsWith("/health")) return Response.json(workerHealthy);
    if (href.endsWith("/api/chat")) return chatAnswer();
    throw new Error(`unexpected fetch ${href}`);
  };
}

test("the default answer stays a declaration and costs no inference", async () => {
  let chatCalls = 0;
  globalThis.fetch = async (url) => {
    const href = typeof url === "string" ? url : url.url;
    if (href.endsWith("/api/chat")) chatCalls += 1;
    return Response.json(workerHealthy);
  };
  const response = await GET(new Request("https://app.test/api/health"));
  const data = await response.json();
  assert.equal(chatCalls, 0);
  assert.equal(data.status, "ok");
  assert.equal(data.inference, "ok");
  assert.equal(data.subsystems.inference, undefined);
});

test("?engine=1 proves a model answer instead of trusting the Worker", async () => {
  globalThis.fetch = routeFetch(() =>
    Response.json({ reply: "Bonjour, je suis le modèle.", degraded: false }),
  );
  const response = await GET(new Request("https://verified.test/api/health?engine=1"));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.status, "ok");
  assert.equal(data.ready, true);
  assert.equal(data.inference, "verified");
  assert.equal(data.subsystems.inference.ok, true);
  assert.equal(data.subsystems.inference.code, null);
});

test("?engine=1 refuses to call a reduced-mode answer ready", async () => {
  globalThis.fetch = routeFetch(() =>
    Response.json({
      reply: "Le moteur IA est momentanément indisponible : je réponds en mode réduit.",
      degraded: true,
    }),
  );
  const response = await GET(new Request("https://reduced.test/api/health?engine=1"));
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.status, "degraded");
  assert.equal(data.ready, false);
  assert.equal(data.inference, "degraded");
  assert.equal(data.subsystems.inference.code, "INFERENCE_DEGRADED");
});

test("an unreachable chat route is measured, not assumed", async () => {
  globalThis.fetch = routeFetch(() => {
    throw new Error("connect ECONNREFUSED");
  });
  const response = await GET(new Request("https://down.test/api/health?engine=1"));
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.status, "degraded");
  assert.equal(data.subsystems.inference.code, "UPSTREAM_UNREACHABLE");
});

test("the probe caches its verdict for the TTL and can be forced", async () => {
  let calls = 0;
  let clock = 1000;
  const probe = createAppInferenceProbe({
    origin: "https://app.test",
    ttlMs: 60_000,
    now: () => clock,
    fetchImpl: async () => {
      calls += 1;
      return Response.json({ reply: "ok", degraded: false });
    },
  });

  const first = await probe();
  assert.equal(first.cached, false);
  clock += 1000;
  const second = await probe();
  assert.equal(second.cached, true);
  assert.equal(second.ageMs, 1000);
  clock += 120_000;
  const third = await probe();
  assert.equal(third.cached, false);
  await probe({ force: true });
  assert.equal(calls, 3);
});

test("a probe with no origin is refused instead of probing nothing", () => {
  assert.throws(() => createAppInferenceProbe({}), /requires origin/);
});
