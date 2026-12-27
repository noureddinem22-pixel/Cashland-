import test from "node:test";
import assert from "node:assert/strict";

import { POST } from "../app/api/apps/ai/route.js";
import { APPS } from "../lib/apps/registry.js";

const originalFetch = globalThis.fetch;

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/apps/ai", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function defaultInput(app) {
  return Object.fromEntries(
    app.fields.map((field) => [field.name, field.defaultValue]),
  );
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function withEnv(vars) {
  const saved = {};
  for (const [key, value] of Object.entries(vars)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return () => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}

const GOOGLE_ENV = {
  AI_GATEWAY_GOOGLE_API_KEY: "test-google-key",
  AI_GATEWAY_GOOGLE_MODEL: "gemini-test",
};

const NO_PROVIDER_ENV = {
  AI_GATEWAY_GOOGLE_API_KEY: undefined,
  AI_GATEWAY_OPENAI_API_KEY: undefined,
  AI_GATEWAY_OPENAI_BASE_URL: undefined,
  AI_GATEWAY_OPENAI_MODEL: undefined,
};

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("rejects cross-origin requests before any provider call", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return jsonResponse({ reply: "x" });
  };

  const response = await POST(
    post(
      { app: "dreaming", question: "Que faire ?" },
      { origin: "https://evil.example", host: "localhost" },
    ),
  );

  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
  assert.equal(called, false);
});

test("rejects an unknown application", async () => {
  const response = await POST(post({ app: "nope", question: "Que faire ?" }));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).code, "UNKNOWN_APP");
});

test("requires a bounded question", async () => {
  const empty = await POST(post({ app: "dreaming", question: "   " }));
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).code, "INVALID_QUESTION");

  const long = await POST(post({ app: "dreaming", question: "x".repeat(501) }));
  assert.equal(long.status, 400);
  assert.equal((await long.json()).code, "INVALID_QUESTION");
});

test("fails closed when no model provider is configured", async () => {
  const restore = withEnv(NO_PROVIDER_ENV);
  const app = APPS.find((entry) => entry.slug === "dreaming");
  try {
    const response = await POST(
      post({
        app: app.slug,
        input: defaultInput(app),
        question: "Que faire ?",
      }),
    );
    assert.equal(response.status, 503);
    const payload = await response.json();
    assert.equal(payload.code, "AI_NOT_CONFIGURED");
    assert.ok(payload.deterministic);
  } finally {
    restore();
  }
});

test("answers with the model reply and the deterministic result", async () => {
  const restore = withEnv(GOOGLE_ENV);
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return jsonResponse({
      id: "gemini-req-9",
      choices: [{ message: { content: "Voici comment lire ce résultat." } }],
    });
  };

  try {
    const app = APPS.find((entry) => entry.slug === "nexus-business-ai");
    const response = await POST(
      post({
        app: app.slug,
        input: defaultInput(app),
        question: "Quel plan recommander ?",
        locale: "fr",
      }),
    );

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.ok(response.headers.get("x-request-id"));
    const payload = await response.json();
    assert.equal(payload.status, "ok");
    assert.equal(payload.provider, "google");
    assert.equal(payload.answer, "Voici comment lire ce résultat.");
    assert.ok(payload.deterministic && payload.deterministic.tier);

    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/chat\/completions$/);
    assert.equal(calls[0].init.headers.authorization, "Bearer test-google-key");
    const forwarded = JSON.parse(calls[0].init.body).messages[0].content;
    assert.ok(forwarded.includes("Quel plan recommander ?"));
    assert.ok(forwarded.includes("source de vérité"));
  } finally {
    restore();
  }
});

test("maps provider rate limits and failures to stable codes", async () => {
  const restore = withEnv(GOOGLE_ENV);
  const app = APPS.find((entry) => entry.slug === "dreaming");
  const body = { app: app.slug, input: defaultInput(app), question: "Que faire ?" };

  try {
    globalThis.fetch = async () => jsonResponse({}, 429);
    const limited = await POST(post(body));
    assert.equal(limited.status, 429);
    assert.equal((await limited.json()).code, "RATE_LIMITED");

    globalThis.fetch = async () => jsonResponse({}, 500);
    const failed = await POST(post(body));
    assert.equal(failed.status, 502);
    assert.equal((await failed.json()).code, "ALL_PROVIDERS_FAILED");
  } finally {
    restore();
  }
});

test("rejects malformed and oversized bodies", async () => {
  const malformed = await POST(post("{not json"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");

  const big = JSON.stringify({
    app: "dreaming",
    question: "Que faire ?",
    pad: "y".repeat(70 * 1024),
  });
  const oversized = await POST(post(big));
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});
