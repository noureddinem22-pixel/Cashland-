export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WORKER = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

export async function GET() {
  try {
    const response = await fetch(WORKER + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => ({}));
    const bindingsConfigured =
      data.aiBinding === "configured" && data.chatLimiter === "configured";
    const healthy = response.ok && data.status === "ok" && bindingsConfigured;

    return Response.json(
      {
        status: healthy ? "ok" : "degraded",
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: data.aiBinding === "configured" ? "cloudflare-workers-ai" : "unavailable",
        engineConfigured: data.aiBinding === "configured",
        rateLimiterConfigured: data.chatLimiter === "configured",
        inference: data.inference || "unknown",
        model: data.model || null,
        version: data.version || null,
      },
      {
        status: healthy ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return Response.json(
      {
        status: "degraded",
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: "unreachable",
        engineConfigured: false,
        rateLimiterConfigured: false,
        inference: "unreachable",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
