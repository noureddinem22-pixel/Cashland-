import registry from "../../../../config/ai-core/agents.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidRegistry(value) {
  return value && typeof value === "object" &&
    value.schemaVersion === "1.0.0" &&
    Array.isArray(value.agents) &&
    value.agents.every((agent) =>
      agent && typeof agent.id === "string" &&
      typeof agent.version === "string" &&
      typeof agent.enabled === "boolean" &&
      ["read", "propose", "branch_write", "external_action"].includes(agent.permission) &&
      typeof agent.status === "string"
    );
}

export async function GET() {
  if (!isValidRegistry(registry)) {
    return Response.json(
      { status: "error", code: "INVALID_AGENT_REGISTRY" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const agents = registry.agents.map(({ id, version, purpose, enabled, permission, status }) => ({
    id, version, purpose, enabled, permission, status
  }));

  return Response.json({
    status: "ok",
    system: registry.system,
    registryStatus: registry.status,
    defaults: {
      enabled: registry.defaults?.enabled === true,
      permission: registry.defaults?.permission || "read"
    },
    counts: {
      total: agents.length,
      enabled: agents.filter((agent) => agent.enabled).length,
      disabled: agents.filter((agent) => !agent.enabled).length
    },
    agents
  }, { headers: { "Cache-Control": "no-store" } });
}
