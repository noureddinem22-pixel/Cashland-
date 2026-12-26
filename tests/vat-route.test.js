import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/tva/route.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/tva", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET documents rates, currencies and defaults", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.app, "tva-claire");
  assert.deepEqual(payload.rates, [20, 10, 5.5, 2.1]);
  assert.ok(payload.currencies.includes("EUR"));
  assert.ok(payload.currencies.includes("KWD"));
  assert.equal(payload.maxLines, 50);
  assert.equal(payload.amountDefaults.ratePct, 20);
});

test("POST converts a single amount", async () => {
  const response = await POST(
    post({ input: { value: 120, basis: "ttc", ratePct: 20 } }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));
  const payload = await response.json();
  assert.equal(payload.app, "tva-claire");
  assert.equal(payload.mode, "amount");
  assert.deepEqual(
    [payload.result.ht, payload.result.vat, payload.result.ttc],
    [10000, 2000, 12000],
  );
});

test("POST computes a multi-rate invoice", async () => {
  const response = await POST(
    post({
      input: {
        currency: "EUR",
        rounding: "line",
        lines: [
          { quantity: 3, unitPrice: 19.99, basis: "ht", ratePct: 20 },
          { quantity: 1, unitPrice: 10, basis: "ht", ratePct: 5.5 },
        ],
      },
    }),
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.mode, "invoice");
  assert.deepEqual(payload.result.totals, { ht: 6997, vat: 1254, ttc: 8251 });
  assert.deepEqual(payload.result.rates.map((rate) => rate.ratePct), [20, 5.5]);
});

test("POST maps invalid input to a stable code with field details", async () => {
  const response = await POST(post({ input: { value: "abc", ratePct: 150 } }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "VAT_INVALID_INPUT");
  assert.ok(payload.requestId);
  assert.deepEqual(payload.fields, [
    { field: "value", code: "VAT_FIELD_INVALID" },
    { field: "ratePct", code: "VAT_FIELD_RANGE" },
  ]);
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
    post({ input: { label: "x".repeat(65 * 1024) } }),
  );
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});
