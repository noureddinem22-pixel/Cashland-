import { AI_PROVIDERS, PROVIDER_KINDS } from "./catalog.js";
import { hasAdapter } from "./adapters.js";
import { resolveDeclaration } from "./profile.js";

// A provider's lifecycle is deliberately narrow. `connected` cannot be reached
// from configuration alone: it requires a probe result carrying ok: true.
export const PROVIDER_STATUS = Object.freeze({
  connected: "connected", // probe returned 200 and listed models
  configured: "configured", // credentials present, never probed
  rejected: "rejected", // probe was refused (401/403) or rate limited
  unreachable: "unreachable", // probe failed: timeout, DNS, 5xx
  incomplete: "incomplete", // needs more than a key (deployment, SigV4, host)
  unconfirmed: "unconfirmed", // no public technical identity to test
  unconfigured: "unconfigured", // no credentials at all
});

const CONFIGURED_STATUSES = new Set([
  PROVIDER_STATUS.connected,
  PROVIDER_STATUS.configured,
]);

function baseUrlFor(provider, env) {
  const override = provider.envBaseUrl
    ? String(env[provider.envBaseUrl] || "").trim()
    : "";
  const url = override || provider.baseUrl || "";
  return url.replace(/\/+$/, "");
}

/**
 * Resolve the honest state of one provider from the environment plus an optional
 * probe result. `probe` is `{ code, ok, models }` produced by probeProvider().
 */
export function resolveProviderState(provider, { env = {}, probe = null } = {}) {
  const state = {
    id: provider.id,
    label: provider.label,
    kind: provider.kind,
    capabilities: provider.capabilities,
    knownModels: provider.knownModels,
    // Hints are labelled as such so no UI can present them as live truth.
    modelsAreHints: true,
    baseUrl: baseUrlFor(provider, env) || null,
    hasCredentials: false,
    status: PROVIDER_STATUS.unconfigured,
    reason: null,
    probe: probe
      ? {
          code: probe.code,
          ok: probe.ok === true,
          checkedAt: probe.checkedAt || null,
          modelCount: Array.isArray(probe.models) ? probe.models.length : null,
          // Live models are only kept when the probe actually succeeded.
          models: probe.ok === true && Array.isArray(probe.models) ? probe.models : [],
        }
      : null,
    // The request shape this provider needs. `openai_compatible` is the only
    // shape with a written caller in this repo (lib/ai/gateway.js), which is why
    // a native Anthropic or Cohere provider stays callable:false below.
    callerShape: callerShapeFor(provider),
    // Never true here: connectors are written per provider, not assumed.
    canInfer: false,
  };

  if (provider.identityUnconfirmed) {
    // An unknown identity is unreachable until the operator declares it, and the
    // state names the exact variable to set instead of a vague "unconfirmed".
    const declaration = resolveDeclaration(provider, env);
    if (!declaration.declared) {
      state.status = PROVIDER_STATUS.unconfirmed;
      state.reason = "PROVIDER_IDENTITY_UNCONFIRMED";
      state.missingDeclaration = declaration.missing || [];
      state.invalidDeclaration = declaration.invalid || [];
      return state;
    }
    state.declaredProfile = true;
    state.baseUrl = declaration.baseUrl;
  }

  if (provider.kind === PROVIDER_KINDS.hosted) {
    state.status = PROVIDER_STATUS.unconfigured;
    state.reason = "PROVIDER_HAS_NO_FIRST_PARTY_API";
    return state;
  }

  const hasKey = Boolean(provider.envKey && String(env[provider.envKey] || "").trim());
  state.hasCredentials = hasKey;

  if (!hasKey) {
    state.status = PROVIDER_STATUS.unconfigured;
    state.reason = "MISSING_CREDENTIALS";
    return state;
  }

  if (
    provider.requiresDeployment ||
    provider.requiresSigV4 ||
    provider.requiresAccountId ||
    !state.baseUrl
  ) {
    state.status = PROVIDER_STATUS.incomplete;
    state.reason = provider.requiresSigV4
      ? "CONNECTOR_NOT_IMPLEMENTED"
      : provider.requiresDeployment
        ? "DEPLOYMENT_REQUIRED"
        : provider.requiresAccountId
          ? "ACCOUNT_ID_REQUIRED"
          : "BASE_URL_REQUIRED";
    return state;
  }

  if (probe) {
    if (probe.ok === true) {
      state.status = PROVIDER_STATUS.connected;
      state.reason = null;
    } else if (
      probe.code === "PROVIDER_UNAUTHORIZED" ||
      probe.code === "PROVIDER_RATE_LIMITED"
    ) {
      state.status = PROVIDER_STATUS.rejected;
      state.reason = probe.code;
    } else {
      state.status = PROVIDER_STATUS.unreachable;
      state.reason = probe.code || "PROVIDER_UNREACHABLE";
    }
    // Credentials plus a passing probe still do not grant inference: a caller
    // must exist for this kind of API.
    state.canInfer = state.status === PROVIDER_STATUS.connected && hasCaller(provider);
    return state;
  }

  state.status = PROVIDER_STATUS.configured;
  state.reason = "NOT_PROBED";
  return state;
}

// Providers whose request/response shape is already implemented somewhere.
export function hasCaller(provider) {
  return hasAdapter(callerShapeFor(provider));
}

// The request shape a provider needs. Bedrock (SigV4) and Cloudflare
// (account-scoped) map to shapes with no adapter, so they stay non-routable.
export function callerShapeFor(provider) {
  if (provider.kind === PROVIDER_KINDS.anthropic) return "anthropic_messages";
  if (provider.kind === PROVIDER_KINDS.cohere) return "cohere_chat";
  if (provider.kind === PROVIDER_KINDS.bedrock) return "aws_sigv4";
  if (provider.kind === PROVIDER_KINDS.cloudflare_workers_ai) return "cloudflare_ai";
  if (provider.kind === PROVIDER_KINDS.google) return "google_gemini";
  return "openai_compatible";
}

export function summarizeProviders({ env = {}, probes = {} } = {}) {
  const providers = AI_PROVIDERS.map((provider) =>
    resolveProviderState(provider, { env, probe: probes[provider.id] || null }),
  );
  const counts = { total: providers.length };
  for (const status of Object.values(PROVIDER_STATUS)) {
    counts[status] = providers.filter((provider) => provider.status === status).length;
  }
  return {
    fetchedAt: new Date().toISOString(),
    providers,
    counts,
    // The control center must never display a connection count as readiness.
    connectedCount: counts[PROVIDER_STATUS.connected],
    inferableCount: providers.filter((provider) => provider.canInfer).length,
    anyConfigured: providers.some((provider) => CONFIGURED_STATUSES.has(provider.status)),
  };
}
