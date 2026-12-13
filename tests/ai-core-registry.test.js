import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildAgentsPayload,
  isValidRegistry,
  publicAgents,
} from "../lib/ai-core/registry.js";

const registryUrl = new URL("../config/ai-core/agents.json", import.meta.url);
const registry = JSON.parse(await readFile(registryUrl, "utf8"));

test("AI Core registry is valid and defaults to disabled read-only agents", () => {
  assert.equal(isValidRegistry(registry), true);
  assert.equal(registry.schemaVersion, "1.0.0");
  assert.equal(registry.defaults.enabled, false);
  assert.equal(registry.defaults.permission, "read");
  assert.ok(registry.agents.length > 0);

  const ids = new Set();
  for (const agent of registry.agents) {
    assert.equal(typeof agent.id, "string");
    assert.ok(!ids.has(agent.id), `duplicate agent id: ${agent.id}`);
    ids.add(agent.id);
    assert.equal(agent.enabled, false, `${agent.id} must stay disabled`);
    assert.equal(agent.permission, "read", `${agent.id} must stay read-only`);
    assert.deepEqual(agent.tools, []);
  }
});

test("sensitive actions require human approval", () => {
  for (const action of [
    "merge",
    "production_deploy",
    "dns_change",
    "payment",
    "supplier_order",
    "data_deletion",
    "commercial_publication",
    "legal_or_tax_declaration",
  ]) {
    assert.ok(registry.defaults.requireHumanApprovalFor.includes(action), action);
  }
});

test("invalid registries are rejected", () => {
  assert.equal(isValidRegistry(null), false);
  assert.equal(isValidRegistry({}), false);
  assert.equal(isValidRegistry({ ...registry, schemaVersion: "2.0.0" }), false);
  assert.equal(
    isValidRegistry({
      ...registry,
      agents: [{ ...registry.agents[0], permission: "root" }],
    }),
    false,
  );
  assert.equal(
    isValidRegistry({
      ...registry,
      agents: [{ ...registry.agents[0], enabled: "no" }],
    }),
    false,
  );
});

test("public agent view strips internal fields and counts states", () => {
  const view = publicAgents(registry);
  assert.equal(view.length, registry.agents.length);
  assert.equal("tools" in view[0], false);

  const payload = buildAgentsPayload(registry);
  assert.equal(payload.status, "ok");
  assert.equal(payload.counts.total, registry.agents.length);
  assert.equal(payload.counts.enabled, 0);
  assert.equal(payload.counts.disabled, registry.agents.length);
  assert.equal(payload.defaults.permission, "read");
});

test("buildAgentsPayload tolerates missing defaults", () => {
  const payload = buildAgentsPayload({
    system: "X",
    status: "prepared",
    agents: registry.agents,
  });
  assert.equal(payload.defaults.enabled, false);
  assert.equal(payload.defaults.permission, "read");
});
