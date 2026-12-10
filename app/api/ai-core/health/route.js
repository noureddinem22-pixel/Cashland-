export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "dahka-ai-core",
    mode: "registry-only",
    inferenceAvailable: false,
    orchestrationAvailable: false,
    taskPersistenceAvailable: false,
    note: "Registry and health endpoints are active; provider inference and task execution are not configured."
  }, { headers: { "Cache-Control": "no-store" } });
}
