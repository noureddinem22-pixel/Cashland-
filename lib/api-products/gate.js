// The gate in front of a metered API product. Dependency-injected so the route
// stays thin and tests drive the real decision code with a fake pool.

import { isDatabaseConfigured } from "../db/connection.js";
import { jsonError } from "../http.js";
import { createIdentityRepository } from "../identity/repository.js";
import { createIdentityService } from "../identity/service.js";
import { extractApiKey } from "../identity/tokens.js";
import { apiAccessForPlan, apiQuotaForPlan, getApiProduct } from "./registry.js";
import { consumeApiRequest } from "./metering.js";

const MESSAGES = Object.freeze({
  API_KEY_INVALID: "Clé d'API invalide ou révoquée.",
  API_NOT_INCLUDED: "Votre offre n'inclut pas l'accès API. Réservez-le depuis /pricing.",
  UNKNOWN_API_PRODUCT: "Produit d'API inconnu.",
  QUOTA_EXCEEDED: "Quota mensuel d'appels API atteint.",
});

export function createApiGate({ getPool, env = process.env, service, now = () => Date.now() } = {}) {
  const identity =
    service ??
    (typeof getPool === "function"
      ? createIdentityService({ repository: createIdentityRepository({ getPool }) })
      : null);

  async function authorize(request, { productId = "apps" } = {}) {
    const product = getApiProduct(productId);
    if (!product) {
      return {
        ok: false,
        response: jsonError(MESSAGES.UNKNOWN_API_PRODUCT, 404, null, "UNKNOWN_API_PRODUCT"),
      };
    }
    if (!isDatabaseConfigured(env) || !identity) {
      return {
        ok: false,
        response: jsonError(
          "L'API facturée n'est pas disponible sur ce déploiement.",
          503,
          null,
          "ACCOUNTS_UNAVAILABLE",
        ),
      };
    }

    const key = extractApiKey(request);
    if (!key) {
      return {
        ok: false,
        response: jsonError(MESSAGES.API_KEY_INVALID, 401, null, "API_KEY_INVALID"),
      };
    }

    let auth;
    try {
      auth = await identity.authenticateApiKey({ key });
    } catch {
      // An outage of the account store must never look like an invalid key and
      // must never leak a stack trace to an API customer.
      return {
        ok: false,
        response: jsonError(
          "Le stockage des comptes est momentanément indisponible.",
          503,
          null,
          "ACCOUNT_STORE_ERROR",
        ),
      };
    }
    if (!auth.ok) {
      return {
        ok: false,
        response: jsonError(MESSAGES.API_KEY_INVALID, 401, null, "API_KEY_INVALID"),
      };
    }

    const access = apiAccessForPlan(auth.account.plan, productId);
    if (!access.enabled) {
      return {
        ok: false,
        response: jsonError(MESSAGES.API_NOT_INCLUDED, 403, null, "API_NOT_INCLUDED", {
          plan: auth.account.plan,
        }),
      };
    }

    const meter = await consumeApiRequest({
      apiKeyId: auth.account.apiKeyId,
      quota: apiQuotaForPlan(auth.account.plan, productId),
      env,
      now: now(),
    });

    const headers = {
      "X-RateLimit-Limit": meter.quota === null ? "unlimited" : String(meter.quota),
      "X-RateLimit-Remaining": meter.remaining === null ? "unknown" : String(meter.remaining),
      "X-RateLimit-Reset": meter.resetAt,
      "X-API-Product": productId,
    };
    if (meter.degraded) headers["X-RateLimit-Degraded"] = "true";

    if (!meter.allowed) {
      const retryAfter = Math.max(
        1,
        Math.ceil((Date.parse(meter.resetAt) - now()) / 1000),
      );
      return {
        ok: false,
        response: Response.json(
          {
            error: MESSAGES.QUOTA_EXCEEDED,
            code: "QUOTA_EXCEEDED",
            requestId: null,
            quota: meter.quota,
            used: meter.used,
            resetAt: meter.resetAt,
            plan: auth.account.plan,
          },
          {
            status: 429,
            headers: {
              "Cache-Control": "no-store",
              "Retry-After": String(retryAfter),
              ...headers,
            },
          },
        ),
      };
    }

    return {
      ok: true,
      headers,
      meta: {
        plan: auth.account.plan,
        apiKeyId: auth.account.apiKeyId,
        used: meter.used,
        quota: meter.quota,
        remaining: meter.remaining,
        degraded: meter.degraded,
        month: meter.month,
      },
    };
  }

  return { authorize };
}
