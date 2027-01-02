import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/boalem/route.js";

function post(body, { origin = "http://localhost", host = "localhost" } = {}) {
  const headers = { "content-type": "application/json", "x-forwarded-host": host };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/boalem", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function stubFetch(handler) {
  const previous = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(options.body) });
    return handler(calls.length);
  };
  return { calls, restore: () => { globalThis.fetch = previous; } };
}

test("POST rejects a cross-origin request", async () => {
  const response = await POST(post({ message: "salam" }, { origin: "https://evil.example" }));
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("POST rejects a wrong content type", async () => {
  const request = new Request("http://localhost/api/boalem", {
    method: "POST",
    headers: { "content-type": "text/plain", origin: "http://localhost", "x-forwarded-host": "localhost" },
    body: "message=salam",
  });
  const response = await POST(request);
  assert.equal(response.status, 415);
  assert.equal((await response.json()).code, "UNSUPPORTED_MEDIA_TYPE");
});

test("POST rejects a body that is too large", async () => {
  const request = new Request("http://localhost/api/boalem", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": String(64 * 1024),
      origin: "http://localhost",
      "x-forwarded-host": "localhost",
    },
    body: "{}",
  });
  const response = await POST(request);
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "REQUEST_TOO_LARGE");
});

test("POST rejects invalid JSON", async () => {
  const response = await POST(post("{not json"));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_JSON");
});

test("POST names the invalid fields instead of guessing", async () => {
  const response = await POST(post({ message: "", history: [{ role: "system", content: "x" }] }));
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.code, "BOALEM_INVALID_INPUT");
  assert.ok(payload.fields.includes("message"));
  assert.ok(payload.fields.includes("history"));
});

test("POST refuses a message longer than 1600 characters", async () => {
  const response = await POST(post({ message: "a".repeat(1700) }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "BOALEM_INVALID_INPUT");
});

test("a model answer is returned as live and never cached", async () => {
  const stub = stubFetch(() =>
    Response.json({ reply: "Salam, hadi jawab men el modele.", model: "@cf/test" }),
  );
  try {
    const response = await POST(
      post({ message: "kifach n7ader CV?", mode: "job", script: "latin" }),
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-engine"), "boalem-live");
    const payload = await response.json();
    assert.equal(payload.engine, "boalem-live");
    assert.equal(payload.degraded, false);
    assert.equal(payload.model, "@cf/test");
    assert.equal(stub.calls.length, 1);
    assert.match(stub.calls[0].url, /\/api\/chat$/);
    assert.match(stub.calls[0].body.message, /directive/);
    assert.match(stub.calls[0].body.message, /kifach n7ader CV/);
  } finally {
    stub.restore();
  }
});

test("an upstream failure falls back to the local engine with a stable header", async () => {
  const stub = stubFetch(() => new Response("nope", { status: 503 }));
  try {
    const response = await POST(post({ message: "kifach n7ader CV?", mode: "job" }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-engine-fallback"), "boalem-rules");
    const payload = await response.json();
    assert.equal(payload.degraded, true);
    assert.equal(payload.generatedByModel, false);
    assert.ok(payload.reply.length > 20);
  } finally {
    stub.restore();
  }
});

test("a looping model answer is retried, then replaced by the local engine", async () => {
  const loop = "Kheml 3la l'khemla, 3ml 3la l'khemla, w 3ml 3la l'khemla. ".repeat(4);
  const stub = stubFetch(() => Response.json({ reply: loop }));
  try {
    const response = await POST(post({ message: "kifach n7ader entretien?" }));
    assert.equal(stub.calls.length, 2, "one retry");
    const payload = await response.json();
    assert.equal(payload.degraded, true);
    assert.notEqual(payload.reply, loop);
  } finally {
    stub.restore();
  }
});

test("a degenerate first answer followed by a good one stays live", async () => {
  const loop = "Kheml 3la l'khemla, 3ml 3la l'khemla, w 3ml 3la l'khemla. ".repeat(4);
  const stub = stubFetch((call) =>
    Response.json({ reply: call === 1 ? loop : "Salam, hadi jawab mliha w mkhtasra." }),
  );
  try {
    const response = await POST(post({ message: "salam" }));
    const payload = await response.json();
    assert.equal(payload.engine, "boalem-live");
    assert.equal(stub.calls.length, 2);
  } finally {
    stub.restore();
  }
});
