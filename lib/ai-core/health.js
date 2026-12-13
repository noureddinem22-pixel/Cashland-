function noStore(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function handleHealth({ getPool, env = process.env } = {}) {
  const configured = Boolean(env.DATABASE_URL);
  if (!configured) {
    return noStore({
      status: "degraded",
      service: "dahka-ai-core",
      mode: "registry-only",
      databaseConfigured: false,
      databaseConnected: false,
      taskPersistenceAvailable: false,
      inferenceAvailable: false,
      orchestrationAvailable: false,
    });
  }

  try {
    const result = await getPool().query(
      "SELECT to_regclass('dahka.tasks') IS NOT NULL AS tasks_table, to_regclass('dahka.audit_events') IS NOT NULL AS audit_table",
    );
    const schemaReady =
      result.rows[0]?.tasks_table === true && result.rows[0]?.audit_table === true;
    return noStore({
      status: schemaReady ? "ok" : "degraded",
      service: "dahka-ai-core",
      mode: "postgres-preview",
      databaseConfigured: true,
      databaseConnected: true,
      schemaReady,
      taskPersistenceAvailable: schemaReady && env.AI_CORE_DATABASE_ENABLED === "true",
      inferenceAvailable: false,
      orchestrationAvailable: false,
      note: "Database connectivity and schema presence only; this does not assert task-worker or agent execution readiness.",
    });
  } catch {
    return noStore(
      {
        status: "degraded",
        service: "dahka-ai-core",
        mode: "postgres-preview",
        databaseConfigured: true,
        databaseConnected: false,
        taskPersistenceAvailable: false,
        inferenceAvailable: false,
        orchestrationAvailable: false,
      },
      503,
    );
  }
}
