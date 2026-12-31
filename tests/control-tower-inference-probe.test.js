import test from "node:test";
import assert from "node:assert/strict";
import { createInferenceProbe } from "../lib/control-tower/inference-probe.js";

const WORKER = "https://worker.test";

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return handler(url, init);
  };
  impl.calls = calls;
  return impl;
}

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test("a real reply is the only thing that passes", async () => {
  const fetchImpl = fakeFetch(() => reply(200, { reply: "pong" }));
  const probe = createInferenceProbe({ workerUrl: WORKER, fetchImpl, now: () => 1000 });
  const result = await probe();
  assert.equal(result.ok, true);
  assert.equal(result.code, null);
  assert.equal(fetchImpl.calls[0].url, `${WORKER}/api/chat`);
  assert.equal(fetchImpl.calls[0].init.headers.origin, WORKER);
  assert.equal(JSON.parse(fetchImpl.calls[0].init.body).message, "ping");
});

test("a 503 keeps the upstream status instead of pretending to be ok", async () => {
  const fetchImpl = fakeFetch(() =>
    reply(503, { error: "Service IA temporairement indisponible" }),
  );
  const probe = createInferenceProbe({ workerUrl: WORKER, fetchImpl, now: () => 1000 });
  const result = await probe();
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.code, "UPSTREAM_503");
});

test("an empty reply is refused even on HTTP 200", async () => {
  const fetchImpl = fakeFetch(() => reply(200, { reply: "   " }));
  const probe = createInferenceProbe({ workerUrl: WORKER, fetchImpl, now: () => 1000 });
  const result = await probe();
  assert.equal(result.ok, false);
  assert.equal(result.code, "INVALID_PROVIDER_RESPONSE");
});

test("a timeout is named, not swallowed", async () => {
  const fetchImpl = fakeFetch(() => {
    const error = new Error("timed out");
    error.name = "TimeoutError";
    throw error;
  });
  const probe = createInferenceProbe({ workerUrl: WORKER, fetchImpl, now: () => 1000 });
  const result = await probe();
  assert.equal(result.ok, false);
  assert.equal(result.code, "UPSTREAM_TIMEOUT");
  assert.equal(result.status, 0);
});

test("the verdict is cached so the board cannot burn inference on every view", async () => {
  let clock = 1000;
  const fetchImpl = fakeFetch(() => reply(200, { reply: "pong" }));
  const probe = createInferenceProbe({
    workerUrl: WORKER,
    fetchImpl,
    ttlMs: 60000,
    now: () => clock,
  });

  await probe();
  clock += 30000;
  const cached = await probe();
  assert.equal(cached.cached, true);
  assert.equal(cached.ageMs, 30000);
  assert.equal(fetchImpl.calls.length, 1);

  clock += 60000;
  const expired = await probe();
  assert.equal(expired.cached, false);
  assert.equal(fetchImpl.calls.length, 2);

  await probe({ force: true });
  assert.equal(fetchImpl.calls.length, 3);
});
