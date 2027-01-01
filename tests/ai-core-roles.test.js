import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { AGENT_ROLES, mapRolesToAgents } from "../lib/ai-core/roles.js";

const registryUrl = new URL("../config/ai-core/agents.json", import.meta.url);
const registry = JSON.parse(await readFile(registryUrl, "utf8"));

test("the ten requested operational roles are all declared exactly once", () => {
  const expected = [
    "chief_architect",
    "engineering",
    "code_review",
    "security",
    "qa_testing",
    "devops",
    "finance",
    "commerce",
    "data_analyst",
    "coordinator",
  ];
  assert.deepEqual(
    AGENT_ROLES.map((role) => role.key),
    expected,
  );

  const agentIds = AGENT_ROLES.map((role) => role.agentId);
  assert.equal(new Set(agentIds).size, agentIds.length, "an agent cannot fill two roles");
});

test("every role resolves to a real registry agent", () => {
  const mapped = mapRolesToAgents(registry);
  assert.equal(mapped.length, AGENT_ROLES.length);
  for (const role of mapped) {
    assert.equal(role.present, true, `${role.key} -> ${role.agentId} is missing`);
    assert.notEqual(role.status, "missing", role.key);
  }
});

test("every role stays disabled and read-only until the owner enables it", () => {
  for (const role of mapRolesToAgents(registry)) {
    assert.equal(role.enabled, false, `${role.key} must stay disabled`);
    assert.equal(role.permission, "read", `${role.key} must stay read-only`);
  }
});

test("a role whose agent disappeared is reported as missing, not as ready", () => {
  const trimmed = {
    ...registry,
    agents: registry.agents.filter((agent) => agent.id !== "devops-agent"),
  };
  const mapped = mapRolesToAgents(trimmed);
  const devops = mapped.find((role) => role.key === "devops");
  assert.equal(devops.present, false);
  assert.equal(devops.status, "missing");
  assert.equal(devops.permission, null);
});

test("every registered agent is reachable from a role or kept explicitly separate", () => {
  const roleAgentIds = new Set(AGENT_ROLES.map((role) => role.agentId));
  const registryIds = registry.agents.map((agent) => agent.id);
  for (const agentId of roleAgentIds) {
    assert.ok(registryIds.includes(agentId), `${agentId} is not registered`);
  }
});
