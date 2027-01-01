import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AI_PROVIDERS,
  PROVIDER_KINDS,
  getProvider,
  providerIds,
} from "../lib/ai/providers/catalog.js";
import {
  PROVIDER_STATUS,
  resolveProviderState,
  summarizeProviders,
} from "../lib/ai/providers/status.js";

const OK_PROBE = {
  code: "PROVIDER_OK",
  ok: true,
  models: ["m-1", "m-2"],
  checkedAt: "2027-01-01T00:00:00.000Z",
};

test("the requested 20 providers are all catalogued exactly once", () => {
  const expected = [
    "openai",
    "anthropic",
    "google",
    "astra-6.3",
    "deepseek",
    "mistral",
    "meta",
    "azure-openai",
    "xai",
    "alibaba",
    "cohere",
    "perplexity",
    "nvidia",
    "huggingface",
    "together",
    "fireworks",
    "groq",
    "openrouter",
    "bedrock",
    "cloudflare-workers-ai",
  ];
  assert.equal(AI_PROVIDERS.length, expected.length);
  for (const id of expected) assert.ok(getProvider(id), `missing provider ${id}`);
  assert.equal(new Set(providerIds()).size, AI_PROVIDERS.length);
});

test("every catalogued provider is complete enough to be routed or refused", () => {
  for (const provider of AI_PROVIDERS) {
    assert.ok(provider.label, provider.id);
    assert.ok(Object.values(PROVIDER_KINDS).includes(provider.kind), provider.id);
    assert.ok(Array.isArray(provider.capabilities), provider.id);
    assert.ok(Array.isArray(provider.knownModels), provider.id);
    // Either the provider can be reached directly, or it declares why not.
    const hasEndpoint = Boolean(provider.baseUrl);
    const explained =
      Boolean(provider.hostedBy) ||
      Boolean(provider.requiresDeployment) ||
      Boolean(provider.requiresSigV4) ||
      Boolean(provider.requiresAccountId) ||
      Boolean(provider.identityUnconfirmed);
    assert.ok(
      hasEndpoint || explained,
      `${provider.id} has no endpoint and no explanation`,
    );
  }
});

test("Astra 6.3 stays unconfirmed instead of receiving an invented endpoint", () => {
  const astra = getProvider("astra-6.3");
  assert.equal(astra.baseUrl, null);
  assert.equal(astra.identityUnconfirmed, true);
  const state = resolveProviderState(astra, {
    env: { ASTRA_API_KEY: "x", ASTRA_BASE_URL: "https://astra.example" },
  });
  assert.equal(state.status, PROVIDER_STATUS.unconfirmed);
  assert.equal(state.reason, "PROVIDER_IDENTITY_UNCONFIRMED");
  assert.equal(state.canInfer, false);
});

test("Meta Llama declares a host instead of a first-party endpoint", () => {
  const meta = getProvider("meta");
  assert.equal(meta.baseUrl, null);
  assert.deepEqual(meta.hostedBy, ["together", "fireworks", "groq", "bedrock"]);
  const state = resolveProviderState(meta, { env: {} });
  assert.equal(state.status, PROVIDER_STATUS.unconfigured);
  assert.equal(state.reason, "PROVIDER_HAS_NO_FIRST_PARTY_API");
});

test("a provider without credentials is unconfigured and never inferable", () => {
  for (const provider of AI_PROVIDERS) {
    const state = resolveProviderState(provider, { env: {} });
    assert.notEqual(state.status, PROVIDER_STATUS.connected, provider.id);
    assert.equal(state.canInfer, false, provider.id);
    assert.equal(state.hasCredentials, false, provider.id);
  }
});

test("credentials alone produce configured, not connected", () => {
  const state = resolveProviderState(getProvider("openai"), {
    env: { OPENAI_API_KEY: "sk-test" },
  });
  assert.equal(state.status, PROVIDER_STATUS.configured);
  assert.equal(state.reason, "NOT_PROBED");
  assert.equal(state.canInfer, false);
});

test("only a passing probe reaches connected", () => {
  const state = resolveProviderState(getProvider("openai"), {
    env: { OPENAI_API_KEY: "sk-test" },
    probe: OK_PROBE,
  });
  assert.equal(state.status, PROVIDER_STATUS.connected);
  assert.equal(state.canInfer, true);
  assert.deepEqual(state.probe.models, ["m-1", "m-2"]);
  assert.equal(state.modelsAreHints, true);
});

test("a refused or rate-limited probe is rejected, not unreachable", () => {
  for (const code of ["PROVIDER_UNAUTHORIZED", "PROVIDER_RATE_LIMITED"]) {
    const state = resolveProviderState(getProvider("anthropic"), {
      env: { ANTHROPIC_API_KEY: "k" },
      probe: { code, ok: false, models: [] },
    });
    assert.equal(state.status, PROVIDER_STATUS.rejected);
    assert.equal(state.reason, code);
    assert.equal(state.canInfer, false);
  }
});

test("a failing probe is unreachable and keeps no misleading model list", () => {
  const state = resolveProviderState(getProvider("groq"), {
    env: { GROQ_API_KEY: "k" },
    probe: { code: "PROVIDER_TIMEOUT", ok: false, models: ["stale-model"] },
  });
  assert.equal(state.status, PROVIDER_STATUS.unreachable);
  assert.deepEqual(state.probe.models, []);
});

test("providers needing more than a key report incomplete, not ready", () => {
  const azure = resolveProviderState(getProvider("azure-openai"), {
    env: { AZURE_OPENAI_API_KEY: "k" },
  });
  assert.equal(azure.status, PROVIDER_STATUS.incomplete);
  assert.equal(azure.reason, "DEPLOYMENT_REQUIRED");

  const bedrock = resolveProviderState(getProvider("bedrock"), {
    env: { AWS_ACCESS_KEY_ID: "k" },
  });
  assert.equal(bedrock.status, PROVIDER_STATUS.incomplete);
  assert.equal(bedrock.reason, "CONNECTOR_NOT_IMPLEMENTED");
});

test("no credential ever appears in a resolved provider state", () => {
  const secret = "sk-super-secret-value-123";
  const state = resolveProviderState(getProvider("openai"), {
    env: { OPENAI_API_KEY: secret },
    probe: OK_PROBE,
  });
  assert.ok(!JSON.stringify(state).includes(secret));
});

test("the environment summary counts honestly and refuses readiness claims", () => {
  const summary = summarizeProviders({ env: {} });
  assert.equal(summary.counts.total, AI_PROVIDERS.length);
  assert.equal(summary.connectedCount, 0);
  assert.equal(summary.inferableCount, 0);
  assert.equal(summary.anyConfigured, false);
  // The sum of the individual states must equal the catalogue size.
  const bucketTotal = Object.entries(summary.counts)
    .filter(([key]) => key !== "total")
    .reduce((total, [, value]) => total + value, 0);
  assert.equal(bucketTotal, AI_PROVIDERS.length);
});

test("a single connected provider never turns the whole estate green", () => {
  const summary = summarizeProviders({
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OK_PROBE },
  });
  assert.equal(summary.connectedCount, 1);
  assert.equal(summary.anyConfigured, true);
  // Every other provider stays out of the connected bucket.
  const bucketTotal = Object.entries(summary.counts)
    .filter(([key]) => key !== "total")
    .reduce((total, [, value]) => total + value, 0);
  assert.equal(bucketTotal, AI_PROVIDERS.length);
  assert.equal(summary.counts.connected, 1);
});

test("resolving a provider is deterministic", () => {
  const first = resolveProviderState(getProvider("mistral"), {
    env: { MISTRAL_API_KEY: "k" },
  });
  const second = resolveProviderState(getProvider("mistral"), {
    env: { MISTRAL_API_KEY: "k" },
  });
  assert.deepEqual(first, second);
});
