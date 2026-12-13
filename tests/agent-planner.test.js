import assert from "node:assert/strict";
import { test } from "node:test";
import { extractJson, runAgent } from "../lib/agent/planner.js";

function sequenceLlm(responses) {
  let index = 0;
  return {
    complete: async () => ({
      content: responses[Math.min(index++, responses.length - 1)],
    }),
  };
}

function fakeTools(execute = async () => ({ ok: true })) {
  return {
    definitions: [
      {
        name: "read_file",
        description: "Read a file",
        parameters: { type: "object", properties: { path: { type: "string" } } },
      },
    ],
    execute,
  };
}

test("extractJson handles fenced JSON and surrounding text", () => {
  assert.deepEqual(extractJson('```json\n{"action":"final","content":"ok"}\n```'), {
    action: "final",
    content: "ok",
  });
  assert.deepEqual(extractJson('prefix {"action":"final"} suffix'), {
    action: "final",
  });
  assert.equal(extractJson("not json"), null);
});

test("planner executes a tool then returns the final answer", async () => {
  const calls = [];
  const tools = fakeTools(async (name, args) => {
    calls.push({ name, args });
    return { content: "hello" };
  });
  const llm = sequenceLlm([
    '{"action":"tool","tool":"read_file","args":{"path":"README.md"}}',
    '{"action":"final","content":"Done"}',
  ]);

  const result = await runAgent({ goal: "Inspect the README", llm, tools });

  assert.equal(result.answer, "Done");
  assert.equal(result.stopped, "final");
  assert.equal(result.steps.length, 1);
  assert.deepEqual(calls, [{ name: "read_file", args: { path: "README.md" } }]);
});

test("planner retries once after invalid JSON", async () => {
  const llm = sequenceLlm(["not json", '{"action":"final","content":"Recovered"}']);
  const result = await runAgent({ goal: "Test recovery", llm, tools: fakeTools() });
  assert.equal(result.answer, "Recovered");
});

test("planner fails after two invalid JSON responses", async () => {
  const llm = sequenceLlm(["nope", "still nope"]);
  await assert.rejects(
    () => runAgent({ goal: "Test failure", llm, tools: fakeTools() }),
    { code: "AGENT_INVALID_JSON" },
  );
});

test("planner turns tool errors into observations", async () => {
  const tools = fakeTools(async () => {
    const error = new Error("boom");
    error.code = "BOOM";
    throw error;
  });
  const llm = sequenceLlm([
    '{"action":"tool","tool":"read_file","args":{"path":"missing"}}',
    '{"action":"final","content":"Recovered from tool error"}',
  ]);

  const result = await runAgent({ goal: "Handle a tool error", llm, tools });
  assert.equal(result.answer, "Recovered from tool error");
  assert.equal(result.steps[0].result.code, "BOOM");
});

test("planner stops at max steps", async () => {
  const llm = sequenceLlm(['{"action":"tool","tool":"read_file","args":{}}']);
  const result = await runAgent({
    goal: "Loop",
    llm,
    tools: fakeTools(),
    maxSteps: 2,
  });
  assert.equal(result.stopped, "max_steps");
  assert.equal(result.steps.length, 2);
});

test("planner redacts secrets from the final answer", async () => {
  const fakeKey = ["sk", "live", "abcdefghijklmnop"].join("_");
  const llm = sequenceLlm([`{"action":"final","content":"key ${fakeKey}"}`]);
  const result = await runAgent({ goal: "Do not leak", llm, tools: fakeTools() });
  assert.match(result.answer, /\[REDACTED:stripe-live-key\]/);
  assert.doesNotMatch(result.answer, /abcdefghijklmnop/);
});
