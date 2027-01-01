import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyMeter,
  mergeMeters,
  recordCall,
  summarizeMeter,
} from "../lib/ai/metering.js";

test("an empty meter reports nothing as measured", () => {
  const summary = summarizeMeter(emptyMeter());
  assert.equal(summary.measured, false);
  assert.equal(summary.calls, 0);
  // A 0 % error rate on zero calls would be a lie, so it must be null.
  assert.equal(summary.errorRate, null);
  assert.equal(summary.averageLatencyMs, null);
  assert.deepEqual(summary.byProvider, []);
});

test("recorded calls produce real totals", () => {
  let meter = emptyMeter();
  recordCall(meter, {
    providerId: "openai",
    tokensIn: 100,
    tokensOut: 50,
    latencyMs: 800,
  });
  recordCall(meter, {
    providerId: "openai",
    tokensIn: 20,
    tokensOut: 10,
    latencyMs: 200,
  });
  const summary = summarizeMeter(meter);
  assert.equal(summary.measured, true);
  assert.equal(summary.calls, 2);
  assert.equal(summary.tokensIn, 120);
  assert.equal(summary.tokensOut, 60);
  assert.equal(summary.tokens, 180);
  assert.equal(summary.averageLatencyMs, 500);
  assert.equal(summary.errorRate, 0);
});

test("failures count as calls so the error rate cannot be flattered", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: "groq", ok: false });
  recordCall(meter, { providerId: "groq", ok: true });
  const summary = summarizeMeter(meter);
  assert.equal(summary.calls, 2);
  assert.equal(summary.errors, 1);
  assert.equal(summary.errorRate, 0.5);
});

test("per-provider entries are separate and never merged into one figure", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: "openai", latencyMs: 1000 });
  recordCall(meter, { providerId: "groq", latencyMs: 100 });
  const summary = summarizeMeter(meter);
  const openai = summary.byProvider.find((entry) => entry.providerId === "openai");
  const groq = summary.byProvider.find((entry) => entry.providerId === "groq");
  assert.equal(openai.averageLatencyMs, 1000);
  assert.equal(groq.averageLatencyMs, 100);
});

test("spend is only recorded with an explicit amount and currency", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: "openai", cost: 0.5, currency: "EUR" });
  recordCall(meter, { providerId: "openai", cost: 0.25, currency: "EUR" });
  // No currency: no spend line, because no conversion is ever invented.
  recordCall(meter, { providerId: "openai", cost: 99 });
  const summary = summarizeMeter(meter);
  const openai = summary.byProvider.find((entry) => entry.providerId === "openai");
  assert.deepEqual(openai.spend, [{ currency: "EUR", amount: 0.75 }]);
});

test("different currencies are never summed together", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: "openai", cost: 1, currency: "EUR" });
  recordCall(meter, { providerId: "openai", cost: 2, currency: "USD" });
  const openai = summarizeMeter(meter).byProvider.find((e) => e.providerId === "openai");
  assert.deepEqual(openai.spend, [
    { currency: "EUR", amount: 1 },
    { currency: "USD", amount: 2 },
  ]);
});

test("a call without a provider is ignored instead of creating a phantom bucket", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: null });
  recordCall(meter, {});
  assert.equal(summarizeMeter(meter).calls, 0);
});

test("negative or non-numeric figures are clamped to zero", () => {
  const meter = emptyMeter();
  recordCall(meter, {
    providerId: "openai",
    tokensIn: -50,
    tokensOut: "abc",
    latencyMs: -1,
    cost: -3,
    currency: "EUR",
  });
  const summary = summarizeMeter(meter);
  assert.equal(summary.tokens, 0);
  assert.equal(summary.averageLatencyMs, 0);
  assert.deepEqual(summary.byProvider[0].spend, []);
});

test("merging meters keeps every bucket and every currency", () => {
  const first = emptyMeter();
  recordCall(first, { providerId: "openai", tokensIn: 10, latencyMs: 100 });
  recordCall(first, { providerId: "openai", cost: 1, currency: "EUR" });

  const second = emptyMeter();
  recordCall(second, { providerId: "groq", tokensOut: 5, latencyMs: 50 });
  recordCall(second, { providerId: "openai", cost: 2, currency: "EUR" });

  const merged = summarizeMeter(mergeMeters([first, second]));
  assert.equal(merged.calls, 4);
  assert.equal(merged.tokensIn, 10);
  assert.equal(merged.tokensOut, 5);
  const openai = merged.byProvider.find((entry) => entry.providerId === "openai");
  assert.deepEqual(openai.spend, [{ currency: "EUR", amount: 3 }]);
});

test("merging tolerates empty and missing meters", () => {
  const merged = summarizeMeter(mergeMeters([emptyMeter(), null, undefined]));
  assert.equal(merged.calls, 0);
  assert.equal(merged.measured, false);
});

test("metering is deterministic", () => {
  const build = () => {
    const meter = emptyMeter();
    recordCall(meter, { providerId: "a", tokensIn: 1, latencyMs: 10 });
    return summarizeMeter(meter);
  };
  assert.deepEqual(build(), build());
});
