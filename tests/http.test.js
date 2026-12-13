import test from "node:test";
import assert from "node:assert/strict";
import { HttpError, readJsonBody } from "../lib/http.js";

function jsonRequest(value, headers = {}) {
  return new Request("https://example.test/", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: value,
  });
}

test("parses a JSON body", async () => {
  assert.deepEqual(await readJsonBody(jsonRequest('{"a":1}')), { a: 1 });
});

test("rejects an oversized declared body before reading", async () => {
  await assert.rejects(
    readJsonBody(jsonRequest("{}", { "content-length": "20000" }), {
      maxBytes: 1024,
    }),
    (error) => error instanceof HttpError && error.code === "REQUEST_TOO_LARGE"
  );
});

test("rejects an oversized streamed body", async () => {
  await assert.rejects(
    readJsonBody(jsonRequest(JSON.stringify({ pad: "x".repeat(2000) })), {
      maxBytes: 1024,
    }),
    (error) => error instanceof HttpError && error.code === "REQUEST_TOO_LARGE"
  );
});

test("rejects malformed JSON", async () => {
  await assert.rejects(
    readJsonBody(jsonRequest("{")),
    (error) => error instanceof HttpError && error.code === "INVALID_JSON"
  );
});

test("rejects a missing body", async () => {
  await assert.rejects(
    readJsonBody(
      new Request("https://example.test/", {
        method: "POST",
        headers: { "content-type": "application/json" },
      })
    ),
    (error) => error instanceof HttpError && error.code === "INVALID_JSON"
  );
});
