import test from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/nexus-repair-ai/route.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = {
    "content-type": "application/json",
    "x-forwarded-host": host,
  };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/nexus-repair-ai", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("GET documents devices, options and defaults", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.app, "nexus-repair-ai");
  assert.equal(payload.mode, "triage");
  assert.deepEqual(payload.devices, [
    "phone",
    "laptop",
    "tablet",
    "console",
    "other",
  ]);
  assert.deepEqual(payload.priorRepairs, ["none", "once", "twice"]);
  assert.deepEqual(payload.urgencies, ["low", "normal", "high"]);
  assert.equal(payload.defaults.device, "laptop");
});

test("POST triages smoke and a swollen battery as a safety risk", async () => {
  const response = await POST(
    post({
      input: {
        device: "phone",
        symptom: "Odeur de brûlé, fumée et batterie gonflée",
        ageMonths: 12,
      },
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));
  const payload = await response.json();
  assert.equal(payload.app, "nexus-repair-ai");
  assert.equal(payload.result.safety, true);
  assert.equal(payload.result.severity, "high");
  assert.equal(payload.result.escalate, true);
  assert.ok(payload.result.secondaryCauses.includes("Batterie usée"));
});

test("POST triages water damage as a safety risk", async () => {
  const response = await POST(
    post({
      input: {
        device: "phone",
        symptom: "Tombé dans l'eau, il ne s'allume plus",
        ageMonths: 12,
      },
    }),
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.result.safety, true);
  assert.equal(payload.result.escalate, true);
  assert.match(payload.result.probableCause, /Dégât des eaux/);
});

test("POST maps invalid input to a stable code", async () => {
  const response = await POST(post({ input: { device: "fridge" } }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "REPAIR_INVALID_INPUT");

  const missing = await POST(post({ input: { device: "phone" } }));
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).code, "REPAIR_INVALID_INPUT");
});

test("POST rejects cross-origin requests", async () => {
  const response = await POST(
    post({ input: {} }, { origin: "https://evil.example" }),
  );
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects malformed JSON and oversized bodies", async () => {
  const malformed = await POST(post("{oops"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");

  const oversized = await POST(
    post({ input: { symptom: "x".repeat(70 * 1024) } }),
  );
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "REQUEST_TOO_LARGE");
});
