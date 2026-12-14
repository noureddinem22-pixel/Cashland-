import test from "node:test";
import assert from "node:assert/strict";
import {
  claimWebhookEvent,
  getEventStoreConfig,
  releaseWebhookEvent,
} from "../lib/billing/event-store.js";

const ENV = {
  UPSTASH_REDIS_REST_URL: "https://redis.example.test",
  UPSTASH_REDIS_REST_TOKEN: "token",
};
const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("the event store requires both Upstash values", () => {
  assert.equal(
    getEventStoreConfig({ UPSTASH_REDIS_REST_URL: "https://x.test" }).configured,
    false
  );
  assert.equal(
    getEventStoreConfig({ UPSTASH_REDIS_REST_TOKEN: "token" }).configured,
    false
  );
  assert.equal(getEventStoreConfig(ENV).configured, true);
});

test("an unconfigured store is degraded but does not block delivery", async () => {
  const result = await claimWebhookEvent({ eventId: "evt_1", env: {} });
  assert.equal(result.configured, false);
  assert.equal(result.duplicate, false);
  assert.equal(result.degraded, true);
});

test("a first delivery is claimed with SET NX EX", async () => {
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init };
    return Response.json([{ result: "OK" }]);
  };

  const result = await claimWebhookEvent({
    eventId: "evt_1",
    env: ENV,
    ttlSeconds: 3600,
  });
  assert.equal(result.configured, true);
  assert.equal(result.duplicate, false);
  assert.equal(result.degraded, false);
  assert.equal(captured.url, "https://redis.example.test/pipeline");
  assert.equal(captured.init.headers.authorization, "Bearer token");
  assert.deepEqual(JSON.parse(captured.init.body), [
    ["SET", "dahka:billing:event:evt_1", "1", "NX", "EX", 3600],
  ]);
});

test("a duplicate delivery is reported", async () => {
  globalThis.fetch = async () => Response.json([{ result: null }]);
  const result = await claimWebhookEvent({ eventId: "evt_1", env: ENV });
  assert.equal(result.duplicate, true);
  assert.equal(result.degraded, false);
});

test("a store outage fails open but is observable", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const result = await claimWebhookEvent({ eventId: "evt_1", env: ENV });
  assert.equal(result.duplicate, false);
  assert.equal(result.degraded, true);
});

test("a network error fails open but is observable", async () => {
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  const result = await claimWebhookEvent({ eventId: "evt_1", env: ENV });
  assert.equal(result.degraded, true);
});

test("a failed event can be released for retry", async () => {
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init };
    return Response.json([{ result: 1 }]);
  };
  const result = await releaseWebhookEvent({ eventId: "evt_1", env: ENV });
  assert.equal(result.released, true);
  assert.deepEqual(JSON.parse(captured.init.body), [
    ["DEL", "dahka:billing:event:evt_1"],
  ]);
});

test("an event id is required", async () => {
  await assert.rejects(
    () => claimWebhookEvent({ eventId: "", env: ENV }),
    /MISSING_EVENT_ID/
  );
});
