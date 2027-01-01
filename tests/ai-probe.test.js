import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { getProvider } from "../lib/ai/providers/catalog.js";
import {
  authHeaders,
  extractModels,
  isProbeable,
  probeProvider,
} from "../lib/ai/providers/probe.js";
import { handleProbe } from "../lib/ai/handler.js";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("only providers with a reachable model listing are probeable", () => {
  assert.equal(isProbeable(getProvider("openai")), true);
  assert.equal(isProbeable(getProvider("anthroptic")), false);
  // Explicit refusals: nothing is sent to these from a page load.
  assert.equal(isProbeable(getProvider("meta")), false);
  assert.equal(isProbeable(getProvider("bedrock")), false);
  assert.equal(isProbeable(getProvider("cloudflare-workers-ai")), false);
  assert.equal(isProbeable(getProvider("astra-6.3")), false);
  assert.equal(isProbeable(getProvider("azure-openai")), false);
});

test("auth header matches the provider request shape", () => {
  assert.deepEqual(authHeaders(getProvider("anthropic"), "k"), {
    "x-api-key": "k",
    "anthropic-version": "2023-06-01",
  });
  assert.deepEqual(authHeaders(getProvider("openai"), "k"), {
    Authorization: "Bearer k",
  });
});

test("model lists are read from the shapes providers actually return", () => {
  assert.deepEqual(extractModels({ data: [{ id: "a" }, { id: "b" }] }), ["a", "b"]);
  assert.deepEqual(extractModels({ models: [{ name: "c" }] }), ["c"]);
  assert.deepEqual(extractModels(["d", "e"]), ["d", "e"]);
  assert.deepEqual(extractModels({ data: [{ id: "" }, { nope: 1 }, "f"] }), ["f"]);
  assert.deepEqual(extractModels(null), []);
});

test("a 200 listing reaches PROVIDER_OK with the live models", async () => {
  let seenUrl = null;
  let seenAuth = null;
  const probe = await probeProvider(getProvider("openai"), {
    env: { OPENAI_API_KEY: "sk-test" },
    fetchImpl: async (url, init) => {
      seenUrl = url;
      seenAuth = init.headers.Authorization;
      return jsonResponse({ data: [{ id: "gpt-4o" }, { id: "gpt-4o-mini" }] });
    },
  });
  assert.equal(seenUrl, "https://api.openai.com/v1/models");
  assert.equal(seenAuth, "Bearer sk-test");
  assert.equal(probe.code, "PROVIDER_OK");
  assert.equal(probe.ok, true);
  assert.deepEqual(probe.models, ["gpt-4o", "gpt-4o-mini"]);
});

test("a base URL override replaces the default endpoint", async () => {
  let seenUrl = null;
  await probeProvider(getProvider("groq"), {
    env: { GROQ_API_KEY: "k", GROQ_BASE_URL: "https://proxy.example/v1/" },
    fetchImpl: async (url) => {
      seenUrl = url;
      return jsonResponse({ data: [] });
    },
  });
  assert.equal(seenUrl, "https://proxy.example/v1/models");
});

test("upstream refusals map to stable codes, not to a crash", async () => {
  const cases = [
    [401, "PROVIDER_UNAUTHORIZED"],
    [403, "PROVIDER_UNAUTHORIZED"],
    [429, "PROVIDER_RATE_LIMITED"],
    [500, "PROVIDER_UNREACHABLE"],
    [503, "PROVIDER_UNREACHABLE"],
  ];
  for (const [status, expected] of cases) {
    const probe = await probeProvider(getProvider("deepseek"), {
      env: { DEEPSEEK_API_KEY: "k" },
      fetchImpl: async () => new Response("nope", { status }),
    });
    assert.equal(probe.code, expected, `status ${status}`);
    assert.equal(probe.ok, false);
    assert.deepEqual(probe.models, []);
  }
});

test("a network failure and a timeout are reported as such", async () => {
  const thrown = await probeProvider(getProvider("mistral"), {
    env: { MISTRAL_API_KEY: "k" },
    fetchImpl: async () => {
      throw new Error("ECONNREFUSED");
    },
  });
  assert.equal(thrown.code, "PROVIDER_UNREACHABLE");

  const timedOut = await probeProvider(getProvider("mistral"), {
    env: { MISTRAL_API_KEY: "k" },
    fetchImpl: async () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      throw error;
    },
  });
  assert.equal(timedOut.code, "PROVIDER_TIMEOUT");
});

test("an unreadable body is reported, not treated as success", async () => {
  const probe = await probeProvider(getProvider("cohere"), {
    env: { COHERE_API_KEY: "k" },
    fetchImpl: async () => new Response("not json", { status: 200 }),
  });
  assert.equal(probe.code, "INVALID_PROVIDER_RESPONSE");
  assert.equal(probe.ok, false);
});

test("a probe never sends a request without credentials", async () => {
  let called = false;
  const probe = await probeProvider(getProvider("openai"), {
    env: {},
    fetchImpl: async () => {
      called = true;
      return jsonResponse({ data: [] });
    },
  });
  assert.equal(called, false);
  assert.equal(probe.code, "MISSING_CREDENTIALS");
});

test("a probe is a read-only GET: it never posts a completion", async () => {
  const methods = [];
  await probeProvider(getProvider("together"), {
    env: { TOGETHER_API_KEY: "k" },
    fetchImpl: async (_url, init) => {
      methods.push(init.method);
      return jsonResponse({ data: [] });
    },
  });
  assert.deepEqual(methods, ["GET"]);
});

test("the probe response carries no credential", async () => {
  const secret = "sk-live-do-not-leak-42";
  globalThis.fetch = async () => jsonResponse({ data: [{ id: "m" }] });
  const { payload } = await handleProbe({
    body: { provider: "openai" },
    env: { OPENAI_API_KEY: secret },
  });
  assert.ok(!JSON.stringify(payload).includes(secret));
  assert.equal(payload.probe.ok, true);
});

test("handleProbe refuses an unknown provider with a stable code", async () => {
  const { status, payload } = await handleProbe({
    body: { provider: "not-a-provider" },
    env: {},
  });
  assert.equal(status, 404);
  assert.equal(payload.code, "UNKNOWN_PROVIDER");
});

test("handleProbe answers honestly for a provider with no test endpoint", async () => {
  const { status, payload } = await handleProbe({
    body: { provider: "bedrock" },
    env: { AWS_ACCESS_KEY_ID: "k" },
  });
  assert.equal(status, 200);
  assert.equal(payload.probe.code, "PROVIDER_NOT_PROBEABLE");
  assert.equal(payload.probe.ok, false);
  assert.notEqual(payload.state.status, "connected");
});

test("handleProbe reports the real latency of the probe itself", async () => {
  const { payload } = await handleProbe({
    body: { provider: "openai" },
    env: { OPENAI_API_KEY: "k" },
    fetchImpl: async () => jsonResponse({ data: [] }),
  });
  assert.equal(typeof payload.probeLatencyMs, "number");
  assert.ok(payload.probeLatencyMs >= 0);
});
