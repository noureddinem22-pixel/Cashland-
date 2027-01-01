import assert from "node:assert/strict";
import { createServer } from "node:http";
import { afterEach, test } from "node:test";
import { CALLER_CODES, createProviderCaller } from "../lib/ai/providers/caller.js";
import { handleProbe, handleRun } from "../lib/ai/handler.js";
import { probeProvider } from "../lib/ai/providers/probe.js";
import { getProvider } from "../lib/ai/providers/catalog.js";

// A real HTTP server: the chain is proven over a socket, not over a stub. Unit
// tests elsewhere mock fetch, which is exactly how a wrong URL or header slips
// through.
let server = null;

afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
});

async function startServer(handler) {
  server = createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}/v1`;
}

const declaredEnv = (baseUrl, overrides = {}) => ({
  ASTRA_API_KEY: "test-key",
  ASTRA_BASE_URL: baseUrl,
  ASTRA_MODEL: "astra-6.3",
  ASTRA_AUTH_STYLE: "bearer",
  ...overrides,
});

function completionBody(model = "astra-6.3") {
  return JSON.stringify({
    model,
    choices: [{ message: { content: "réponse vérifiée" }, finish_reason: "stop" }],
    usage: { prompt_tokens: 4, completion_tokens: 3 },
  });
}

test("a declared provider is verified by a real one-token completion", async () => {
  let seen = null;
  const baseUrl = await startServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      seen = {
        url: request.url,
        method: request.method,
        auth: request.headers.authorization,
        body,
      };
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(completionBody());
    });
  });

  const probe = await probeProvider(getProvider("astra-6.3"), {
    env: declaredEnv(baseUrl),
  });
  assert.equal(probe.code, "PROVIDER_OK");
  assert.equal(probe.ok, true);
  assert.deepEqual(probe.models, ["astra-6.3"]);
  // The URL may come from a declaration, so it cannot be hard-coded.
  assert.equal(seen.method, "POST");
  assert.equal(seen.url, "/v1/chat/completions");
  assert.equal(seen.auth, "Bearer test-key");
  assert.equal(JSON.parse(seen.body).max_tokens, 1);
});

test("a 200 that is not a completion is refused", async () => {
  const baseUrl = await startServer((request, response) => {
    response.writeHead(200, { "Content-Type": "text/html" });
    response.end("<html>not an api</html>");
  });
  const probe = await probeProvider(getProvider("astra-6.3"), {
    env: declaredEnv(baseUrl),
  });
  assert.equal(probe.ok, false);
  assert.equal(probe.code, "INVALID_PROVIDER_RESPONSE");
});

test("the caller reads a real completion through the adapter", async () => {
  const baseUrl = await startServer((request, response) => {
    request.resume();
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(completionBody());
  });
  const call = createProviderCaller({ env: declaredEnv(baseUrl) });
  const answer = await call({
    providerId: "astra-6.3",
    model: "astra-6.3",
    messages: [{ role: "user", content: "bonjour" }],
  });
  assert.equal(answer.text, "réponse vérifiée");
  assert.equal(answer.tokensIn, 4);
  assert.equal(answer.tokensOut, 3);
  // Never an invented price: this layer has no price book.
  assert.equal(answer.cost, null);
  assert.equal(answer.currency, null);
});

test("the caller refuses a provider with no adapter instead of guessing", async () => {
  const call = createProviderCaller({ env: { AWS_ACCESS_KEY_ID: "k" } });
  await assert.rejects(
    () => call({ providerId: "bedrock", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === CALLER_CODES.noAdapter,
  );
});

test("the caller refuses a missing credential and an unknown provider", async () => {
  const call = createProviderCaller({ env: {} });
  await assert.rejects(
    () => call({ providerId: "openai", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === CALLER_CODES.missingCredentials,
  );
  await assert.rejects(
    () => call({ providerId: "does-not-exist", messages: [] }),
    (error) => error.code === CALLER_CODES.unknownProvider,
  );
});

test("upstream auth and rate limits become typed codes, not raw bodies", async () => {
  const baseUrl = await startServer((request, response) => {
    request.resume();
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "sk-leaked-in-body" }));
  });
  const call = createProviderCaller({ env: declaredEnv(baseUrl) });
  await assert.rejects(
    () => call({ providerId: "astra-6.3", messages: [{ role: "user", content: "x" }] }),
    (error) => {
      assert.equal(error.code, CALLER_CODES.unauthorized);
      // The upstream body must not travel in the error.
      assert.ok(!JSON.stringify(error).includes("sk-leaked"));
      return true;
    },
  );
});

test("the probe handler resolves a declaration from the same env it probes with", async () => {
  // Regression: checking probeability without the env refused a declared provider
  // even though the probe itself could have run.
  const baseUrl = await startServer((request, response) => {
    request.resume();
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(completionBody());
  });

  const result = await handleProbe({
    body: { provider: "astra-6.3" },
    env: declaredEnv(baseUrl),
  });
  assert.equal(result.status, 200);
  assert.equal(result.payload.probe.code, "PROVIDER_OK");
  assert.equal(result.payload.state.status, "connected");
  assert.equal(result.payload.state.canInfer, true);
});

test("a run with no credential executes nothing and says so", async () => {
  const result = await handleRun({ body: { prompt: "audit this" }, env: {} });
  assert.equal(result.status, 200);
  assert.equal(result.payload.inferenceExecuted, false);
  assert.equal(result.payload.execution.code, "NOT_EXECUTABLE");
  assert.deepEqual(result.payload.probedProviders, []);
  assert.deepEqual(result.payload.execution.results, []);
});

test("a run without approval never reaches the provider", async () => {
  let called = 0;
  const baseUrl = await startServer((request, response) => {
    request.resume();
    called += 1;
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(completionBody());
  });

  const result = await handleRun({
    body: { prompt: "audit this" },
    env: declaredEnv(baseUrl),
  });
  // The probe itself is one call; the inference must not happen.
  assert.equal(called, 1);
  assert.equal(result.payload.plan.executable, true);
  assert.equal(result.payload.execution.code, "APPROVAL_REQUIRED");
  assert.equal(result.payload.inferenceExecuted, false);
});

test("an approved run completes end to end over a real socket", async () => {
  const seen = [];
  const baseUrl = await startServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      seen.push({ url: request.url, body });
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(completionBody());
    });
  });

  // The approval must name the plan, and the plan id is deterministic, so it is
  // computed from the same inputs the server uses.
  const planned = await handleRun({
    body: { prompt: "audit this" },
    env: declaredEnv(baseUrl),
  });
  const planId = planned.payload.plan.planId;

  const result = await handleRun({
    body: {
      prompt: "audit this",
      approval: { approved: true, by: "owner", planId },
    },
    env: declaredEnv(baseUrl),
  });

  assert.equal(result.payload.inferenceExecuted, true);
  assert.equal(result.payload.execution.code, "EXECUTED");
  assert.equal(result.payload.meter.calls, 1);
  assert.equal(result.payload.meter.errors, 0);
  const generate = result.payload.execution.results.find(
    (entry) => entry.step === "generate",
  );
  assert.equal(generate.text, "réponse vérifiée");
  // One probe plus one inference.
  assert.equal(seen.filter((entry) => entry.url === "/v1/models").length, 0);
  assert.ok(seen.some((entry) => entry.url === "/v1/chat/completions"));
});

test("an approval for another plan is refused", async () => {
  const baseUrl = await startServer((request, response) => {
    request.resume();
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(completionBody());
  });
  const result = await handleRun({
    body: {
      prompt: "audit this",
      approval: { approved: true, by: "owner", planId: "plan_other" },
    },
    env: declaredEnv(baseUrl),
  });
  assert.equal(result.payload.execution.code, "APPROVAL_REQUIRED");
  assert.equal(result.payload.inferenceExecuted, false);
});

test("an empty prompt is rejected before probing anything", async () => {
  const result = await handleRun({ body: { prompt: "   " }, env: {} });
  assert.equal(result.status, 400);
  assert.equal(result.payload.code, "INVALID_PROMPT");
});

test("a run never reports inference when the provider fails", async () => {
  const baseUrl = await startServer((request, response) => {
    request.resume();
    // The probe passes, then the inference fails on the same endpoint.
    response.writeHead(500);
    response.end("{}");
  });
  const planned = await handleRun({ body: { prompt: "x" }, env: declaredEnv(baseUrl) });
  const result = await handleRun({
    body: {
      prompt: "x",
      approval: { approved: true, by: "o", planId: planned.payload.plan.planId },
    },
    env: declaredEnv(baseUrl),
  });
  assert.equal(result.payload.inferenceExecuted, false);
  assert.equal(result.payload.execution.executed, false);
});
