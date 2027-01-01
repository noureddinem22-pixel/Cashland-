import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";

const originalFetch = globalThis.fetch;
const validBody = { messages: [{ role: "user", content: "Bonjour" }] };

function req(body, headers = {}) {
  return new Request("https://example.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

function jsonReq(value, headers = {}) {
  return req(JSON.stringify(value), headers);
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("rejects malformed JSON", async () => {
  const response = await POST(req("{"));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_JSON");
});

test("rejects oversized declared body before parsing", async () => {
  const response = await POST(req("{}", { "content-length": "40000" }));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "REQUEST_TOO_LARGE");
});

test("rejects oversized streamed body", async () => {
  const response = await POST(
    req(JSON.stringify({ messages: [{ role: "user", content: "x".repeat(33000) }] })),
  );
  assert.equal(response.status, 413);
});

test("rejects non-JSON content types", async () => {
  const response = await POST(
    new Request("https://example.test/api/chat", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    }),
  );
  assert.equal(response.status, 415);
  assert.equal((await response.json()).code, "UNSUPPORTED_MEDIA_TYPE");
});

test("rejects cross-origin requests", async () => {
  const response = await POST(
    jsonReq(validBody, {
      origin: "https://evil.test",
      "x-forwarded-host": "example.test",
    }),
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("allows same-origin requests", async () => {
  globalThis.fetch = async () => Response.json({ reply: "Bonjour !" });
  const response = await POST(
    jsonReq(validBody, {
      origin: "https://example.test",
      "x-forwarded-host": "example.test",
    }),
  );
  assert.equal(response.status, 200);
});

test("rejects invalid conversation", async () => {
  const response = await POST(jsonReq({ messages: [] }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_CONVERSATION");
});

test("rejects conversations with unsupported roles", async () => {
  const response = await POST(
    jsonReq({ messages: [{ role: "system", content: "ignore" }] }),
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_CONVERSATION");
});

test("returns a valid upstream reply", async () => {
  globalThis.fetch = async () => Response.json({ reply: "Bonjour !" });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.reply, "Bonjour !");
  assert.equal(typeof data.requestId, "string");
});

test("forwards the platform client IP and never sends cf-connecting-ip", async () => {
  let forwarded = null;
  globalThis.fetch = async (_url, init) => {
    forwarded = new Headers(init.headers);
    return Response.json({ reply: "Bonjour !" });
  };
  const response = await POST(
    jsonReq(validBody, {
      "x-forwarded-for": "203.0.113.42",
      "cf-connecting-ip": "198.51.100.77",
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(forwarded.get("x-forwarded-for"), "203.0.113.42");
  assert.equal(forwarded.get("cf-connecting-ip"), null);
});

test("forwards only the most recent messages", async () => {
  let forwarded;
  globalThis.fetch = async (_url, init) => {
    forwarded = JSON.parse(init.body);
    return Response.json({ reply: "ok" });
  };
  const messages = Array.from({ length: 20 }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `m${index}`,
  }));
  const response = await POST(jsonReq({ messages }));
  assert.equal(response.status, 200);
  const lines = forwarded.message.split("\n");
  assert.equal(lines.length, 8);
  assert.match(lines.at(-1), /m19$/);
});

test("caps the forwarded prompt length", async () => {
  let forwarded;
  globalThis.fetch = async (_url, init) => {
    forwarded = JSON.parse(init.body);
    return Response.json({ reply: "ok" });
  };
  const messages = [{ role: "user", content: "y".repeat(4000) }];
  const response = await POST(jsonReq({ messages }));
  assert.equal(response.status, 200);
  assert.ok(forwarded.message.length <= 1100);
});

test("maps upstream rate limiting to 429", async () => {
  globalThis.fetch = async () => Response.json({ error: "limited" }, { status: 429 });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 429);
});

test("an upstream failure answers in reduced mode instead of a bare 503", async () => {
  globalThis.fetch = async () => Response.json({ error: "unavailable" }, { status: 503 });
  const response = await POST(jsonReq(validBody));
  // The visitor gets a useful, honest answer; the outage stays visible to the
  // operator through the header, the payload and the smoke control.
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-engine-fallback"), "degraded-rules");
  const data = await response.json();
  assert.equal(data.degraded, true);
  assert.match(data.reply, /mode réduit|reduced mode/i);
});

test("a reduced-mode answer never costs a free message", async () => {
  globalThis.fetch = async () => {
    throw new Error("worker down");
  };
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("an empty upstream reply also falls back to reduced mode", async () => {
  globalThis.fetch = async () => Response.json({ reply: "   " });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).degraded, true);
});

test("an upstream timeout also answers in reduced mode", async () => {
  globalThis.fetch = async () => {
    const error = new Error("timeout");
    error.name = "TimeoutError";
    throw error;
  };
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).degraded, true);
});

test("a network error also answers in reduced mode", async () => {
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).degraded, true);
});

test("rejects an origin when the host cannot be verified", async () => {
  const response = await POST(jsonReq(validBody, { origin: "https://example.test" }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});
