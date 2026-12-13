import test from "node:test";
import assert from "node:assert/strict";
import { getWorkerConfig } from "../lib/config.js";

const DEFAULT_WORKER_URL = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

test("uses the production worker by default", () => {
  const config = getWorkerConfig({});
  assert.equal(config.url, DEFAULT_WORKER_URL);
  assert.equal(config.preview, false);
  assert.equal(config.missingPreviewWorker, false);
});

test("honors DAHKA_WORKER_URL and strips trailing slashes", () => {
  const config = getWorkerConfig({
    DAHKA_WORKER_URL: "https://worker.example.test///",
  });
  assert.equal(config.url, "https://worker.example.test");
});

test("uses a dedicated preview worker in preview", () => {
  const config = getWorkerConfig({
    VERCEL_ENV: "preview",
    DAHKA_PREVIEW_STRICT: "true",
    DAHKA_PREVIEW_WORKER_URL: "https://preview.example.test/",
  });
  assert.equal(config.url, "https://preview.example.test");
  assert.equal(config.preview, true);
  assert.equal(config.strict, true);
  assert.equal(config.missingPreviewWorker, false);
});

test("refuses the live worker in strict preview without a preview URL", () => {
  const config = getWorkerConfig({
    VERCEL_ENV: "preview",
    DAHKA_PREVIEW_STRICT: "true",
  });
  assert.equal(config.missingPreviewWorker, true);
});

test("strict mode is inert outside preview", () => {
  const config = getWorkerConfig({
    VERCEL_ENV: "production",
    DAHKA_PREVIEW_STRICT: "true",
  });
  assert.equal(config.missingPreviewWorker, false);
});
