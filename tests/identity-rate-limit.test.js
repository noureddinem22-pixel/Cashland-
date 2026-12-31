import test from "node:test";
import assert from "node:assert/strict";
import { afterEach } from "node:test";
import {
  clientScope,
  consumeAuthAttempt,
  getAuthRateLimitConfig,
  resetAuthRateLimitState,
} from "../lib/identity/rate-limit.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  resetAuthRateLimitState();
});

test("the configuration reads Upstash and falls back to safe defaults", () => {
  const empty = getAuthRateLimitConfig({});
  assert.equal(empty.configured, false);
  assert.equal(empty.limit, 10);
  assert.equal(empty.windowSeconds, 300);

  const configured = getAuthRateLimitConfig({
    UPSTASH_REDIS_REST_URL: "https://cache.example.upstash.io/",
    UPSTASH_REDIS_REST_TOKEN: "token",
    AUTH_RATE_LIMIT_MAX: "3",
    AUTH_RATE_LIMIT_WINDOW_SECONDS: "60",
  });
  assert.deepEqual(
    { configured: configured.configured, url: configured.url, limit: configured.limit, windowSeconds: configured.windowSeconds },
    { configured: true, url: "https://cache.example.upstash.io", limit: 3, windowSeconds: 60 },
  );

  // Nonsense values never disable the limit.
  const broken = getAuthRateLimitConfig({ AUTH_RATE_LIMIT_MAX: "-1", AUTH_RATE_LIMIT_WINDOW_SECONDS: "zero" });
  assert.equal(broken.limit, 10);
  assert.equal(broken.windowSeconds, 300);
});

test("without Redis the in-memory counter still closes the door", async () => {
  const config = { configured: false, limit: 2, windowSeconds: 60 };
  const now = Date.parse("2026-12-31T12:00:00.000Z");
  assert.equal((await consumeAuthAttempt({ bucket: "login", scope: "1.2.3.4", config, now })).allowed, true);
  assert.equal((await consumeAuthAttempt({ bucket: "login", scope: "1.2.3.4", config, now })).allowed, true);
  const limited = await consumeAuthAttempt({ bucket: "login", scope: "1.2.3.4", config, now });
  assert.equal(limited.allowed, false);
  assert.equal(limited.store, "memory");
  assert.ok(limited.retryAfter > 0);

  // Another address and another bucket are unaffected.
  assert.equal((await consumeAuthAttempt({ bucket: "login", scope: "5.6.7.8", config, now })).allowed, true);
  assert.equal((await consumeAuthAttempt({ bucket: "register", scope: "1.2.3.4", config, now })).allowed, true);

  // The window resets.
  const later = now + 61_000;
  assert.equal((await consumeAuthAttempt({ bucket: "login", scope: "1.2.3.4", config, now: later })).allowed, true);
});

test("with Redis the counter is shared and the pipeline is used", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response(JSON.stringify([{ result: 3 }, { result: 1 }, { result: 240 }]), { status: 200 });
  };
  const config = { configured: true, url: "https://cache.example.upstash.io", token: "t", limit: 2, windowSeconds: 300 };
  const result = await consumeAuthAttempt({ bucket: "login", scope: "1.2.3.4", config });
  assert.equal(result.allowed, false);
  assert.equal(result.store, "redis");
  assert.equal(result.retryAfter, 240);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://cache.example.upstash.io/pipeline");
  assert.deepEqual(calls[0].body[0], ["INCR", "dahka:auth:login:1.2.3.4"]);
  assert.deepEqual(calls[0].body[1], ["EXPIRE", "dahka:auth:login:1.2.3.4", "300", "NX"]);
});

test("a Redis outage degrades to memory instead of locking everyone out", async () => {
  globalThis.fetch = async () => {
    throw new Error("ECONNREFUSED");
  };
  const config = { configured: true, url: "https://cache.example.upstash.io", token: "t", limit: 2, windowSeconds: 300 };
  const result = await consumeAuthAttempt({ bucket: "login", scope: "9.9.9.9", config });
  assert.equal(result.allowed, true);
  assert.equal(result.store, "memory");
});

test("a Redis error status is treated like an outage", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const config = { configured: true, url: "https://cache.example.upstash.io", token: "t", limit: 2, windowSeconds: 300 };
  const result = await consumeAuthAttempt({ bucket: "login", scope: "9.9.9.9", config });
  assert.equal(result.allowed, true);
  assert.equal(result.store, "memory");
});

test("the client scope takes the first forwarded address and never crashes", () => {
  const withForwarded = new Request("http://localhost/x", {
    headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
  });
  assert.equal(clientScope(withForwarded), "203.0.113.7");

  const withRealIp = new Request("http://localhost/x", { headers: { "x-real-ip": "198.51.100.4" } });
  assert.equal(clientScope(withRealIp), "198.51.100.4");

  assert.equal(clientScope(new Request("http://localhost/x")), "unknown-client");
  assert.equal(clientScope(undefined), "unknown-client");
});
