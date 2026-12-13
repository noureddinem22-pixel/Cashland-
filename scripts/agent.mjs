#!/usr/bin/env node
import { createAgent } from "../lib/agent/index.js";

function parseArgs(argv) {
  const options = { maxSteps: 6, checks: false, json: false, goal: "", help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--goal") options.goal = argv[++index] ?? "";
    else if (arg === "--max-steps") options.maxSteps = Number(argv[++index] ?? 6);
    else if (arg === "--checks") options.checks = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (!arg.startsWith("-")) options.goal = arg;
  }

  return options;
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8").trim();
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log('Usage: npm run agent -- --goal "..." [--max-steps 6] [--checks] [--json]');
  process.exit(0);
}

const goal = options.goal || (process.stdin.isTTY ? "" : await readStdin());
if (!goal.trim()) {
  console.error('Usage: npm run agent -- --goal "..."');
  process.exit(2);
}

const agent = createAgent({
  root: process.cwd(),
  maxSteps: options.maxSteps,
  runChecks: options.checks,
});

if (!agent.llm.isConfigured()) {
  console.error(
    "Agent LLM is not configured. Set AGENT_LLM_BASE_URL, AGENT_LLM_API_KEY and AGENT_LLM_MODEL.",
  );
  process.exit(2);
}

const result = await agent.run(goal, {
  onEvent: (event) => {
    if (!options.json) console.error(`[${event.type}] ${JSON.stringify(event)}`);
  },
});

if (options.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(result.answer);
  console.error(`\n[stopped: ${result.stopped}, steps: ${result.steps.length}]`);
}
