import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DAILY_MESSAGES,
  checkDailyLimit,
  dailyLimit,
  dayKey,
  nextUtcMidnight,
} from "../lib/boalem/limit.js";

const NOW = Date.UTC(2027, 0, 2, 10, 30, 0);

test("the daily limit has a documented default and an override", () => {
  assert.equal(dailyLimit({}), DEFAULT_DAILY_MESSAGES);
  assert.equal(dailyLimit({ BOALEM_DAILY_MESSAGES: "5" }), 5);
  assert.equal(dailyLimit({ BOALEM_DAILY_MESSAGES: "0" }), DEFAULT_DAILY_MESSAGES);
  assert.equal(dailyLimit({ BOALEM_DAILY_MESSAGES: "abc" }), DEFAULT_DAILY_MESSAGES);
});

test("the window is the UTC day", () => {
  assert.equal(dayKey(NOW), "2027-01-02");
  assert.equal(new Date(nextUtcMidnight(NOW)).toISOString(), "2027-01-03T00:00:00.000Z");
});

test("a counted request inside the window is allowed with a remaining budget", async () => {
  const result = await checkDailyLimit({
    ip: "203.0.113.7",
    now: NOW,
    increment: async ({ key }) => {
      assert.match(key, /^boalem:ip:203\.0\.113\.7:2027-01-02$/);
      return { value: 3, backend: "redis", degraded: false };
    },
  });
  assert.equal(result.allowed, true);
  assert.equal(result.remaining, DEFAULT_DAILY_MESSAGES - 3);
  assert.equal(result.backend, "redis");
});

test("an exhausted window is refused with a reset date", async () => {
  const result = await checkDailyLimit({
    ip: "203.0.113.7",
    now: NOW,
    increment: async () => ({ value: DEFAULT_DAILY_MESSAGES + 1, backend: "postgres", degraded: false }),
  });
  assert.equal(result.allowed, false);
  assert.equal(result.remaining, 0);
  assert.equal(result.resetAt, "2027-01-03T00:00:00.000Z");
});

test("a store outage degrades open and says so", async () => {
  const result = await checkDailyLimit({
    ip: "203.0.113.7",
    now: NOW,
    increment: async () => ({ value: null, backend: "none", degraded: true }),
  });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
  assert.equal(result.remaining, null);
});

test("a missing client IP never blocks the visitor", async () => {
  const result = await checkDailyLimit({ ip: "", now: NOW });
  assert.equal(result.allowed, true);
  assert.equal(result.degraded, true);
  assert.equal(result.backend, "unknown-ip");
});
