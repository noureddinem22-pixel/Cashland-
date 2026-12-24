import test from "node:test";
import assert from "node:assert/strict";
import { consumeUsage, refundProDailyUsage, getUsageStoreConfig } from "../lib/billing/usage-store.js";

const originalFetch = globalThis.fetch;
const ENV = {
  UPSTASH_REDIS_REST_URL: "https://redis.example.test",
  UPSTASH_REDIS_REST_TOKEN: "token",
};

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("reports an unconfigured store as degraded but open", async () => {
  const result = await consumeUsage({ scope: "pro:sub_1", limit: 10, env: {} });
  assert.equal(result.allowed, true);
  assert.equal(result.configured, false);
  assert.equal(result.degraded, true);
});

test("strict mode refuses an unavailable store", async () => {
  const result = await consumeUsage({ scope: "pro:sub_1", limit: 10, env: { PRO_QUOTA_FAIL_CLOSED: "true" } });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "USAGE_STORE_UNAVAILABLE");
});

test("refund decrements the Pro daily counter", async () => {
  let captured;
  globalThis.fetch = async (url, init) => { captured = { url, init }; return Response.json([{ result: 2 }]); };
  const result = await refundProDailyUsage("sub_1", "2026-12-13", { env: ENV });
  assert.equal(result.refunded, true);
  assert.equal(result.count, 2);
  assert.equal(JSON.parse(captured.init.body)[0][0], "DECR");
});

test("requires both Upstash URL and token", () => {
  assert.equal(
    getUsageStoreConfig({ UPSTASH_REDIS_REST_URL: "https://x.test" }).configured,
    false,
  );
  assert.equal(
    getUsageStoreConfig({ UPSTASH_REDIS_REST_TOKEN: "token" }).configured,
    false,
  );
  assert.equal(getUsageStoreConfig(ENV).configured, true);
});

test("increments the daily counter through the Upstash pipeline", async () => {
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init };
    return Response.json([{ result: 1 }, { result: 1 }]);
  };

  const result = await consumeUsage({
    scope: "pro:sub_1",
    limit: 10,
    env: ENV,
    now: Date.UTC(2026, 11, 13, 12, 0, 0),
  });

  assert.equal(result.allowed, true);
  assert.equal(result.count, 1);
  assert.equal(result.configured, true);
  assert.equal(result.degraded, false);
  assert.equal(captured.url, "https://redis.example.test/pipeline");
  assert.equal(captured.init.headers.authorization, "Bearer token");
  const commands = JSON.parse(captured.init.body);
  assert.equal(commands[0][0], "INCR");
  assert.match(commands[0][1], /^dahka:usage:pro:sub_1:2026-12-13$/);
  assert.equal(commands[1][0], "EXPIRE");
  assert.ok(commands[1][2] > 0);
});

test("blocks a count above the limit", async () => {
  globalThis.fetch = async () => Response.json([{ result: 11 }, { result: 0 }]);
  const result = await consumeUsage({
    scope: "pro:sub_1",
    limit: 10,
    env: ENV,
  });
  assert.equal(result.allowed, false);
  assert.equal(result.count, 11);
});

test("fails open when the store returns an error", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const result = await consumeUsage({
    scope: "pro:sub_1",
    limit: 10,
    env: ENV,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
});

test("fails open when the store is unreachable", async () => {
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  const result = await consumeUsage({
    scope: "pro:sub_1",
    limit: 10,
    env: ENV,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
});

test("fails open on an invalid store payload", async () => {
  globalThis.fetch = async () => Response.json({ result: 1 });
  const result = await consumeUsage({
    scope: "pro:sub_1",
    limit: 10,
    env: ENV,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
});
