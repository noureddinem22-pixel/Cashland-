import path from "node:path";

const BLOCKED_SEGMENTS = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  "build",
  "coverage",
  ".vercel",
  "playwright-report",
  "test-results",
]);

const SECRET_PATTERNS = [
  { name: "stripe-live-key", regex: /\bsk_live_[A-Za-z0-9]{16,}\b/g },
  { name: "stripe-test-key", regex: /\bsk_test_[A-Za-z0-9]{20,}\b/g },
  { name: "stripe-webhook-secret", regex: /\bwhsec_[A-Za-z0-9]{16,}\b/g },
  { name: "github-pat", regex: /\bghp_[A-Za-z0-9]{30,}\b/g },
  { name: "github-fine-grained-pat", regex: /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g },
  { name: "aws-access-key", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "slack-token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: "google-api-key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: "openai-key", regex: /\bsk-[A-Za-z0-9]{20,}\b/g },
  {
    name: "private-key",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    name: "database-url",
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s:@/]+:[^\s@/]+@/g,
  },
];

const ALLOWED_COMMANDS = new Set([
  "npm test",
  "npm run build",
  "npm run lint",
  "npm run format:check",
  "npm run scan:secrets",
  "npm run audit:repo",
  "npm run check:env",
  "git status --short",
  "git diff --stat",
  "git diff --check",
]);

export class AgentGuardrailError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AgentGuardrailError";
    this.code = code;
  }
}

export function assertInsideRoot(root, candidate, { allowSandbox = false } = {}) {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, candidate ?? ".");
  const relative = path.relative(resolvedRoot, resolved);

  if (relative === "") return resolved;
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new AgentGuardrailError(
      "PATH_OUTSIDE_ROOT",
      `Path escapes the project root: ${candidate}`,
    );
  }

  const segments = relative.split(path.sep).filter(Boolean);
  for (const segment of segments) {
    if (BLOCKED_SEGMENTS.has(segment)) {
      throw new AgentGuardrailError(
        "PATH_BLOCKED",
        `Path segment is blocked: ${segment}`,
      );
    }
    if (segment === ".agent-sandbox" && !allowSandbox) {
      throw new AgentGuardrailError("PATH_BLOCKED", "The agent sandbox is not readable.");
    }
    if (
      segment === ".env" ||
      (segment.startsWith(".env.") && segment !== ".env.example")
    ) {
      throw new AgentGuardrailError("PATH_BLOCKED", "Environment files are blocked.");
    }
  }

  return resolved;
}

export function assertSandboxPath(root, sandboxDir, candidate) {
  const sandboxRoot = path.resolve(root, sandboxDir);
  const resolved = path.resolve(sandboxRoot, candidate);
  const relative = path.relative(sandboxRoot, resolved);

  if (relative === "" || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new AgentGuardrailError(
      "PATH_OUTSIDE_SANDBOX",
      `Path escapes the agent sandbox: ${candidate}`,
    );
  }

  return resolved;
}

export function redactSecrets(text) {
  if (typeof text !== "string") return text;
  let output = text;
  for (const { name, regex } of SECRET_PATTERNS) {
    output = output.replace(regex, `[REDACTED:${name}]`);
  }
  return output;
}

export function limitText(text, maxChars = 20000) {
  if (typeof text !== "string") return "";
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n[truncated]`;
}

export function assertSafeCommand(command) {
  const normalized = String(command ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!ALLOWED_COMMANDS.has(normalized)) {
    throw new AgentGuardrailError(
      "COMMAND_NOT_ALLOWED",
      `Command is not allowlisted: ${normalized}`,
    );
  }

  const [file, ...args] = normalized.split(" ");
  return { file, args };
}
