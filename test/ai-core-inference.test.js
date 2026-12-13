import test from "node:test";
import assert from "node:assert/strict";
import { POST as inferencePost } from "../app/api/ai-core/inference/route.js";
import { POST as tasksPost } from "../app/api/ai-core/tasks/route.js";

function makeRequest(url, body, token = "") {
  return new Request(url, {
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
    const response = await inferencePost(makeRequest("https://example.test/api/ai-core/inference", {
      messages: [{ role: "user", content: "test" }]
    }));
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
    const response = await inferencePost(makeRequest("https://example.test/api/ai-core/inference", {
      messages: [{ role: "user", content: "test" }]
    }, "wrong-token"));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, "UNAUTHORIZED");
  } finally {
    if (previous === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previous;
  }
});

test("inference gateway remains disabled unless explicitly enabled", async () => {
  const previousToken = process.env.AI_CORE_INTERNAL_TOKEN;
  const previousEnabled = process.env.AI_CORE_INFERENCE_ENABLED;
  process.env.AI_CORE_INTERNAL_TOKEN = "test-secret-value";
  process.env.AI_CORE_INFERENCE_ENABLED = "false";
  try {
    const response = await inferencePost(makeRequest("https://example.test/api/ai-core/inference", {
      messages: [{ role: "user", content: "test" }]
    }, "test-secret-value"));
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "AI_CORE_INFERENCE_DISABLED");
  } finally {
    if (previousToken === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previousToken;
    if (previousEnabled === undefined) delete process.env.AI_CORE_INFERENCE_ENABLED;
    else process.env.AI_CORE_INFERENCE_ENABLED = previousEnabled;
  }
});

test("task creation requires a trusted actor subject before database access", async () => {
  const previousToken = process.env.AI_CORE_INTERNAL_TOKEN;
  const previousEnabled = process.env.AI_CORE_DATABASE_ENABLED;
  process.env.AI_CORE_INTERNAL_TOKEN = "test-secret-value";
  process.env.AI_CORE_DATABASE_ENABLED = "true";
  try {
    const response = await tasksPost(makeRequest("https://example.test/api/ai-core/tasks", {
      tenantId: "2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10",
      taskType: "test.task",
      payload: {}
    }, "test-secret-value"));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "INVALID_ACTOR_SUBJECT");
  } finally {
    if (previousToken === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previousToken;
    if (previousEnabled === undefined) delete process.env.AI_CORE_DATABASE_ENABLED;
    else process.env.AI_CORE_DATABASE_ENABLED = previousEnabled;
  }
});

test("task creation rejects missing internal authentication", async () => {
  const previousEnabled = process.env.AI_CORE_DATABASE_ENABLED;
  const previousToken = process.env.AI_CORE_INTERNAL_TOKEN;
  process.env.AI_CORE_DATABASE_ENABLED = "true";
  delete process.env.AI_CORE_INTERNAL_TOKEN;
  try {
    const response = await tasksPost(makeRequest("https://example.test/api/ai-core/tasks", {}, ""));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, "UNAUTHORIZED");
  } finally {
    if (previousEnabled === undefined) delete process.env.AI_CORE_DATABASE_ENABLED;
    else process.env.AI_CORE_DATABASE_ENABLED = previousEnabled;
    if (previousToken === undefined) delete process.env.AI_CORE_INTERNAL_TOKEN;
    else process.env.AI_CORE_INTERNAL_TOKEN = previousToken;
  }
});
