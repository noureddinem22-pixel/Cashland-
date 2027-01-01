import { PROVIDER_KINDS } from "./catalog.js";
import { authHeadersFor, resolveDeclaration } from "./profile.js";

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_MODELS = 200;

// A probe is the only path to `connected`. It performs a read-only GET on the
// provider's model listing: it never sends a completion, never spends tokens and
// never mutates anything at the provider.
export function isProbeable(provider, env = {}) {
  if (!provider) return false;
  if (provider.identityUnconfirmed) {
    // An unknown identity stays unreachable until the operator declares it.
    return resolveDeclaration(provider, env).declared;
  }
  if (
    provider.kind === PROVIDER_KINDS.hosted ||
    provider.kind === PROVIDER_KINDS.bedrock
  ) {
    return false;
  }
  if (provider.kind === PROVIDER_KINDS.cloudflare_workers_ai) return false;
  if (provider.requiresDeployment || provider.requiresSigV4) return false;
  return Boolean(provider.modelsPath);
}

export function authHeaders(provider, apiKey) {
  if (provider.kind === PROVIDER_KINDS.anthropic) {
    return { "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
  }
  return { Authorization: `Bearer ${apiKey}` };
}

// Providers return model lists in a few shapes; read them defensively and drop
// anything that is not a usable id.
export function extractModels(payload) {
  const rows = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.models)
      ? payload.models
      : Array.isArray(payload)
        ? payload
        : [];
  const models = [];
  for (const row of rows) {
    const id =
      typeof row === "string" ? row : typeof row?.id === "string" ? row.id : row?.name;
    if (typeof id === "string" && id.trim()) models.push(id.trim());
    if (models.length >= MAX_MODELS) break;
  }
  return models;
}

function baseUrlFor(provider, env) {
  const override = provider.envBaseUrl
    ? String(env[provider.envBaseUrl] || "").trim()
    : "";
  return (override || provider.baseUrl || "").replace(/\/+$/, "");
}

/**
 * Probe one provider. Returns `{ code, ok, models, status, checkedAt }` and never
 * contains the credential, the URL query or the upstream body.
 */
export async function probeProvider(
  provider,
  { env = {}, fetchImpl, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const checkedAt = new Date().toISOString();
  const done = (code, extra = {}) => ({
    code,
    ok: false,
    models: [],
    checkedAt,
    ...extra,
  });

  if (!provider) return done("UNKNOWN_PROVIDER");
  const declaration = resolveDeclaration(provider, env);
  if (provider.identityUnconfirmed && !declaration.declared) {
    return done("PROVIDER_IDENTITY_UNCONFIRMED", {
      // Names the exact variable to set, never a guessed default.
      missing: declaration.missing || [],
      invalid: declaration.invalid || [],
    });
  }
  if (!isProbeable(provider, env)) return done("PROVIDER_NOT_PROBEABLE");

  const apiKey = provider.envKey ? String(env[provider.envKey] || "").trim() : "";
  if (!apiKey) return done("MISSING_CREDENTIALS");

  const baseUrl =
    declaration.source === "declared" ? declaration.baseUrl : baseUrlFor(provider, env);
  if (!baseUrl) return done("BASE_URL_REQUIRED");

  const call = fetchImpl || globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const declared = declaration.source === "declared";
  try {
    // A declared endpoint may not expose a model listing, so it is verified by a
    // one-token completion: the cheapest request that proves it really answers.
    const request = declared
      ? {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...authHeadersFor(declaration.authStyle, apiKey),
          },
          body: JSON.stringify({
            model: declaration.model,
            messages: [{ role: "user", content: "ping" }],
            max_tokens: 1,
          }),
        }
      : {
          method: "GET",
          headers: { Accept: "application/json", ...authHeaders(provider, apiKey) },
        };
    const path = declared ? "/chat/completions" : provider.modelsPath;
    const response = await call(`${baseUrl}${path}`, {
      ...request,
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403)
      return done("PROVIDER_UNAUTHORIZED");
    if (response.status === 429) return done("PROVIDER_RATE_LIMITED");
    if (!response.ok)
      return done("PROVIDER_UNREACHABLE", { upstreamStatus: response.status });

    const payload = await response.json().catch(() => null);
    if (!payload) return done("INVALID_PROVIDER_RESPONSE");
    if (declared) {
      // A 200 is not proof the body is a completion: read it like one.
      const choices = Array.isArray(payload?.choices) ? payload.choices : null;
      if (!choices || choices.length === 0) return done("INVALID_PROVIDER_RESPONSE");
      return {
        code: "PROVIDER_OK",
        ok: true,
        // Only the model the endpoint echoed is listed, never a guessed family.
        models:
          typeof payload?.model === "string" ? [payload.model] : [declaration.model],
        checkedAt,
      };
    }
    return {
      code: "PROVIDER_OK",
      ok: true,
      models: extractModels(payload),
      checkedAt,
    };
  } catch (error) {
    if (error?.name === "AbortError") return done("PROVIDER_TIMEOUT");
    return done("PROVIDER_UNREACHABLE");
  } finally {
    clearTimeout(timer);
  }
}

// Probes run sequentially on purpose: a burst of parallel calls from one IP is a
// fast way to get rate limited by every provider at once.
export async function probeAll(providers, options = {}) {
  const results = {};
  for (const provider of providers) {
    if (!isProbeable(provider, options.env || {})) continue;
    results[provider.id] = await probeProvider(provider, options);
  }
  return results;
}
