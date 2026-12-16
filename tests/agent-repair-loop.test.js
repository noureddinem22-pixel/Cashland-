import assert from "node:assert/strict";
import { test } from "node:test";
import { AgentGuardrailError } from "../lib/agent/guardrails.js";
import {
  assertProposablePath,
  containsSecret,
  runRepairLoop,
} from "../lib/agent/repair-loop.js";

const failure = { check: "tests", detail: "1 failing test" };
const proposal = { path: "lib/http.js", content: "export const fixed = true;\n" };

function loop(overrides = {}) {
  return runRepairLoop({
    diagnose: async () => failure,
    propose: async () => proposal,
    verify: async () => ({ passed: true }),
    securityAudit: async () => ({ passed: true }),
    ...overrides,
  });
}

test("reports healthy without proposing when diagnostics pass", async () => {
  let proposed = 0;
  const result = await loop({
    diagnose: async () => null,
    propose: async () => {
      proposed += 1;
      return proposal;
    },
  });

  assert.equal(result.status, "healthy");
  assert.equal(result.attempts, 0);
  assert.equal(proposed, 0);
});

test("returns a reviewable proposal and never claims a deployment", async () => {
  const result = await loop();

  assert.equal(result.status, "ready_for_review");
  assert.equal(result.attempts, 1);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.proposal.path, "lib/http.js");
  assert.notEqual(result.status, "deployed");
});

test("retries failed verification and escalates after the attempt budget", async () => {
  let verifications = 0;
  const result = await loop({
    verify: async () => {
      verifications += 1;
      return { passed: false, details: "tests still red" };
    },
  });

  assert.equal(verifications, 3);
  assert.equal(result.status, "escalated");
  assert.equal(result.reason, "MAX_ATTEMPTS");
  assert.equal(result.attempts, 3);
});

test("retries a failed security audit instead of shipping it", async () => {
  let audits = 0;
  const result = await loop({
    securityAudit: async () => {
      audits += 1;
      return { passed: false, findings: ["new dependency advisory"] };
    },
  });

  assert.equal(audits, 3);
  assert.equal(result.status, "escalated");
  assert.equal(result.reason, "MAX_ATTEMPTS");
});

test("refuses a patch that introduces a secret and never verifies it", async () => {
  let verifications = 0;
  const result = await loop({
    propose: async () => ({
      path: "lib/config.js",
      content: `const key = "${["sk", "live", "abcdefghijklmnop1234"].join("_")}";\n`,
    }),
    verify: async () => {
      verifications += 1;
      return { passed: true };
    },
  });

  assert.equal(verifications, 0);
  assert.equal(result.status, "escalated");
  assert.equal(result.reason, "MAX_ATTEMPTS");
});

for (const path of [
  "lib/billing/pricing.js",
  "lib/billing/plans.js",
  "db/migrations/0004_next.sql",
  "lib/accounts/projection.js",
  ".env.local",
  "vercel.json",
  ".github/workflows/vercel-deploy.yml",
]) {
  test(`escalates instead of patching protected path ${path}`, async () => {
    let proposed = 0;
    const result = await loop({
      propose: async () => {
        proposed += 1;
        return { path, content: "// change\n" };
      },
    });

    assert.equal(proposed, 1);
    assert.equal(result.status, "escalated");
    assert.equal(result.reason, "PROTECTED_PATH");
  });
}

test("escalates when the agent produces no proposal", async () => {
  const result = await loop({ propose: async () => null });

  assert.equal(result.status, "escalated");
  assert.equal(result.reason, "NO_PROPOSAL");
});

test("rejects absolute and traversing proposal paths", () => {
  assert.throws(() => assertProposablePath("/etc/passwd"), AgentGuardrailError);
  assert.throws(() => assertProposablePath("../../outside.js"), AgentGuardrailError);
  assert.throws(() => assertProposablePath(""), AgentGuardrailError);
});

test("normalizes a relative proposal path", () => {
  assert.equal(assertProposablePath("./lib/http.js"), "lib/http.js");
  assert.equal(assertProposablePath("lib\\http.js"), "lib/http.js");
});

test("detects secrets and leaves ordinary code untouched", () => {
  const databaseUrl = ["postgres", "//user:pass@host/db"].join(":");
  const privateKeyHeader = ["-----BEGIN", "PRIVATE KEY-----"].join(" ");

  assert.equal(containsSecret("export const a = 1;\n"), false);
  assert.equal(containsSecret(`const url = "${databaseUrl}";\n`), true);
  assert.equal(containsSecret(privateKeyHeader), true);
});

test("validates the attempt budget and the required callbacks", async () => {
  await assert.rejects(() => loop({ maxAttempts: 0 }), TypeError);
  await assert.rejects(() => loop({ verify: undefined }), TypeError);
});

test("emits an ordered trace for the operator", async () => {
  const events = [];
  await loop({ onEvent: (event) => events.push(event.type) });

  assert.deepEqual(events, ["attempt", "ready_for_review"]);
});
