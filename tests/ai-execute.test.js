import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EXECUTION_CODES,
  isApprovalValid,
  runOrchestration,
  totalSpend,
  withinBudget,
} from "../lib/ai/orchestrator/execute.js";
import { planOrchestration } from "../lib/ai/orchestrator/engine.js";
import { emptyMeter, recordCall } from "../lib/ai/metering.js";

const OPENAI_OK = { code: "PROVIDER_OK", ok: true, models: ["gpt-4o"] };
const GROQ_OK = { code: "PROVIDER_OK", ok: true, models: ["llama-3.3"] };

function planWithOne() {
  return planOrchestration({
    prompt: "explain this function",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
}

function planWithTwo() {
  return planOrchestration({
    prompt: "explain this function",
    env: { OPENAI_API_KEY: "k", GROQ_API_KEY: "k" },
    probes: { openai: OPENAI_OK, groq: GROQ_OK },
    fanout: 2,
  });
}

const answer = (text) => async () => ({ text, tokensIn: 10, tokensOut: 5 });

test("a plan with nothing connected executes nothing and spends nothing", async () => {
  const plan = planOrchestration({ prompt: "hello", env: {} });
  let called = 0;
  const result = await runOrchestration({
    plan,
    callProvider: async () => {
      called += 1;
      return { text: "x" };
    },
  });
  assert.equal(called, 0);
  assert.equal(result.executed, false);
  assert.equal(result.code, EXECUTION_CODES.notExecutable);
  assert.equal(result.meter.calls, 0);
});

test("a missing caller is reported, never silently skipped", async () => {
  const result = await runOrchestration({ plan: planWithOne() });
  assert.equal(result.executed, false);
  assert.equal(result.code, EXECUTION_CODES.noCaller);
  assert.equal(result.meter.calls, 0);
});

test("an approved plan runs the routed provider and returns its answer", async () => {
  const plan = planWithOne();
  const result = await runOrchestration({
    plan,
    callProvider: answer("voici la réponse"),
    approval: { approved: true, by: "owner", planId: plan.planId },
  });
  assert.equal(result.executed, true);
  assert.equal(result.code, EXECUTION_CODES.ok);
  const generated = result.results.find((entry) => entry.step === "generate");
  assert.equal(generated.providerId, "openai");
  assert.equal(generated.text, "voici la réponse");
  assert.equal(result.meter.calls, 1);
  assert.equal(result.meter.tokensIn, 10);
  assert.equal(result.meter.tokensOut, 5);
});

test("no call happens without a valid approval on the exact plan", async () => {
  const plan = planWithOne();
  let called = 0;
  const callProvider = async () => {
    called += 1;
    return { text: "x" };
  };

  for (const approval of [
    undefined,
    null,
    true,
    { approved: true },
    { approved: true, by: "owner" },
    { approved: true, by: "owner", planId: "plan_other" },
    { approved: "yes", by: "owner", planId: plan.planId },
    { approved: true, by: "", planId: plan.planId },
  ]) {
    const result = await runOrchestration({ plan, callProvider, approval });
    assert.equal(result.code, EXECUTION_CODES.approvalRequired, JSON.stringify(approval));
    assert.equal(result.executed, false);
  }
  assert.equal(called, 0, "an unapproved plan must not spend a single token");
});

test("an approval token only opens its own plan", () => {
  const first = planWithOne();
  const second = planOrchestration({
    prompt: "a different mission",
    env: { OPENAI_API_KEY: "k" },
    probes: { openai: OPENAI_OK },
  });
  assert.equal(isApprovalValid({ approved: true, by: "o", planId: first.planId }, first), true);
  assert.equal(isApprovalValid({ approved: true, by: "o", planId: first.planId }, second), false);
});

test("two providers are asked in parallel and compared", async () => {
  const plan = planWithTwo();
  assert.ok(plan.routing.primary.length >= 2, "test needs two routed providers");
  const result = await runOrchestration({
    plan,
    callProvider: answer("same"),
    approval: { approved: true, by: "owner", planId: plan.planId },
    concurrency: 2,
  });
  const generated = result.results.filter((entry) => entry.step === "generate");
  assert.equal(generated.length, plan.routing.primary.length);
  const compare = result.results.find((entry) => entry.step === "compare");
  assert.ok(compare);
  assert.equal(compare.answers, generated.length);
});

test("identical answers are recorded as agreed, different answers are not", async () => {
  const plan = planWithTwo();
  const same = await runOrchestration({
    plan,
    callProvider: answer("identical"),
    approval: { approved: true, by: "owner", planId: plan.planId },
    concurrency: 2,
  });
  assert.equal(same.results.find((entry) => entry.step === "compare").agreed, true);

  let turn = 0;
  const differ = await runOrchestration({
    plan,
    callProvider: async () => ({ text: `answer-${(turn += 1)}` }),
    approval: { approved: true, by: "owner", planId: plan.planId },
    concurrency: 1,
  });
  assert.equal(differ.results.find((entry) => entry.step === "compare").agreed, false);
});

test("one provider failing does not sink the others", async () => {
  const plan = planWithTwo();
  let turn = 0;
  const result = await runOrchestration({
    plan,
    callProvider: async ({ providerId }) => {
      turn += 1;
      if (turn === 1) throw new Error("boom");
      return { text: `ok from ${providerId}` };
    },
    approval: { approved: true, by: "owner", planId: plan.planId },
    concurrency: 1,
  });
  assert.equal(result.executed, true);
  const failures = result.results.filter((entry) => !entry.ok);
  assert.equal(failures.length, 1);
  // A failure is still a call: the error rate must include it.
  assert.equal(result.meter.calls, plan.routing.primary.length);
  assert.equal(result.meter.errors, 1);
});

test("every provider failing is reported as a failure, not as success", async () => {
  const plan = planWithOne();
  const result = await runOrchestration({
    plan,
    callProvider: async () => {
      throw new Error("down");
    },
    approval: { approved: true, by: "owner", planId: plan.planId },
  });
  assert.equal(result.executed, false);
  assert.equal(result.code, EXECUTION_CODES.providerFailed);
  assert.equal(result.reason, "NO_PROVIDER_ANSWERED");
});

test("an empty answer counts as a failure, not as a result", async () => {
  const plan = planWithOne();
  const result = await runOrchestration({
    plan,
    callProvider: async () => ({ text: "   " }),
    approval: { approved: true, by: "owner", planId: plan.planId },
  });
  assert.equal(result.executed, false);
  assert.equal(result.meter.errors, 1);
});

test("the verifier is never the provider that produced the answer", async () => {
  const plan = planWithTwo();
  const producers = new Set(plan.routing.primary.map((route) => route.providerId));
  const result = await runOrchestration({
    plan,
    callProvider: answer("ok"),
    approval: { approved: true, by: "owner", planId: plan.planId },
    concurrency: 2,
  });
  const verify = result.results.find((entry) => entry.step === "verify");
  if (verify) {
    assert.equal(producers.has(verify.providerId), false);
  }
});

test("a spend limit stops the run before any call", async () => {
  const plan = planWithOne();
  const meter = emptyMeter();
  recordCall(meter, { providerId: "openai", cost: 5, currency: "EUR" });
  let called = 0;
  const result = await runOrchestration({
    plan,
    meter,
    budget: { EUR: 1 },
    callProvider: async () => {
      called += 1;
      return { text: "x" };
    },
    approval: { approved: true, by: "owner", planId: plan.planId },
  });
  assert.equal(called, 0);
  assert.equal(result.code, EXECUTION_CODES.budgetExceeded);
});

test("budgets are checked per currency and never converted", () => {
  const meter = emptyMeter();
  recordCall(meter, { providerId: "a", cost: 10, currency: "USD" });
  assert.equal(totalSpend(meter, "USD"), 10);
  assert.equal(totalSpend(meter, "EUR"), 0);
  // A USD spend cannot exhaust a EUR budget: no rate is invented.
  assert.equal(withinBudget({ EUR: 1 }, meter), true);
  assert.equal(withinBudget({ USD: 1 }, meter), false);
});

test("a failing provider times out instead of hanging the run", async () => {
  const plan = planWithOne();
  const result = await runOrchestration({
    plan,
    timeoutMs: 50,
    callProvider: ({ signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error("aborted")));
      }),
    approval: { approved: true, by: "owner", planId: plan.planId },
  });
  assert.equal(result.executed, false);
  assert.ok(result.durationMs < 2000);
});

test("parallel calls never exceed the bounded concurrency", async () => {
  const plan = planWithTwo();
  let inFlight = 0;
  let peak = 0;
  await runOrchestration({
    plan,
    concurrency: 1,
    approval: { approved: true, by: "owner", planId: plan.planId },
    callProvider: async () => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return { text: "ok" };
    },
  });
  assert.equal(peak, 1);
});

test("the execution is reproducible for identical input", async () => {
  const run = async () => {
    const plan = planWithOne();
    const result = await runOrchestration({
      plan,
      callProvider: answer("fixed"),
      approval: { approved: true, by: "owner", planId: plan.planId },
      now: () => 0,
    });
    return { code: result.code, executed: result.executed, meter: result.meter };
  };
  assert.deepEqual(await run(), await run());
});
