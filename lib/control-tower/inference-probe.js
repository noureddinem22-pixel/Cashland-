// Cheap, cached real inference probe for the control tower.
//
// The supervision board used to report `inference_engine: ok` because the Worker
// *declared* an AI binding in `/health`, while `POST /api/chat` answered 503 for
// days. A declaration is not a measurement. This probe performs a real chat
// round-trip and caches the verdict, so the board reflects the model instead of
// the Worker's self-description, at the cost of one tiny inference every TTL.

export const DEFAULT_PROBE_TTL_MS = 5 * 60 * 1000;
export const DEFAULT_PROBE_TIMEOUT_MS = 8000;

export function createInferenceProbe({
  workerUrl,
  fetchImpl = fetch,
  ttlMs = DEFAULT_PROBE_TTL_MS,
  timeoutMs = DEFAULT_PROBE_TIMEOUT_MS,
  now = Date.now,
} = {}) {
  if (!workerUrl) throw new Error("createInferenceProbe requires workerUrl");

  let cache = null;

  return async function probe({ force = false } = {}) {
    const startedAt = now();
    if (!force && cache && startedAt - cache.at < ttlMs) {
      return { ...cache.result, cached: true, ageMs: startedAt - cache.at };
    }

    let result;
    try {
      const response = await fetchImpl(`${workerUrl}/api/chat`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: workerUrl,
          "x-request-id": "control-tower-engine-probe",
        },
        body: JSON.stringify({ message: "ping" }),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      const data = await response.json().catch(() => ({}));
      const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
      const ok = response.ok && reply.length > 0;
      result = {
        ok,
        status: response.status,
        latencyMs: now() - startedAt,
        code: ok
          ? null
          : response.ok
            ? "INVALID_PROVIDER_RESPONSE"
            : `UPSTREAM_${response.status}`,
      };
    } catch (cause) {
      const timeout = cause?.name === "TimeoutError" || cause?.name === "AbortError";
      result = {
        ok: false,
        status: 0,
        latencyMs: now() - startedAt,
        code: timeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE",
      };
    }

    cache = { at: startedAt, result };
    return { ...result, cached: false, ageMs: 0 };
  };
}
