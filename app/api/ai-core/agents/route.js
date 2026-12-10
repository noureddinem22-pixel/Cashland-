import { readFile } from "node:fs/promises";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REGISTRY_URL = new URL("../../../../config/ai-core/agents.json", import.meta.url);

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
  try {
    const raw = await readFile(REGISTRY_URL, "utf8");
    const registry = JSON.parse(raw);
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
  } catch {
    return Response.json(
      { status: "error", code: "AGENT_REGISTRY_UNAVAILABLE" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
