import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/margin/route.js";
import { MARGIN_FIELDS } from "../lib/margin/engine.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/margin", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET documents the calculator fields and defaults", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.app, "marge-nette");
  assert.deepEqual(
    payload.fields.map((field) => field.name),
    MARGIN_FIELDS.map((field) => field.name),
  );
  assert.ok(payload.currencies.includes("EUR"));
  assert.ok(payload.currencies.includes("KWD"));
  assert.equal(payload.defaults.currency, "EUR");
  assert.equal(payload.defaults.price, 39.9);
});

test("POST computes a margin from JSON input", async () => {
  const response = await POST(
    post({ input: { price: 39.9, cogs: 9, ordersPerMonth: 100 } }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));
  const payload = await response.json();
  assert.equal(payload.app, "marge-nette");
  assert.equal(payload.result.currency, "EUR");
  assert.equal(payload.result.perOrder.expectedProfit, 713);
  assert.equal(payload.result.monthly.expectedProfit, 71300);
});

test("POST falls back to defaults when input is omitted", async () => {
  const response = await POST(post({}));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.result.input.price, 39.9);
});

test("POST maps invalid input to a stable code with field details", async () => {
  const response = await POST(post({ input: { price: "-4", currency: "EU" } }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "MARGIN_INVALID_INPUT");
  assert.ok(payload.requestId);
  assert.deepEqual(
    payload.fields.sort((a, b) => a.field.localeCompare(b.field)),
    [
      { field: "currency", code: "MARGIN_CURRENCY_INVALID" },
      { field: "price", code: "MARGIN_FIELD_RANGE" },
    ],
  );
});

test("POST rejects cross-origin requests", async () => {
  const response = await POST(
    post({ input: {} }, { origin: "https://evil.example", host: "localhost" }),
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects malformed JSON and oversized bodies", async () => {
  const malformed = await POST(post("{"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");

  const oversized = await POST(
    post({ input: { note: "x".repeat(17 * 1024) } }),
  );
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});
