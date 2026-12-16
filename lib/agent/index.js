import { createLlmClientFromEnv } from "./llm.js";
import { runAgent } from "./planner.js";
import { createTools } from "./tools.js";

export { AgentGuardrailError } from "./guardrails.js";
export {
  assertInsideRoot,
  assertSafeCommand,
  assertSandboxPath,
  limitText,
  redactSecrets,
} from "./guardrails.js";
export { createLlmClient, createLlmClientFromEnv, LlmError } from "./llm.js";
export { createMemory } from "./memory.js";
export { AGENT_SYSTEM_PROMPT, extractJson, runAgent } from "./planner.js";
export {
  DEFAULT_MAX_ATTEMPTS,
  assertProposablePath,
  containsSecret,
  runRepairLoop,
} from "./repair-loop.js";
export { createTools } from "./tools.js";

export function createAgent({
  root = process.cwd(),
  llm,
  tools,
  memory,
  maxSteps = 6,
  runChecks = false,
  sandboxDir = ".agent-sandbox",
} = {}) {
  const client = llm ?? createLlmClientFromEnv();
  const toolset = tools ?? createTools({ root, sandboxDir, runChecks });

  return {
    llm: client,
    tools: toolset,
    run: (goal, options = {}) =>
      runAgent({
        goal,
        llm: client,
        tools: toolset,
        memory,
        maxSteps,
        ...options,
      }),
  };
}
