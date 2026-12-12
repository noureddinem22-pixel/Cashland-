import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const registryUrl = new URL("../config/ai-core/agents.json", import.meta.url);

test("AI Core registry is valid and defaults to disabled read-only agents", async () => {
  const registry = JSON.parse(await readFile(registryUrl, "utf8"));
  assert.equal(registry.schemaVersion, "1.0.0");
  assert.equal(registry.defaults.enabled, false);
  assert.equal(registry.defaults.permission, "read");
  assert.ok(Array.isArray(registry.agents));
  assert.ok(registry.agents.length > 0);

  const ids = new Set();
  for (const agent of registry.agents) {
    assert.equal(typeof agent.id, "string");
    assert.ok(!ids.has(agent.id), `duplicate agent id: ${agent.id}`);
    ids.add(agent.id);
    assert.equal(agent.enabled, false, `${agent.id} must remain disabled by default`);
    assert.equal(agent.permission, "read", `${agent.id} must remain read-only`);
    assert.deepEqual(agent.tools, []);
  }
});

test("sensitive actions require human approval", async () => {
  const registry = JSON.parse(await readFile(registryUrl, "utf8"));
  for (const action of [
    "merge", "production_deploy", "dns_change", "payment",
    "supplier_order", "data_deletion", "commercial_publication",
    "legal_or_tax_declaration"
  ]) {
    assert.ok(registry.defaults.requireHumanApprovalFor.includes(action), action);
  }
});
