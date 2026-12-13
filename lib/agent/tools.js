import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  AgentGuardrailError,
  assertInsideRoot,
  assertSafeCommand,
  assertSandboxPath,
  limitText,
  redactSecrets,
} from "./guardrails.js";

const execFileAsync = promisify(execFile);

const MAX_READ_BYTES = 64 * 1024;
const MAX_SEARCH_BYTES = 256 * 1024;
const MAX_SEARCH_MATCHES = 50;
const MAX_LIST_ENTRIES = 200;
const MAX_COMMAND_OUTPUT = 20 * 1024;

const TEXT_EXTENSIONS = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".yml",
  ".yaml",
  ".css",
  ".html",
  ".txt",
]);

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  "build",
  "coverage",
  ".vercel",
  ".agent-sandbox",
  "playwright-report",
  "test-results",
]);

const definitions = [
  {
    name: "list_files",
    description:
      "List project files and directories. Read-only. Paths are relative to the repository root.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Directory relative to the root." },
        depth: { type: "integer", minimum: 1, maximum: 3 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "read_file",
    description:
      "Read a UTF-8 text file inside the repository. Read-only. Secrets are redacted.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "File relative to the root." },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "search_text",
    description:
      "Case-insensitive substring search across text files. Read-only. Returns file, line and a short excerpt.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 2 },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "project_summary",
    description:
      "Return package metadata, top-level directories, test count and workflow names.",
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "propose_patch",
    description:
      "Write a proposed file under .agent-sandbox/proposals/ for human review. Never modifies source files.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Target source path." },
        content: { type: "string", description: "Full proposed file content." },
        reason: { type: "string", description: "Why the patch is needed." },
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
  },
  {
    name: "run_check",
    description:
      "Run an allowlisted verification command (npm test, build, lint, format check, secret scan, repo audit, env check, git status/diff). Disabled unless the agent is started with --checks.",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "Exact allowlisted command." },
      },
      required: ["command"],
      additionalProperties: false,
    },
  },
];

function asString(value, name) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AgentGuardrailError(
      "INVALID_ARGUMENT",
      `${name} must be a non-empty string`,
    );
  }
  return value;
}

function asDepth(value) {
  const depth = Number.isInteger(value) ? value : 2;
  if (depth < 1 || depth > 3) {
    throw new AgentGuardrailError("INVALID_ARGUMENT", "depth must be between 1 and 3");
  }
  return depth;
}

function isBlockedEnvName(name) {
  return name === ".env" || (name.startsWith(".env.") && name !== ".env.example");
}

async function walk(root, current, depth, results) {
  if (results.length >= MAX_LIST_ENTRIES || depth < 0) return;

  const entries = await fs.readdir(current, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));

  for (const entry of entries) {
    if (results.length >= MAX_LIST_ENTRIES) break;
    if (isBlockedEnvName(entry.name)) continue;

    const absolute = path.join(current, entry.name);
    const relative = path.relative(root, absolute);

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      results.push(`${relative}/`);
      if (depth > 0) await walk(root, absolute, depth - 1, results);
    } else if (entry.isFile()) {
      results.push(relative);
    }
  }
}

function safeEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (/KEY|TOKEN|SECRET|PASSWORD|COOKIE|AUTH/i.test(key)) continue;
    env[key] = value;
  }
  env.CI = "1";
  return env;
}

export function createTools({
  root = process.cwd(),
  sandboxDir = ".agent-sandbox",
  runChecks = false,
} = {}) {
  const resolvedRoot = path.resolve(root);

  const handlers = {
    async list_files(args) {
      const target = assertInsideRoot(resolvedRoot, args.path ?? ".");
      const stat = await fs.stat(target);
      if (!stat.isDirectory()) {
        throw new AgentGuardrailError(
          "NOT_A_DIRECTORY",
          "list_files expects a directory",
        );
      }
      const entries = [];
      await walk(resolvedRoot, target, asDepth(args.depth), entries);
      return {
        path: path.relative(resolvedRoot, target) || ".",
        entries,
        truncated: entries.length >= MAX_LIST_ENTRIES,
      };
    },

    async read_file(args) {
      const target = assertInsideRoot(resolvedRoot, asString(args.path, "path"));
      const real = await fs.realpath(target);
      assertInsideRoot(resolvedRoot, real);
      const stat = await fs.stat(real);
      if (!stat.isFile()) {
        throw new AgentGuardrailError("NOT_A_FILE", "read_file expects a file");
      }
      if (stat.size > MAX_READ_BYTES) {
        throw new AgentGuardrailError(
          "FILE_TOO_LARGE",
          `File exceeds ${MAX_READ_BYTES} bytes`,
        );
      }
      const content = await fs.readFile(real, "utf8");
      if (content.includes("\u0000")) {
        throw new AgentGuardrailError("BINARY_FILE", "Binary files are not readable");
      }
      return {
        path: path.relative(resolvedRoot, real),
        bytes: stat.size,
        content: redactSecrets(content),
      };
    },

    async search_text(args) {
      const query = asString(args.query, "query").toLowerCase();
      if (query.length < 2) {
        throw new AgentGuardrailError(
          "INVALID_ARGUMENT",
          "query must be at least 2 chars",
        );
      }
      const matches = [];

      async function searchDirectory(directory) {
        if (matches.length >= MAX_SEARCH_MATCHES) return;
        const entries = await fs.readdir(directory, { withFileTypes: true });

        for (const entry of entries) {
          if (matches.length >= MAX_SEARCH_MATCHES) return;
          if (isBlockedEnvName(entry.name)) continue;

          const absolute = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) await searchDirectory(absolute);
            continue;
          }
          if (!entry.isFile() || !TEXT_EXTENSIONS.has(path.extname(entry.name))) {
            continue;
          }

          const stat = await fs.stat(absolute);
          if (stat.size > MAX_SEARCH_BYTES) continue;
          const content = await fs.readFile(absolute, "utf8");
          if (content.includes("\u0000")) continue;

          const lines = content.split(/\r?\n/);
          for (let index = 0; index < lines.length; index += 1) {
            if (!lines[index].toLowerCase().includes(query)) continue;
            matches.push({
              path: path.relative(resolvedRoot, absolute),
              line: index + 1,
              text: limitText(redactSecrets(lines[index].trim()), 300),
            });
            if (matches.length >= MAX_SEARCH_MATCHES) return;
          }
        }
      }

      await searchDirectory(resolvedRoot);
      return {
        query,
        matches,
        truncated: matches.length >= MAX_SEARCH_MATCHES,
      };
    },

    async project_summary() {
      const packageJson = JSON.parse(
        await fs.readFile(path.join(resolvedRoot, "package.json"), "utf8"),
      );
      const rootEntries = await fs.readdir(resolvedRoot, { withFileTypes: true });
      const directories = rootEntries
        .filter(
          (entry) =>
            entry.isDirectory() &&
            !entry.name.startsWith(".") &&
            !SKIP_DIRS.has(entry.name),
        )
        .map((entry) => entry.name)
        .sort();

      const tests = await fs.readdir(path.join(resolvedRoot, "tests")).catch(() => []);
      const workflows = await fs
        .readdir(path.join(resolvedRoot, ".github", "workflows"))
        .catch(() => []);

      return {
        name: packageJson.name,
        version: packageJson.version,
        scripts: Object.keys(packageJson.scripts ?? {}),
        dependencies: Object.keys(packageJson.dependencies ?? {}),
        devDependencies: Object.keys(packageJson.devDependencies ?? {}),
        directories,
        testFiles: tests.filter((name) => name.endsWith(".test.js")).length,
        workflows: workflows.filter(
          (name) => name.endsWith(".yml") || name.endsWith(".yaml"),
        ),
      };
    },

    async propose_patch(args) {
      const targetPath = asString(args.path, "path");
      const content = asString(args.content, "content");
      if (content.length > 200000) {
        throw new AgentGuardrailError("PATCH_TOO_LARGE", "Patch exceeds 200000 chars");
      }

      const target = assertInsideRoot(resolvedRoot, targetPath);
      const relative = path.relative(resolvedRoot, target);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const destination = assertSandboxPath(
        resolvedRoot,
        sandboxDir,
        path.join("proposals", stamp, relative),
      );

      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, content, "utf8");
      await fs.writeFile(
        path.join(path.dirname(destination), ".proposal.json"),
        JSON.stringify(
          {
            targetPath: relative,
            reason: args.reason ?? "",
            createdAt: new Date().toISOString(),
            applied: false,
          },
          null,
          2,
        ),
        "utf8",
      );

      return {
        targetPath: relative,
        proposalPath: path.relative(resolvedRoot, destination),
        bytes: Buffer.byteLength(content),
        applied: false,
      };
    },

    async run_check(args) {
      if (!runChecks) {
        throw new AgentGuardrailError(
          "TOOL_DISABLED",
          "run_check is disabled; start the agent with --checks to enable it.",
        );
      }
      const command = asString(args.command, "command");
      const { file, args: commandArgs } = assertSafeCommand(command);

      try {
        const { stdout, stderr } = await execFileAsync(file, commandArgs, {
          cwd: resolvedRoot,
          env: safeEnv(),
          timeout: 120000,
          maxBuffer: 2 * 1024 * 1024,
          shell: false,
        });
        return {
          command,
          exitCode: 0,
          stdout: limitText(redactSecrets(stdout), MAX_COMMAND_OUTPUT),
          stderr: limitText(redactSecrets(stderr), MAX_COMMAND_OUTPUT),
        };
      } catch (error) {
        return {
          command,
          exitCode: typeof error.code === "number" ? error.code : 1,
          stdout: limitText(redactSecrets(error.stdout ?? ""), MAX_COMMAND_OUTPUT),
          stderr: limitText(
            redactSecrets(error.stderr ?? error.message ?? ""),
            MAX_COMMAND_OUTPUT,
          ),
          timedOut: error.killed === true || error.signal === "SIGTERM",
        };
      }
    },
  };

  async function execute(name, args = {}) {
    const handler = handlers[name];
    if (!handler) {
      throw new AgentGuardrailError("TOOL_NOT_FOUND", `Unknown tool: ${name}`);
    }
    return handler(args ?? {});
  }

  return {
    root: resolvedRoot,
    sandboxDir,
    runChecks,
    definitions,
    execute,
  };
}
