import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import {
  assertInsideRoot,
  assertSafeCommand,
  assertSandboxPath,
  limitText,
  redactSecrets,
} from "../lib/agent/guardrails.js";

const ROOT = "/tmp/dahka-project";

test("assertInsideRoot accepts a nested path", () => {
  assert.equal(
    assertInsideRoot(ROOT, "lib/agent/tools.js"),
    path.resolve(ROOT, "lib/agent/tools.js"),
  );
});

test("assertInsideRoot rejects traversal outside the root", () => {
  assert.throws(() => assertInsideRoot(ROOT, "../secret.txt"), {
    code: "PATH_OUTSIDE_ROOT",
  });
});

test("assertInsideRoot blocks generated directories and env files", () => {
  assert.throws(() => assertInsideRoot(ROOT, "node_modules/pkg/index.js"), {
    code: "PATH_BLOCKED",
  });
  assert.throws(() => assertInsideRoot(ROOT, ".env"), { code: "PATH_BLOCKED" });
  assert.throws(() => assertInsideRoot(ROOT, ".env.local"), {
    code: "PATH_BLOCKED",
  });
});

test("assertInsideRoot allows the documented env example", () => {
  assert.equal(
    assertInsideRoot(ROOT, ".env.example"),
    path.resolve(ROOT, ".env.example"),
  );
});

test("assertInsideRoot blocks sandbox reads unless explicitly allowed", () => {
  assert.throws(() => assertInsideRoot(ROOT, ".agent-sandbox/notes.md"), {
    code: "PATH_BLOCKED",
  });
  assert.equal(
    assertInsideRoot(ROOT, ".agent-sandbox/notes.md", { allowSandbox: true }),
    path.resolve(ROOT, ".agent-sandbox/notes.md"),
  );
});

test("assertSandboxPath rejects paths outside the sandbox", () => {
  assert.throws(() => assertSandboxPath(ROOT, ".agent-sandbox", "../source.js"), {
    code: "PATH_OUTSIDE_SANDBOX",
  });
});

test("redactSecrets masks common credential formats", () => {
  const stripeKey = ["sk", "live", "abcdefghijklmnop"].join("_");
  const githubToken = ["ghp", "abcdefghijklmnopqrstuvwxyz123456"].join("_");
  const databaseUrl = ["postgres://", "user:pass@", "db.example.com/app"].join("");
  const privateKey = ["-----BEGIN ", "PRIVATE KEY-----"].join("");

  const output = redactSecrets(
    `key=${stripeKey} token=${githubToken} url=${databaseUrl} ${privateKey}`,
  );

  assert.match(output, /\[REDACTED:stripe-live-key\]/);
  assert.match(output, /\[REDACTED:github-pat\]/);
  assert.match(output, /\[REDACTED:database-url\]/);
  assert.match(output, /\[REDACTED:private-key\]/);
  assert.doesNotMatch(output, /abcdefghijklmnop/);
});

test("limitText truncates long text", () => {
  const output = limitText("abcdefghij", 4);
  assert.equal(output, "abcd\n[truncated]");
});

test("assertSafeCommand allows exact commands only", () => {
  assert.deepEqual(assertSafeCommand("npm test"), {
    file: "npm",
    args: ["test"],
  });
  assert.deepEqual(assertSafeCommand("git   status   --short"), {
    file: "git",
    args: ["status", "--short"],
  });
  assert.throws(() => assertSafeCommand("npm test && rm -rf /"), {
    code: "COMMAND_NOT_ALLOWED",
  });
  assert.throws(() => assertSafeCommand("curl https://example.com"), {
    code: "COMMAND_NOT_ALLOWED",
  });
});
