import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { createTools } from "../lib/agent/tools.js";

let root;
let tools;

before(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "dahka-agent-"));
  await fs.mkdir(path.join(root, "lib"), { recursive: true });
  await fs.mkdir(path.join(root, "tests"), { recursive: true });
  await fs.mkdir(path.join(root, ".github", "workflows"), { recursive: true });
  await fs.mkdir(path.join(root, "node_modules", "pkg"), { recursive: true });

  await fs.writeFile(
    path.join(root, "package.json"),
    JSON.stringify({
      name: "fixture",
      version: "1.0.0",
      type: "module",
      scripts: { test: "node --test" },
      dependencies: { next: "15.0.0" },
      devDependencies: { eslint: "9.0.0" },
    }),
  );
  await fs.writeFile(path.join(root, "README.md"), "# DAHKA fixture\n");
  await fs.writeFile(path.join(root, "lib", "a.js"), "export const value = 1;\n");
  await fs.writeFile(path.join(root, ".env"), "SECRET=should-not-be-read\n");
  await fs.writeFile(path.join(root, ".env.example"), "DAHKA_WORKER_URL=\n");
  await fs.writeFile(path.join(root, "tests", "a.test.js"), "// test\n");
  await fs.writeFile(path.join(root, ".github", "workflows", "ci.yml"), "name: CI\n");
  await fs.writeFile(path.join(root, "node_modules", "pkg", "index.js"), "// x\n");

  tools = createTools({ root, runChecks: false });
});

after(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

test("list_files lists the project and hides generated or env files", async () => {
  const result = await tools.execute("list_files", { depth: 2 });
  assert.ok(result.entries.includes("README.md"));
  assert.ok(result.entries.includes("lib/"));
  assert.ok(result.entries.includes("lib/a.js"));
  assert.ok(result.entries.includes(".env.example"));
  assert.ok(!result.entries.includes(".env"));
  assert.ok(!result.entries.some((entry) => entry.includes("node_modules")));
});

test("read_file reads text and blocks env or traversal", async () => {
  const result = await tools.execute("read_file", { path: "README.md" });
  assert.equal(result.content, "# DAHKA fixture\n");

  const example = await tools.execute("read_file", { path: ".env.example" });
  assert.match(example.content, /DAHKA_WORKER_URL/);

  await assert.rejects(() => tools.execute("read_file", { path: ".env" }), {
    code: "PATH_BLOCKED",
  });
  await assert.rejects(() => tools.execute("read_file", { path: "../outside.txt" }), {
    code: "PATH_OUTSIDE_ROOT",
  });
});

test("read_file rejects binary and oversized files", async () => {
  await fs.writeFile(path.join(root, "binary.bin"), Buffer.from([0, 1, 2, 3]));
  await assert.rejects(() => tools.execute("read_file", { path: "binary.bin" }), {
    code: "BINARY_FILE",
  });

  await fs.writeFile(path.join(root, "large.txt"), "a".repeat(64 * 1024 + 1));
  await assert.rejects(() => tools.execute("read_file", { path: "large.txt" }), {
    code: "FILE_TOO_LARGE",
  });
});

test("read_file refuses a symlink that escapes the root", async () => {
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "dahka-outside-"));
  try {
    await fs.writeFile(path.join(outside, "secret.txt"), "outside\n");
    await fs.symlink(outside, path.join(root, "escape"), "dir");
    await assert.rejects(
      () => tools.execute("read_file", { path: "escape/secret.txt" }),
      { code: "PATH_OUTSIDE_ROOT" },
    );
  } finally {
    await fs.rm(outside, { recursive: true, force: true });
    await fs.rm(path.join(root, "escape"), { force: true });
  }
});

test("search_text caps matches at 50", async () => {
  for (let index = 0; index < 60; index += 1) {
    await fs.writeFile(path.join(root, `needle-${index}.txt`), "needle\n");
  }
  const result = await tools.execute("search_text", { query: "needle" });
  assert.equal(result.matches.length, 50);
  assert.equal(result.truncated, true);
});

test("search_text finds matches and skips env files", async () => {
  const result = await tools.execute("search_text", { query: "DAHKA" });
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].path, "README.md");
  assert.equal(result.matches[0].line, 1);

  const secret = await tools.execute("search_text", { query: "should-not-be-read" });
  assert.equal(secret.matches.length, 0);
});

test("project_summary reports package, tests and workflows", async () => {
  const summary = await tools.execute("project_summary", {});
  assert.equal(summary.name, "fixture");
  assert.equal(summary.testFiles, 1);
  assert.deepEqual(summary.workflows, ["ci.yml"]);
  assert.ok(summary.directories.includes("lib"));
});

test("propose_patch writes to the sandbox without touching source", async () => {
  const result = await tools.execute("propose_patch", {
    path: "lib/a.js",
    content: "export const value = 2;\n",
    reason: "fixture",
  });

  assert.equal(result.applied, false);
  assert.match(result.proposalPath, /^\.agent-sandbox\/proposals\//);
  const source = await fs.readFile(path.join(root, "lib", "a.js"), "utf8");
  assert.equal(source, "export const value = 1;\n");
  const proposal = await fs.readFile(path.join(root, result.proposalPath), "utf8");
  assert.equal(proposal, "export const value = 2;\n");
});

test("propose_patch refuses env files and traversal", async () => {
  await assert.rejects(
    () =>
      tools.execute("propose_patch", {
        path: ".env",
        content: "SECRET=x\n",
      }),
    { code: "PATH_BLOCKED" },
  );
  await assert.rejects(
    () =>
      tools.execute("propose_patch", {
        path: "../outside.js",
        content: "export {};\n",
      }),
    { code: "PATH_OUTSIDE_ROOT" },
  );
});

test("run_check is disabled by default and rejects non-allowlisted commands", async () => {
  await assert.rejects(() => tools.execute("run_check", { command: "npm test" }), {
    code: "TOOL_DISABLED",
  });

  const enabled = createTools({ root, runChecks: true });
  await assert.rejects(
    () => enabled.execute("run_check", { command: "npm test && rm -rf /" }),
    { code: "COMMAND_NOT_ALLOWED" },
  );

  const result = await enabled.execute("run_check", { command: "git status --short" });
  assert.equal(typeof result.exitCode, "number");
});
