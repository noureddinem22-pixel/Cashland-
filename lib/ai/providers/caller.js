// The real transport for an inference call.
//
// Everything above this layer is pure: the planner decides, the executor
// orchestrates, the adapters shape the request. This module is the only place
// where a credential is attached to a real HTTP request, and it refuses to do so
// for a provider whose API shape has no written adapter.
//
// Failures are typed codes, never a raw upstream body: an error must not carry a
// key, a URL query or a provider stack.

import { getProvider } from "./catalog.js";
import { adapterFor } from "./adapters.js";
import { callerShapeFor } from "./status.js";
import { resolveDeclaration, authHeadersFor } from "./profile.js";

const DEFAULT_TIMEOUT_MS = 25_000;

export const CALLER_CODES = Object.freeze({
  unknownProvider: "UNKNOWN_PROVIDER",
  noAdapter: "PROVIDER_NO_ADAPTER",
  missingCredentials: "MISSING_CREDENTIALS",
  baseUrlRequired: "BASE_URL_REQUIRED",
  unauthorized: "PROVIDER_UNAUTHORIZED",
  rateLimited: "PROVIDER_RATE_LIMITED",
  unreachable: "PROVIDER_UNREACHABLE",
  invalidResponse: "INVALID_PROVIDER_RESPONSE",
  timeout: "PROVIDER_TIMEOUT",
});

function callerError(code, extra = {}) {
  const error = new Error(code);
  error.code = code;
  Object.assign(error, extra);
  return error;
}

function credentialHeaders({ provider, declaration, apiKey }) {
  if (declaration.source === "declared") {
    return authHeadersFor(declaration.authStyle, apiKey);
  }
  if (provider.kind === "anthropic") {
    return { "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
  }
  return { Authorization: `Bearer ${apiKey}` };
}

function baseUrlFor({ provider, declaration, env }) {
  if (declaration.source === "declared") return declaration.baseUrl;
  const override = provider.envBaseUrl
    ? String(env[provider.envBaseUrl] || "").trim()
    : "";
  const candidate = override.startsWith("https://") ? override : provider.baseUrl || "";
  return candidate.replace(/\/+$/, "");
}

/**
 * Build an injectable caller for the executor. Returns a function that throws a
 * typed error instead of returning a shaped failure, so the executor records the
 * provider as failed and the others keep running.
 */
export function createProviderCaller({
  env = process.env,
  fetchImpl,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  return async function callProvider({ providerId, model, messages, signal }) {
    const provider = getProvider(providerId);
    if (!provider) throw callerError(CALLER_CODES.unknownProvider);

    const declaration = resolveDeclaration(provider, env);
    const shape =
      declaration.source === "declared" ? declaration.shape : callerShapeFor(provider);
    const adapter = adapterFor(shape);
    // No adapter, no call: writing a guessed request shape is how a fake
    // integration starts.
    if (!adapter) throw callerError(CALLER_CODES.noAdapter, { shape });

    const apiKey = provider.envKey ? String(env[provider.envKey] || "").trim() : "";
    if (!apiKey) throw callerError(CALLER_CODES.missingCredentials);

    const baseUrl = baseUrlFor({ provider, declaration, env });
    if (!baseUrl) throw callerError(CALLER_CODES.baseUrlRequired);

    const request = adapter.build({
      provider: { ...provider, baseUrl },
      model: model || (declaration.source === "declared" ? declaration.model : null),
      messages,
    });
    if (!request) throw callerError(CALLER_CODES.noAdapter, { shape });

    const call = fetchImpl || globalThis.fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    if (signal) signal.addEventListener("abort", onAbort);

    try {
      const response = await call(request.url, {
        method: "POST",
        headers: {
          ...request.headers,
          ...credentialHeaders({ provider, declaration, apiKey }),
        },
        body: JSON.stringify(request.body),
        signal: controller.signal,
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        throw callerError(CALLER_CODES.unauthorized);
      }
      if (response.status === 429) throw callerError(CALLER_CODES.rateLimited);
      if (!response.ok) {
        throw callerError(CALLER_CODES.unreachable, { upstreamStatus: response.status });
      }

      const payload = await response.json().catch(() => null);
      if (!payload) throw callerError(CALLER_CODES.invalidResponse);

      const answer = adapter.read(payload);
      if (!answer.text) throw callerError(CALLER_CODES.invalidResponse);
      // Cost is returned only when the provider states it; this module never
      // estimates a price from a token count.
      return {
        text: answer.text,
        tokensIn: answer.tokensIn,
        tokensOut: answer.tokensOut,
        cost: null,
        currency: null,
      };
    } catch (error) {
      if (error?.code) throw error;
      if (error?.name === "AbortError") throw callerError(CALLER_CODES.timeout);
      throw callerError(CALLER_CODES.unreachable);
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
    }
  };
}
