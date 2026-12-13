import test from "node:test";
import assert from "node:assert/strict";
import { getBillingConfig } from "../lib/billing/config.js";
import {
  consumeQuota,
  nextUtcMidnight,
  quotaCookie,
  readQuota,
  signQuota,
  utcDay,
  verifyQuota,
} from "../lib/billing/quota.js";

const SECRET = "q".repeat(40);
const NOW = Date.UTC(2026, 11, 12, 21, 0, 0);

test("defaults the free tier to 5 messages per day", () => {
  assert.equal(getBillingConfig({}).freeDailyMessages, 5);
});

test("uses UTC days for the quota window", () => {
  assert.equal(utcDay(NOW), "2026-12-12");
  assert.equal(nextUtcMidnight(NOW), Date.UTC(2026, 11, 13));
});

test("increments within the day and blocks at the limit", () => {
  const first = consumeQuota({ day: "2026-12-12", count: 2 }, 3, NOW);
  assert.deepEqual(first, { allowed: true, day: "2026-12-12", count: 3 });

  const blocked = consumeQuota({ day: "2026-12-12", count: 3 }, 3, NOW);
  assert.equal(blocked.allowed, false);
});

test("resets a counter from a previous day", () => {
  const result = consumeQuota({ day: "2026-12-11", count: 99 }, 3, NOW);
  assert.deepEqual(result, { allowed: true, day: "2026-12-12", count: 1 });
});

test("round-trips a signed quota", () => {
  const token = signQuota({ d: "2026-12-12", n: 4 }, SECRET);
  assert.equal(verifyQuota(token, SECRET).n, 4);
});

test("rejects a tampered quota", () => {
  const token = signQuota({ d: "2026-12-12", n: 4 }, SECRET);
  const signature = token.slice(token.lastIndexOf(".") + 1);
  const body = Buffer.from(
    JSON.stringify({ v: 1, d: "2026-12-12", n: 0 })
  ).toString("base64url");
  assert.equal(verifyQuota(`${body}.${signature}`, SECRET), null);
});

test("reads the quota from a signed cookie", () => {
  const cookie = quotaCookie("2026-12-12", 7, SECRET, NOW);
  const request = new Request("https://dahka.test/", {
    headers: { cookie: cookie.split(";")[0] },
  });
  assert.deepEqual(readQuota(request, SECRET, NOW), {
    day: "2026-12-12",
    count: 7,
  });
});

test("expires the quota cookie at the next UTC midnight", () => {
  const cookie = quotaCookie("2026-12-12", 1, SECRET, NOW);
  const maxAge = Number(cookie.match(/Max-Age=(\d+)/)?.[1]);
  assert.equal(maxAge, 3 * 60 * 60);
});
