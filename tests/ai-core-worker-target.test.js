import test from "node:test";
import assert from "node:assert/strict";
import {
  LIVE_AI_CORE_WORKER_URL,
  resolveAiCoreWorkerUrl,
} from "../lib/ai-core/worker-target.mjs";

test("production is pinned to the live Worker regardless of preview configuration", () => {
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "production",
      DAHKA_AI_WORKER_URL: "https://attacker.workers.dev",
    }),
    LIVE_AI_CORE_WORKER_URL,
  );
});

test("Preview fails closed when no dedicated Worker URL is configured", () => {
  assert.equal(resolveAiCoreWorkerUrl({ VERCEL_ENV: "preview" }), null);
});

test("Preview accepts an explicit isolated HTTPS workers.dev endpoint", () => {
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: "https://dahka-chatbot-preview.example.workers.dev/",
    }),
    "https://dahka-chatbot-preview.example.workers.dev",
  );
});

test("Preview rejects the live Worker endpoint", () => {
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: LIVE_AI_CORE_WORKER_URL,
    }),
    null,
  );
});

test("Preview rejects HTTP, credentialed and non-Cloudflare endpoints", () => {
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: "http://dahka-chatbot-preview.example.workers.dev",
    }),
    null,
  );
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: "https://example.com",
    }),
    null,
  );
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: "https://user:pass@x.workers.dev",
    }),
    null,
  );
  assert.equal(
    resolveAiCoreWorkerUrl({
      VERCEL_ENV: "preview",
      DAHKA_AI_WORKER_URL: "not a url",
    }),
    null,
  );
});

test("local development also fails closed without an explicit isolated Worker", () => {
  assert.equal(resolveAiCoreWorkerUrl({}), null);
});
