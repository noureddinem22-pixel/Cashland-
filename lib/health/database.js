// Une base configurée n'est pas une base joignable. `identity.storeConfigured`
// disait seulement qu'une variable d'environnement existe ; une production dont
// la base répond `XX000` (pooler, projet suspendu, mot de passe tourné) restait
// donc annoncée « configurée ».
//
// Cette sonde répond à la seule question utile : une requête passe-t-elle, ici,
// maintenant ? Elle ne lève jamais : un échec est un fait rapporté.

import {
  isDatabaseConfigured,
  resolveDatabaseUrl,
  sqlStateCode,
} from "../db/connection.js";

export const DATABASE_PROBE_TIMEOUT_MS = 2500;

export async function probeDatabase({
  env = process.env,
  pool = null,
  getPool = null,
  timeoutMs = DATABASE_PROBE_TIMEOUT_MS,
  now = () => Date.now(),
} = {}) {
  const started = now();
  const config = resolveDatabaseUrl(env);
  if (!isDatabaseConfigured(env)) {
    return {
      configured: false,
      reachable: false,
      source: null,
      sqlState: null,
      timeout: false,
      durationMs: 0,
      code: "DATABASE_NOT_CONFIGURED",
    };
  }

  let connection = pool;
  try {
    if (!connection) {
      if (typeof getPool !== "function") {
        return {
          configured: true,
          reachable: false,
          source: config.source,
          sqlState: null,
          durationMs: now() - started,
          code: "DATABASE_PROBE_UNAVAILABLE",
        };
      }
      connection = getPool(env);
    }
    await withTimeout(connection.query("select 1 as ok"), timeoutMs);
    // The counters table is what makes the sold quotas real; a deployment whose
    // migration is not applied keeps counting in the cache or degrades open. It
    // is reported here, next to the probe, instead of being assumed.
    const countersReady = await withTimeout(
      connection
        .query("select to_regclass('dahka_ops.counters') as found")
        .then((result) => Boolean(result?.rows?.[0]?.found))
        .catch(() => false),
      timeoutMs,
    );
    return {
      configured: true,
      reachable: true,
      source: config.source,
      sqlState: null,
      timeout: false,
      countersReady,
      durationMs: now() - started,
      code: "DATABASE_REACHABLE",
    };
  } catch (error) {
    // A timeout is a fact of its own: it is not a SQLSTATE, and reporting
    // UNKNOWN would hide the difference between "slow" and "refused".
    const timedOut = error?.code === "ETIMEDOUT";
    return {
      configured: true,
      reachable: false,
      source: config.source,
      sqlState: timedOut ? null : sqlStateCode(error),
      timeout: timedOut,
      durationMs: now() - started,
      code: timedOut ? "DATABASE_TIMEOUT" : "DATABASE_UNREACHABLE",
    };
  }
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    // The timer stays referenced on purpose: an unref'd timer lets the event
    // loop drain while the probe promise is still pending, which cancels the
    // timeout instead of enforcing it.
    timer = setTimeout(() => {
      const error = new Error("database probe timeout");
      error.code = "ETIMEDOUT";
      reject(error);
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
