import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TASK_KINDS,
  classifyTask,
  planOrchestration,
} from "../lib/ai/orchestrator/engine.js";

const OPENAI_OK = { code: "PROVIDER_OK", ok: true, models: ["gpt-4o"] };
const MISTRAL_OK = { code: "PROVIDER_OK", ok: true, models: ["mistral-large-latest"] };

test("task classification is literal and explains itself", () => {
  const code = classifyTask("Refactor this TypeScript function and fix the bug");
  assert.equal(code.kind, TASK_KINDS.code);
  assert.ok(code.needs.includes("code"));
  assert.ok(code.matched.length > 0);

  const research = classifyTask("Fais une recherche avec des sources sur le marché");
  assert.equal(research.kind, TASK_KINDS.research);
  assert.ok(research.needs.includes("web_search"));

  const sum = classifyTask("Résume ce document de 200 pages");
  assert.ok(sum.needs.includes("long_context"));
});

test("a benign prompt falls back to chat instead of matching nothing", () => {
  const task = classifyTask("Bonjour");
  assert.equal(task.kind, TASK_KINDS.chat);
  assert.deepEqual(task.needs, ["chat"]);
  assert.deepEqual(task.matched, []);
});

test("an empty or non-string prompt does not throw", () => {
  for (const value of ["", null, undefined, 42, {}]) {
    const task = classifyTask(value);
    assert.equal(task.kind, TASK_KINDS.chat);
  }
});

test("with nothing connected the plan is a proposal, never executable", () => {
  const plan = planOrchestration({ prompt: "write a function", env: {} });
  assert.equal(plan.executable, false);
  assert.equal(plan.providersEvaluated, 20);
  assert.deepEqual(plan.steps, []);
  assert.deepEqual(plan.routing.primary, []);
  assert.ok(plan.blockers.some((blocker) => blocker.code === "NO_CONNECTED_PROVIDER"));
  // A plan must not pretend to know a cost it cannot measure.
  assert.equal(plan.costEstimate, null);
  assert.equal(plan.costKnown, false);
});

test("one connected provider plans work but flags the missing independent verifier", () => {
  const plan = planOrchestration({
    prompt: "review this code",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  assert.equal(plan.executable, true);
  assert.deepEqual(
    plan.routing.primary.map((route) => route.providerId),
    ["openai"],
  );
  assert.equal(plan.routing.verifier, null);
  assert.ok(plan.blockers.some((blocker) => blocker.code === "NO_INDEPENDENT_VERIFIER"));
});

test("two connected providers give an independent verifier", () => {
  const plan = planOrchestration({
    prompt: "explain this architecture",
    env: { OPENAI_API_KEY: "k", MISTRAL_API_KEY: "k" },
    probes: { openai: OPENAI_OK, mistral: MISTRAL_OK },
    fanout: 1,
  });
  assert.equal(plan.executable, true);
  assert.equal(plan.routing.primary.length, 1);
  assert.ok(plan.routing.verifier);
  // The verifier must not be the provider that produced the answer.
  assert.notEqual(plan.routing.verifier.providerId, plan.routing.primary[0].providerId);
});

test("the verifier step only exists when an independent provider exists", () => {
  const solo = planOrchestration({
    prompt: "hello",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  assert.equal(
    solo.steps.some((step) => step.id === "verify"),
    false,
  );

  const duo = planOrchestration({
    prompt: "hello",
    env: { OPENAI_API_KEY: "k", MISTRAL_API_KEY: "k" },
    probes: { openai: OPENAI_OK, mistral: MISTRAL_OK },
    fanout: 1,
  });
  const verify = duo.steps.find((step) => step.id === "verify");
  assert.ok(verify);
  assert.equal(verify.providers.length, 1);
});

test("every plan stops for human approval before any sensitive action", () => {
  const plan = planOrchestration({
    prompt: "deploy to production",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  const approval = plan.steps.find((step) => step.id === "human-approval");
  assert.ok(approval);
  assert.equal(approval.requiresHumanApproval, true);
  // It must be the last step: nothing sensitive follows an approval gate.
  assert.equal(plan.steps.at(-1).id, "human-approval");
});

test("the plan always contains the mandatory non-inference stages", () => {
  const plan = planOrchestration({
    prompt: "hello",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  const ids = plan.steps.map((step) => step.id);
  for (const required of [
    "decompose",
    "generate",
    "compare",
    "security-review",
    "consolidate",
  ]) {
    assert.ok(ids.includes(required), `missing step ${required}`);
  }
  assert.equal(plan.steps.find((step) => step.id === "generate").parallel, true);
});

test("fan-out is bounded so a request cannot open unbounded parallel calls", () => {
  const plan = planOrchestration({
    prompt: "hello",
    env: {
      OPENAI_API_KEY: "k",
      DEEPSEEK_API_KEY: "k",
      GROQ_API_KEY: "k",
      MISTRAL_API_KEY: "k",
    },
    probes: {
      openai: OPENAI_OK,
      deepseek: { code: "PROVIDER_OK", ok: true, models: [] },
      groq: { code: "PROVIDER_OK", ok: true, models: [] },
      mistral: MISTRAL_OK,
    },
    fanout: 99,
  });
  assert.ok(plan.routing.primary.length <= 3);
});

test("a provider restriction is honoured", () => {
  const plan = planOrchestration({
    prompt: "hello",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
    providerIds: ["openai"],
  });
  assert.equal(plan.providersEvaluated, 1);
  assert.deepEqual(
    plan.routing.primary.map((route) => route.providerId),
    ["openai"],
  );
});

test("a connected provider that cannot cover the need raises a capability gap", () => {
  // Groq has a working OpenAI-compatible caller but does not search the web.
  const plan = planOrchestration({
    prompt: "fais une recherche avec des sources",
    env: { GROQ_API_KEY: "k" },
    probes: { groq: { code: "PROVIDER_OK", ok: true, models: [] } },
  });
  assert.equal(plan.task.kind, TASK_KINDS.research);
  assert.equal(plan.executable, true);
  assert.ok(plan.blockers.some((blocker) => blocker.code === "CAPABILITY_GAP"));
  assert.deepEqual(plan.routing.primary[0].missing, ["web_search"]);
});

test("a connected provider without a written caller is not routable", () => {
  // Bedrock needs SigV4 signing and has no adapter, so a passing probe must not
  // put it in the routing table.
  const plan = planOrchestration({
    prompt: "hello",
    env: { AWS_ACCESS_KEY_ID: "k" },
    probes: { bedrock: { code: "PROVIDER_OK", ok: true, models: [] } },
  });
  assert.equal(plan.executable, false);
  assert.deepEqual(plan.routing.primary, []);
  assert.ok(
    plan.blockers.some((blocker) => blocker.code === "CONNECTOR_NOT_IMPLEMENTED"),
  );
});

test("a provider whose adapter was written becomes routable once probed", () => {
  // Cohere has its own chat shape and now has an adapter, unlike Bedrock which
  // only gained a declared shape.
  const plan = planOrchestration({
    prompt: "hello",
    env: { COHERE_API_KEY: "k" },
    probes: { cohere: { code: "PROVIDER_OK", ok: true, models: ["command-r"] } },
  });
  assert.equal(plan.executable, true);
  assert.deepEqual(
    plan.routing.primary.map((route) => route.providerId),
    ["cohere"],
  );
});

test("model hints are never presented as verified", () => {
  const plan = planOrchestration({
    prompt: "hello",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  for (const route of plan.routing.primary) {
    assert.equal(route.modelHintVerified, false);
  }
});

test("planning is deterministic for the same input", () => {
  const input = {
    prompt: "refactor the billing code",
    env: { OPENAI_API_KEY: "k", GROQ_API_KEY: "k" },
    probes: { openai: OPENAI_OK, groq: { code: "PROVIDER_OK", ok: true, models: [] } },
  };
  assert.deepEqual(planOrchestration(input), planOrchestration(input));
});
