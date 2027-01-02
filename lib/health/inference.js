// Le moteur IA déclaré n'est pas le moteur IA mesuré.
//
// `GET /api/health` a répondu `status: ok, ready: true` pendant que
// `POST /api/chat` servait des réponses en mode réduit : la route croyait le
// Worker sur parole (`aiBinding: configured`). Cette sonde pose la seule
// question utile au visiteur — une réponse de modèle sort-elle, ici,
// maintenant ? — via un vrai aller-retour sur `/api/chat`, mis en cache pour ne
// pas transformer chaque appel de santé en inférence.

export const INFERENCE_PROBE_TTL_MS = 5 * 60 * 1000;
export const INFERENCE_PROBE_TIMEOUT_MS = 20 * 1000;

export function createAppInferenceProbe({
  origin,
  fetchImpl = fetch,
  ttlMs = INFERENCE_PROBE_TTL_MS,
  timeoutMs = INFERENCE_PROBE_TIMEOUT_MS,
  now = Date.now,
} = {}) {
  if (!origin) throw new Error("createAppInferenceProbe requires origin");

  let cache = null;

  return async function probe({ force = false } = {}) {
    const startedAt = now();
    if (!force && cache && startedAt - cache.at < ttlMs) {
      return { ...cache.result, cached: true, ageMs: startedAt - cache.at };
    }

    let result;
    try {
      const response = await fetchImpl(`${origin}/api/chat`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin,
          "x-request-id": "health-inference-probe",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "ping" }],
          locale: "fr",
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      const data = await response.json().catch(() => ({}));
      const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
      // Une réponse en mode réduit est utile au visiteur mais ne prouve aucun
      // modèle : elle ne rend pas le service « prêt ».
      const degraded = data?.degraded === true;
      const ok = response.ok && reply.length > 0 && !degraded;
      result = {
        ok,
        status: response.status,
        degraded,
        latencyMs: now() - startedAt,
        code: ok
          ? null
          : degraded
            ? "INFERENCE_DEGRADED"
            : response.ok
              ? "INVALID_PROVIDER_RESPONSE"
              : `UPSTREAM_${response.status}`,
      };
    } catch (cause) {
      const timeout = cause?.name === "TimeoutError" || cause?.name === "AbortError";
      result = {
        ok: false,
        status: 0,
        degraded: false,
        latencyMs: now() - startedAt,
        code: timeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE",
      };
    }

    cache = { at: startedAt, result };
    return { ...result, cached: false, ageMs: 0 };
  };
}

const probes = new Map();

// One probe per origin per instance: the TTL, not the request, decides the cost.
export function getAppInferenceProbe(origin, options = {}) {
  if (!probes.has(origin)) {
    probes.set(origin, createAppInferenceProbe({ origin, ...options }));
  }
  return probes.get(origin);
}
