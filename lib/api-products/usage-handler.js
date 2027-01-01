// Account-facing view of the metered API: what each key used this month and
// what the plan includes. HTTP concerns live here, metering in metering.js.

import { isDatabaseConfigured } from "../db/connection.js";
import { jsonError, jsonOk } from "../http.js";
import { isSameOrigin } from "../origin.js";
import { readApiUsage } from "./metering.js";
import { apiAccessForPlan, apiQuotaForPlan, listApiProducts } from "./registry.js";
import { readSessionToken } from "../identity/session-cookie.js";
import { createIdentityRepository } from "../identity/repository.js";
import { createIdentityService } from "../identity/service.js";

export function createApiUsageHandler({ getPool, env = process.env, service, usage = readApiUsage } = {}) {
  const identity =
    service ??
    (typeof getPool === "function"
      ? createIdentityService({ repository: createIdentityRepository({ getPool }) })
      : null);

  return {
    async usage(request) {
      if (!isSameOrigin(request)) {
        return jsonError("Requête refusée : origine non autorisée.", 403, null, "CROSS_ORIGIN_FORBIDDEN");
      }
      if (!isDatabaseConfigured(env) || !identity) {
        return jsonError(
          "Les comptes ne sont pas disponibles sur ce déploiement.",
          503,
          null,
          "ACCOUNTS_UNAVAILABLE",
        );
      }
      let result;
      try {
        const keys = await identity.listApiKeys({ token: readSessionToken(request) });
        if (!keys.ok) {
          return jsonError(
            keys.code === "SESSION_REQUIRED"
              ? "Authentification requise."
              : "Votre session a expiré. Reconnectez-vous.",
            keys.status,
            null,
            keys.code,
          );
        }
        const session = await identity.currentUser({ token: readSessionToken(request) });
        const plan = session.ok ? session.user.plan : "free";
        const quota = apiQuotaForPlan(plan);
        const counts = await usage({
          apiKeys: keys.keys.map((key) => ({ ...key, quota })),
          env,
        });
        result = { plan, quota, access: apiAccessForPlan(plan), products: listApiProducts().map((product) => ({ id: product.id, path: product.path, method: product.method })), ...counts };
      } catch {
        return jsonError(
          "Le stockage des comptes est momentanément indisponible.",
          503,
          null,
          "ACCOUNT_STORE_ERROR",
        );
      }
      return jsonOk(result);
    },
  };
}
