const PERMISSIONS = ["read", "propose", "branch_write", "external_action"];

export function isValidRegistry(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    value.schemaVersion === "1.0.0" &&
    Array.isArray(value.agents) &&
    value.agents.every(
      (agent) =>
        agent &&
        typeof agent.id === "string" &&
        typeof agent.version === "string" &&
        typeof agent.enabled === "boolean" &&
        PERMISSIONS.includes(agent.permission) &&
        typeof agent.status === "string",
    ),
  );
}

export function publicAgents(registry) {
  return registry.agents.map(({ id, version, purpose, enabled, permission, status }) => ({
    id,
    version,
    purpose,
    enabled,
    permission,
    status,
  }));
}

export function buildAgentsPayload(registry) {
  const agents = publicAgents(registry);
  return {
    status: "ok",
    system: registry.system,
    registryStatus: registry.status,
    defaults: {
      enabled: registry.defaults?.enabled === true,
      permission: registry.defaults?.permission || "read",
    },
    counts: {
      total: agents.length,
      enabled: agents.filter((agent) => agent.enabled).length,
      disabled: agents.filter((agent) => !agent.enabled).length,
    },
    agents,
  };
}
