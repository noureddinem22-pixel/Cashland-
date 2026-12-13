import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameOrigin } from "../lib/origin.js";

function request(headers = {}) {
  return new Request("https://dahka.test/api/chat", { headers });
}

test("accepts requests without an Origin header", () => {
  assert.equal(isSameOrigin(request()), true);
});

test("accepts a same-origin request using x-forwarded-host", () => {
  assert.equal(
    isSameOrigin(
      request({
        origin: "https://dahka.test",
        "x-forwarded-host": "dahka.test",
      }),
    ),
    true,
  );
});

test("accepts a same-origin request using host", () => {
  assert.equal(
    isSameOrigin(request({ origin: "https://dahka.test", host: "dahka.test" })),
    true,
  );
});

test("rejects a cross-origin request", () => {
  assert.equal(
    isSameOrigin(
      request({
        origin: "https://evil.test",
        "x-forwarded-host": "dahka.test",
      }),
    ),
    false,
  );
});

test("rejects an origin when no host header is present", () => {
  assert.equal(isSameOrigin(request({ origin: "https://dahka.test" })), false);
});

test("rejects a malformed origin", () => {
  assert.equal(
    isSameOrigin(
      request({
        origin: "not-a-url",
        "x-forwarded-host": "dahka.test",
      }),
    ),
    false,
  );
});
