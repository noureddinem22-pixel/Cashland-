export const runtime = "nodejs";

const WORKER = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

export async function GET() {
  try {
    const response = await fetch(WORKER + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json();
    const ready = response.ok && data.status === "ok";
    return Response.json({
      status: ready ? "ok" : "degraded",
      service: "dahka-chatbot",
      environment: process.env.VERCEL_ENV || "preview",
      engine: data.aiConfigured ? "cloudflare-workers-ai" : "unavailable",
      engineConfigured: Boolean(data.aiConfigured),
    }, {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({
      status: "degraded",
      service: "dahka-chatbot",
      environment: process.env.VERCEL_ENV || "preview",
      engine: "unreachable",
      engineConfigured: false,
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}