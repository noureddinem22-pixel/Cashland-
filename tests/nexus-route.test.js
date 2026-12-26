import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/nexus-business-ai/route.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/nexus-business-ai", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET documents timelines, signals, defaults and the score ceiling", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.app, "nexus-business-ai");
  assert.equal(payload.mode, "qualification");
  assert.deepEqual(payload.timelines, ["immediate", "quarter", "year"]);
  assert.ok(payload.signals.includes("darija"));
  assert.equal(payload.breakdownMax.size, 25);
  assert.equal(payload.breakdownMax.budget, 30);
  assert.equal(
    Object.values(payload.breakdownMax).reduce((sum, value) => sum + value, 0),
    100,
  );
  assert.equal(payload.defaults.employees, 40);
});

test("POST qualifies the default profile", async () => {
  const response = await POST(post({ input: {} }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));
  const payload = await response.json();
  assert.equal(payload.app, "nexus-business-ai");
  assert.equal(payload.result.score, 51);
  assert.equal(payload.result.tier, "B");
  assert.equal(payload.result.recommendedPlan, "Business");
});

test("POST qualifies a hot lead with structured codes", async () => {
  const response = await POST(
    post({
      input: {
        company: "Grand Compte",
        employees: 300,
        budgetEur: 6000,
        timeline: "immediate",
        need: "api sso integration support volume",
        existingTool: "aucun",
      },
    }),
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.result.score, 100);
  assert.equal(payload.result.tier, "A");
  assert.equal(payload.result.nextActionCode, "CALL_24H");
  assert.deepEqual(payload.result.questionCodes, ["VOLUME"]);
});

test("POST maps invalid input to a stable code with field details", async () => {
  const response = await POST(post({ input: { employees: 0, timeline: "soon" } }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "NEXUS_INVALID_INPUT");
  assert.deepEqual(
    payload.fields.map((field) => field.field),
    ["employees", "timeline"],
  );
  assert.deepEqual(
    payload.fields.map((field) => field.code),
    ["NEXUS_EMPLOYEES_RANGE", "NEXUS_TIMELINE_INVALID"],
  );
});

test("POST rejects cross-origin requests", async () => {
  const response = await POST(post({ input: {} }, { origin: "https://evil.example" }));
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects malformed JSON and oversized bodies", async () => {
  const malformed = await POST(post("{oops"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");

  const oversized = await POST(post({ input: { need: "x".repeat(70 * 1024) } }));
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});
