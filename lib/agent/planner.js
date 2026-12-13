import { AgentGuardrailError, limitText, redactSecrets } from "./guardrails.js";
import { createMemory } from "./memory.js";

export const AGENT_SYSTEM_PROMPT = `You are a senior software engineer assistant working inside a repository.
You can inspect files with read-only tools and propose patches. You cannot modify source files.
Rules:
- Never invent file contents; read them first.
- Never print secrets, tokens or environment values.
- Prefer small, testable changes and cite the files you inspected.
- Return JSON only, with no markdown fences.
- To use a tool: {"action":"tool","tool":"read_file","args":{"path":"README.md"}}
- To finish: {"action":"final","content":"your answer"}`;

export function extractJson(text) {
  if (typeof text !== "string") return null;

  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function runAgent({
  goal,
  llm,
  tools,
  memory,
  maxSteps = 6,
  onEvent = () => {},
} = {}) {
  if (!llm || typeof llm.complete !== "function") {
    throw new TypeError("llm.complete is required");
  }
  if (
    !tools ||
    typeof tools.execute !== "function" ||
    !Array.isArray(tools.definitions)
  ) {
    throw new TypeError("tools.execute and tools.definitions are required");
  }
  if (typeof goal !== "string" || !goal.trim()) {
    throw new TypeError("goal is required");
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new TypeError("maxSteps must be a positive integer");
  }

  const mem =
    memory ??
    createMemory({
      system: AGENT_SYSTEM_PROMPT,
      maxMessages: 24,
      maxChars: 30000,
    });

  const trace = [];
  mem.add({
    role: "user",
    content: `Goal:\n${goal.trim()}\n\nTools (JSON schema):\n${JSON.stringify(
      tools.definitions,
      null,
      2,
    )}\n\nReturn one JSON object per turn.`,
  });

  let invalidJsonCount = 0;

  for (let step = 1; step <= maxSteps; step += 1) {
    onEvent({ type: "llm_request", step, messages: mem.size() });
    const response = await llm.complete({ messages: mem.snapshot() });
    const content = limitText(redactSecrets(response.content ?? ""), 12000);
    const parsed = extractJson(content);

    if (!parsed) {
      invalidJsonCount += 1;
      onEvent({ type: "invalid_json", step, attempt: invalidJsonCount });
      mem.add({ role: "assistant", content });
      mem.add({
        role: "user",
        content:
          "Your previous response was not valid JSON. Return JSON only, no markdown.",
      });
      if (invalidJsonCount >= 2) {
        throw new AgentGuardrailError(
          "AGENT_INVALID_JSON",
          "The model did not return valid JSON twice.",
        );
      }
      continue;
    }

    if (parsed.action === "final") {
      const answer = redactSecrets(String(parsed.content ?? ""));
      onEvent({ type: "final", step, chars: answer.length });
      return { answer, steps: trace, stopped: "final" };
    }

    if (parsed.action !== "tool" || typeof parsed.tool !== "string") {
      mem.add({ role: "assistant", content });
      mem.add({
        role: "user",
        content:
          'Invalid action. Use {"action":"tool","tool":"name","args":{...}} or {"action":"final","content":"..."}.',
      });
      continue;
    }

    const toolName = parsed.tool;
    const toolArgs = parsed.args && typeof parsed.args === "object" ? parsed.args : {};

    onEvent({ type: "tool_call", step, tool: toolName, args: toolArgs });

    let result;
    try {
      result = await tools.execute(toolName, toolArgs);
    } catch (error) {
      result = {
        error: error instanceof Error ? error.message : "Tool failed",
        code: error?.code ?? "TOOL_ERROR",
      };
      onEvent({ type: "tool_error", step, tool: toolName, code: result.code });
    }

    trace.push({ step, tool: toolName, args: toolArgs, result });
    mem.add({ role: "assistant", content });
    mem.add({
      role: "user",
      content: `TOOL_RESULT ${toolName}:\n${limitText(
        redactSecrets(JSON.stringify(result, null, 2)),
        8000,
      )}`,
    });
  }

  onEvent({ type: "max_steps", steps: maxSteps });
  return {
    answer: "Maximum number of steps reached without a final answer.",
    steps: trace,
    stopped: "max_steps",
  };
}
