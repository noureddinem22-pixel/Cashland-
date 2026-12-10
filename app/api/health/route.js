import { getWorkerBaseUrl } from "../../../lib/worker-target.mjs";

export const runtime = "nodejs";

export async function GET() {
  const environment = process.env.VERCEL_ENV || "preview";
  const worker = getWorkerBaseUrl();
  if (!worker) return Response.json({
    status: "degraded", service: "dahka-chatbot", environment,
    engine: "unavailable", engineConfigured: false,
    reason: "PREVIEW_WORKER_NOT_CONFIGURED"
  }, { status: 503, headers: { "Cache-Control": "no-store" } });

  try {
    const response = await fetch(worker + "/health", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const data = await response.json();
    const ready = response.ok && data.status === "ok";
    return Response.json({
      status: ready ? "ok" : "degraded", service: "dahka-chatbot",
      environment, engine: data.aiConfigured ? "cloudflare-workers-ai" : "unavailable",
      engineConfigured: Boolean(data.aiConfigured)
    }, { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({
      status: "degraded", service: "dahka-chatbot",
      environment, engine: "unreachable", engineConfigured: false
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
