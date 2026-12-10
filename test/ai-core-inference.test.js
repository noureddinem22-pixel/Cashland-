import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/ai-core/inference/route.js";

function makeRequest(body, token = "") {
  return new Request("https://example.test/api/ai-core/inference", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });
}

test("inference gateway fails closed when its internal token is not configured", async () => {
  const previous = process.env.AI_CORE_INTERNAL_TOKEN;
  delete process.env.AI_CORE_INTERNAL_TOKEN;
  try {
    const response = await POST(makeRequest({ messages: [{ role: "user", content: "test" }] }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, "AI_CORE_AUTH_NOT_CONFIGURED");
  } finally {
    if (previous === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previous;
  }
});

test("inference gateway rejects an invalid bearer token", async () => {
  const previous = process.env.AI_CORE_INTERNAL_TOKEN;
  process.env.AI_CORE_INTERNAL_TOKEN = "test-secret-value";
  try {
    const response = await POST(makeRequest({ messages: [{ role: "user", content: "test" }] }, "wrong-token"));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, "UNAUTHORIZED");
  } finally {
    if (previous === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previous;
  }
});

test("inference gateway remains disabled even with a valid token unless explicitly enabled", async () => {
  const previousToken = process.env.AI_CORE_INTERNAL_TOKEN;
  const previousEnabled = process.env.AI_CORE_INFERENCE_ENABLED;
  process.env.AI_CORE_INTERNAL_TOKEN = "test-secret-value";
  process.env.AI_CORE_INFERENCE_ENABLED = "false";
  try {
    const response = await POST(makeRequest({ messages: [{ role: "user", content: "test" }] }, "test-secret-value"));
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "AI_CORE_INFERENCE_DISABLED");
  } finally {
    if (previousToken === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previousToken;
    if (previousEnabled === undefined) delete process.env.AI_CORE_INFERENCE_ENABLED;
    else process.env.AI_CORE_INFERENCE_ENABLED = previousEnabled;
  }
});
