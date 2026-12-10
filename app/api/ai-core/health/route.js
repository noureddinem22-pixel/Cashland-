import { getPool } from "../../../../lib/ai-core/db.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(process.env.DATABASE_URL);
  if (!configured) {
    return Response.json({
      status: "degraded",
      service: "dahka-ai-core",
      mode: "registry-only",
      databaseConfigured: false,
      databaseConnected: false,
      taskPersistenceAvailable: false,
      inferenceAvailable: false,
      orchestrationAvailable: false
    }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const result = await getPool().query(
      "SELECT to_regclass('dahka.tasks') IS NOT NULL AS tasks_table, to_regclass('dahka.audit_events') IS NOT NULL AS audit_table"
    );
    const schemaReady = result.rows[0]?.tasks_table === true && result.rows[0]?.audit_table === true;
    return Response.json({
      status: schemaReady ? "ok" : "degraded",
      service: "dahka-ai-core",
      mode: "postgres-preview",
      databaseConfigured: true,
      databaseConnected: true,
      schemaReady,
      taskPersistenceAvailable: schemaReady && process.env.AI_CORE_DATABASE_ENABLED === "true",
      inferenceAvailable: false,
      orchestrationAvailable: false,
      note: "Database connectivity and schema presence only; this does not assert task-worker or agent execution readiness."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({
      status: "degraded",
      service: "dahka-ai-core",
      mode: "postgres-preview",
      databaseConfigured: true,
      databaseConnected: false,
      taskPersistenceAvailable: false,
      inferenceAvailable: false,
      orchestrationAvailable: false
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
