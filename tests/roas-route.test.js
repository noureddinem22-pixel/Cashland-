import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/roas/route.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/roas", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET documents currencies, fields and defaults", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.app, "roas-claire");
  assert.equal(payload.maxLines, 25);
  assert.ok(payload.currencies.includes("EUR"));
  assert.ok(payload.currencies.includes("KWD"));
  assert.ok(payload.globalFields.some((field) => field.name === "vatRatePct"));
  assert.ok(payload.lineFields.some((field) => field.name === "adSpend"));
  assert.equal(payload.defaults.vatRatePct, 20);
});

test("POST computes the default campaigns", async () => {
  const response = await POST(post({ input: {} }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));
  const payload = await response.json();
  assert.equal(payload.app, "roas-claire");
  assert.equal(payload.result.totals.roasHt, 2.75);
  assert.equal(payload.result.totals.breakevenRoas, 3.05);
  assert.equal(payload.result.totals.profit, -8617);
});

test("POST computes a custom campaign", async () => {
  const response = await POST(
    post({
      input: {
        currency: "USD",
        vatRatePct: 0,
        platformFeePct: 0,
        affiliateFeePct: 0,
        paymentFeePct: 0,
        paymentFeeFixed: 0,
        shippingCostPerOrder: 0,
        lines: [{ label: "Q4", adSpend: 100, revenue: 400, cogs: 100, orders: 10 }],
      },
    }),
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.result.currency, "USD");
  assert.equal(payload.result.totals.roasHt, 4);
  assert.equal(payload.result.totals.profit, 20000);
});

test("POST rejects invalid input with field details", async () => {
  const response = await POST(
    post({ input: { lines: [{ adSpend: -5, revenue: 10, cogs: 0, orders: 1 }] } }),
  );
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "ROAS_INVALID_INPUT");
  assert.deepEqual(payload.fields, [
    { field: "lines[0].adSpend", code: "ROAS_FIELD_RANGE" },
  ]);
});

test("POST rejects cross-origin requests", async () => {
  const response = await POST(
    post({ input: {} }, { origin: "https://evil.example" }),
  );
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects malformed JSON", async () => {
  const response = await POST(post("{"));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "INVALID_JSON");
});

test("POST caps oversized bodies", async () => {
  const response = await POST(
    post(JSON.stringify({ input: { pad: "x".repeat(70 * 1024) } })),
  );
  assert.equal(response.status, 413);
  const payload = await response.json();
  assert.equal(payload.code, "REQUEST_TOO_LARGE");
});
