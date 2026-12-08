export const runtime = "nodejs";
export const maxDuration = 10;
const WORKER =
  process.env.DAHKA_WORKER_URL || "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";
export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const response = await fetch(WORKER + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    const data = await response.json().catch(() => ({}));
    const engineReady = data.demo === true || data.modelConfigured === true;
    const ready = response.ok && data.status === "ok" && engineReady;
    return Response.json({
      status: ready ? "ok" : "degraded",
      service: "dahka-chatbot",
      environment: process.env.VERCEL_ENV || "preview",
      engine: data.demo ? "demo" : data.aiConfigured ? "cloudflare-workers-ai" : "unavailable",
      engineConfigured: Boolean(data.aiConfigured),
      modelConfigured: Boolean(data.modelConfigured),
      provider: data.provider || null,
      demo: Boolean(data.demo),
      upstreamStatus: response.status,
      requestId
    }, { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({
      status: "degraded",
      service: "dahka-chatbot",
      environment: process.env.VERCEL_ENV || "preview",
      engine: "unreachable",
      engineConfigured: false,
      modelConfigured: false,
      code: error?.name === "TimeoutError" ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE",
      requestId
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}