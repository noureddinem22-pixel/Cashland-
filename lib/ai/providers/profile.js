// Operator-declared provider profiles.
//
// Some providers cannot be hard-coded: Astra 6.3 is named in the brief but its
// base URL, authentication scheme and model id are not public. Hard-coding a
// guess would be an invention. Instead the operator declares them in the
// environment and the system verifies the declaration with a real call.
//
// The rule stays intact: nothing is reachable until it is declared, and a
// declaration alone is never a connection — only a passing probe is.

const HTTPS = /^https:\/\//i;
// A credential is about to be sent to this URL, so HTTPS is mandatory. The only
// exception is a loopback address outside production, which lets the chain be
// proven over a real socket without ever weakening a deployed endpoint.
const LOOPBACK = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/;
const AUTH_STYLES = Object.freeze({ bearer: "bearer", "x-api-key": "x-api-key" });

// Declared providers get a cheap completion probe instead of a model listing,
// because an unknown endpoint may not expose /models at all.
export const DECLARABLE_PROVIDERS = Object.freeze({
  "astra-6.3": {
    baseUrlVar: "ASTRA_BASE_URL",
    modelVar: "ASTRA_MODEL",
    authStyleVar: "ASTRA_AUTH_STYLE",
    // An unknown endpoint is assumed OpenAI-compatible only once the operator
    // says so; the probe then proves or disproves it.
    shape: "openai_compatible",
    probe: "completion",
  },
});

export function declarationSpec(providerId) {
  return DECLARABLE_PROVIDERS[providerId] || null;
}

/**
 * Resolve a declared profile for one provider.
 *
 * Returns `{ declared: false, missing: [...] }` while any required variable is
 * absent or malformed, and `{ declared: true, baseUrl, model, authStyle, shape }`
 * once all of them are present and valid.
 */
export function resolveDeclaration(provider, env = {}) {
  const spec = declarationSpec(provider?.id);
  if (!spec) return { declared: true, source: "catalog" };

  const baseUrl = String(env[spec.baseUrlVar] || "")
    .trim()
    .replace(/\/+$/, "");
  const model = String(env[spec.modelVar] || "").trim();
  const authStyle = String(env[spec.authStyleVar] || "")
    .trim()
    .toLowerCase();

  const missing = [];
  if (!baseUrl) missing.push(spec.baseUrlVar);
  if (!model) missing.push(spec.modelVar);
  if (!authStyle) missing.push(spec.authStyleVar);

  const invalid = [];
  if (baseUrl && !isAcceptableEndpoint(baseUrl)) invalid.push(spec.baseUrlVar);
  if (authStyle && !Object.hasOwn(AUTH_STYLES, authStyle))
    invalid.push(spec.authStyleVar);

  if (missing.length || invalid.length) {
    return { declared: false, missing, invalid, spec };
  }

  return {
    declared: true,
    source: "declared",
    baseUrl,
    model,
    authStyle,
    shape: spec.shape,
    probe: spec.probe,
  };
}

export function isAcceptableEndpoint(baseUrl, nodeEnv = process.env.NODE_ENV) {
  if (HTTPS.test(baseUrl)) return true;
  if (nodeEnv === "production") return false;
  return LOOPBACK.test(baseUrl);
}

export function isDeclared(provider, env = {}) {
  return resolveDeclaration(provider, env).declared;
}

export function authHeadersFor(authStyle, apiKey) {
  if (authStyle === AUTH_STYLES["x-api-key"]) return { "x-api-key": apiKey };
  return { Authorization: `Bearer ${apiKey}` };
}
