// The ten operational roles of DAHKA ONE UNIVERSE, each backed by exactly one
// entry of config/ai-core/agents.json. A role without an agent is a defect:
// tests/ai-core-roles.test.js fails on a missing or duplicated mapping.
// Every mapped agent stays disabled and read-only until the owner enables it.

export const AGENT_ROLES = Object.freeze([
  {
    key: "chief_architect",
    agentId: "chief-architect",
    fr: "Architecte en chef",
    en: "Chief architect",
  },
  { key: "engineering", agentId: "engineering-ai", fr: "Ingénierie", en: "Engineering" },
  { key: "code_review", agentId: "code-auditor", fr: "Revue de code", en: "Code review" },
  { key: "security", agentId: "security-ai", fr: "Sécurité", en: "Security" },
  { key: "qa_testing", agentId: "test-ai", fr: "Tests et QA", en: "QA testing" },
  { key: "devops", agentId: "devops-agent", fr: "DevOps", en: "DevOps" },
  { key: "finance", agentId: "finance-ai", fr: "Finance", en: "Finance" },
  { key: "commerce", agentId: "commerce-ai", fr: "Commerce", en: "Commerce" },
  {
    key: "data_analyst",
    agentId: "data-analyst",
    fr: "Analyste de données",
    en: "Data analyst",
  },
  { key: "coordinator", agentId: "nexus-master", fr: "Coordination", en: "Coordinator" },
]);

export function mapRolesToAgents(registry) {
  const agents = new Map((registry?.agents || []).map((agent) => [agent.id, agent]));
  return AGENT_ROLES.map((role) => {
    const agent = agents.get(role.agentId) || null;
    return {
      key: role.key,
      fr: role.fr,
      en: role.en,
      agentId: role.agentId,
      present: Boolean(agent),
      // A role is never reported as running: the registry keeps agents disabled.
      status: agent ? agent.status : "missing",
      permission: agent ? agent.permission : null,
      enabled: agent?.enabled === true,
    };
  });
}
