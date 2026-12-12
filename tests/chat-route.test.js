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
test.afterEach(() => { globalThis.fetch = originalFetch; });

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
  const response = await POST(req(JSON.stringify({ messages: [{ role: "user", content: "x".repeat(33000) }] })));
  assert.equal(response.status, 413);
});
test("rejects invalid conversation", async () => {
  const response = await POST(jsonReq({ messages: [] }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_CONVERSATION");
});
test("returns a valid upstream reply", async () => {
  globalThis.fetch = async () => Response.json({ reply: "Bonjour !" });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).reply, "Bonjour !");
});
test("maps upstream rate limiting to 429", async () => {
  globalThis.fetch = async () => Response.json({ error: "limited" }, { status: 429 });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 429);
});
test("maps upstream failures to 503", async () => {
  globalThis.fetch = async () => Response.json({ error: "unavailable" }, { status: 503 });
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 503);
});
test("maps upstream timeout to 504", async () => {
  globalThis.fetch = async () => { const error = new Error("timeout"); error.name = "TimeoutError"; throw error; };
  const response = await POST(jsonReq(validBody));
  assert.equal(response.status, 504);
});
