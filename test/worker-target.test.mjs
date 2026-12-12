import test from "node:test";
import assert from "node:assert/strict";
import { getWorkerBaseUrl, LIVE_WORKER_URL } from "../lib/worker-target.mjs";

test("production uses the fixed live Worker endpoint", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "production", DAHKA_WORKER_URL: "https://attacker.workers.dev" }), LIVE_WORKER_URL);
});

test("preview fails closed when no isolated Worker URL is configured", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview" }), null);
});

test("preview accepts an explicit HTTPS workers.dev endpoint", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: "https://dahka-chatbot-preview.example.workers.dev/" }), "https://dahka-chatbot-preview.example.workers.dev");
});

test("preview rejects the live production Worker even when explicitly configured", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: LIVE_WORKER_URL }), null);
});

test("preview rejects HTTP endpoints", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: "http://dahka-chatbot-preview.example.workers.dev" }), null);
});

test("preview rejects non-Cloudflare hosts", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: "https://example.com" }), null);
});

test("preview rejects credentials embedded in Worker URLs", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: "https://user:pass@dahka-chatbot-preview.example.workers.dev" }), null);
});

test("preview rejects malformed URLs", () => {
  assert.equal(getWorkerBaseUrl({ VERCEL_ENV: "preview", DAHKA_WORKER_URL: "not-a-url" }), null);
});

test("local development also fails closed unless explicitly configured", () => {
  assert.equal(getWorkerBaseUrl({}), null);
});
