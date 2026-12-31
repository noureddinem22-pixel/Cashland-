import { getWorkerConfig } from "../../../../lib/config.js";
import { summarizeSupervision } from "../../../../lib/control-tower/supervision.js";
import { authenticateLeadsAdmin } from "../../../../lib/leads-admin-auth.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const HEALTH_TIMEOUT_MS = 8000;
const PROBE_TIMEOUT_MS = 25000;

const NO_STORE = { "Cache-Control": "no-store" };

function errorJson(status, code, message) {
  return Response.json({ error: message, code }, { status, headers: NO_STORE });
}

async function readWorkerHealth(worker) {
  try {
    const response = await fetch(worker.url + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

// Real chat round-trip: the only check that proves the model answers. It costs
// one inference, so it stays behind the admin bearer.
async function runInferenceProbe(worker) {
  const startedAt = Date.now();
  try {
    const response = await fetch(worker.url + "/api/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: worker.url,
        "x-request-id": "control-tower-probe",
      },
      body: JSON.stringify({ message: "Ping de supervision. Réponds par un seul mot." }),
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    const latencyMs = Date.now() - startedAt;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, latencyMs, code: data?.code || `UPSTREAM_${response.status}` };
    }
    const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
    if (!reply) return { ok: false, latencyMs, code: "INVALID_PROVIDER_RESPONSE" };
    return { ok: true, latencyMs, code: null };
  } catch (cause) {
    const latencyMs = Date.now() - startedAt;
    const timeout = cause?.name === "TimeoutError" || cause?.name === "AbortError";
    return { ok: false, latencyMs, code: timeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE" };
  }
}

export async function GET(request) {
  const worker = getWorkerConfig();
  if (worker.missingPreviewWorker) {
    return errorJson(
      503,
      "PREVIEW_WORKER_NOT_CONFIGURED",
      "Le Worker de prévisualisation n'est pas configuré.",
    );
  }

  const wantsProbe = new URL(request.url).searchParams.get("probe") === "inference";

  let inferenceProbe = null;
  if (wantsProbe) {
    const auth = authenticateLeadsAdmin(request);
    if (!auth.ok) {
      return errorJson(
        auth.status,
        auth.status === 503 ? "SUPERVISION_PROBE_NOT_CONFIGURED" : "SUPERVISION_PROBE_UNAUTHORIZED",
        auth.message,
      );
    }
    inferenceProbe = await runInferenceProbe(worker);
  }

  const workerHealth = await readWorkerHealth(worker);
  const supervision = summarizeSupervision({ workerHealth, inferenceProbe });

  return Response.json({ status: "ok", supervision }, { headers: NO_STORE });
}
