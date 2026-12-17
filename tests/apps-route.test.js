import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/apps/route.js";
import { APPS } from "../lib/apps/registry.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/apps", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET lists the twelve applications with a status", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.apps.length, 12);
  const clicDino = payload.apps.find((app) => app.slug === "clic-dino");
  assert.equal(clicDino.status.status, "degraded");
  assert.equal(clicDino.action, "catalog");
});

test("POST runs every application with its default input", async () => {
  for (const app of APPS) {
    const input = Object.fromEntries(
      app.fields.map((field) => [field.name, field.defaultValue]),
    );
    const response = await POST(post({ app: app.slug, input }));
    assert.equal(response.status, 200, `${app.slug} status`);
    const payload = await response.json();
    assert.equal(payload.app, app.slug);
    assert.equal(payload.action, app.action);
    assert.ok(payload.result && typeof payload.result === "object", app.slug);
    assert.ok(response.headers.get("x-request-id"), `${app.slug} request id`);
  }
});

test("POST rejects an unknown application", async () => {
  const response = await POST(post({ app: "does-not-exist", input: {} }));
  assert.equal(response.status, 404);
  const payload = await response.json();
  assert.equal(payload.code, "UNKNOWN_APP");
});

test("POST maps invalid input to a stable code", async () => {
  const response = await POST(post({ app: "nexus-business-ai", input: {} }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "INVALID_INPUT");
  assert.ok(payload.error.length > 3);
});

test("POST rejects cross-origin requests", async () => {
  const response = await POST(
    post(
      { app: "dreaming", input: {} },
      { origin: "https://evil.example", host: "localhost" },
    ),
  );
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects malformed JSON and oversized bodies", async () => {
  const malformed = await POST(post("{"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");

  const oversized = await POST(
    post({ app: "dreaming", input: { query: "x".repeat(70 * 1024) } }),
  );
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});

test("POST surfaces domain errors with their own code", async () => {
  const response = await POST(
    post({
      app: "dahka-fin-log",
      input: {
        invoices: [
          { amountCents: 1000, currency: "EUR", status: "paid", interval: "monthly" },
          { amountCents: 1000, currency: "USD", status: "paid", interval: "monthly" },
        ],
      },
    }),
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "MIXED_CURRENCY");
});
