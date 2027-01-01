import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AGENT_ROLES,
  PERMISSION_LEVEL,
  allowedProvidersFor,
  getRole,
  requiresHumanApprovalFor,
  sensitiveActions,
} from "../lib/ai/agents/roster.js";

const REQUESTED = [
  "MASTER COORDINATOR",
  "ARCHITECT AI",
  "SOFTWARE ENGINEER AI",
  "FULL STACK DEVELOPER AI",
  "CYBERSECURITY AI",
  "QA TESTER AI",
  "DEVOPS AI",
  "DATABASE AI",
  "BUSINESS INTELLIGENCE AI",
  "FINANCE ANALYST AI",
  "E-COMMERCE AI",
  "SEO AND MARKETING AI",
  "RESEARCH AI",
  "LEGAL DOCUMENTATION AI",
  "CUSTOMER SUPPORT AI",
  "AUTONOMOUS REPAIR AI",
];

test("the 16 requested roles all exist exactly once", () => {
  assert.equal(AGENT_ROLES.length, REQUESTED.length);
  for (const label of REQUESTED) {
    const matches = AGENT_ROLES.filter((role) => role.label === label);
    assert.equal(matches.length, 1, `missing or duplicated role ${label}`);
  }
  assert.equal(new Set(AGENT_ROLES.map((role) => role.id)).size, AGENT_ROLES.length);
});

test("every role declares its needs, permission and deliverable", () => {
  for (const role of AGENT_ROLES) {
    assert.ok(role.id, role.label);
    assert.ok(Array.isArray(role.needs) && role.needs.length, role.id);
    assert.ok(Object.values(PERMISSION_LEVEL).includes(role.permission), role.id);
    assert.ok(role.responsibility, role.id);
    assert.ok(role.deliverable, role.id);
  }
});

test("no role may execute directly: every mutation needs a human", () => {
  for (const role of AGENT_ROLES) {
    assert.notEqual(role.permission, PERMISSION_LEVEL.execute, role.id);
    for (const action of ["write", "execute", "deploy", "merge", "publish"]) {
      assert.equal(
        requiresHumanApprovalFor(role.id, action),
        true,
        `${role.id}/${action}`,
      );
    }
  }
});

test("sensitive actions always need human approval, for every role", () => {
  for (const action of sensitiveActions()) {
    for (const role of AGENT_ROLES) {
      assert.equal(
        requiresHumanApprovalFor(role.id, action),
        true,
        `${role.id}/${action}`,
      );
    }
  }
});

test("an unknown role fails closed", () => {
  assert.equal(requiresHumanApprovalFor("not-a-role", "read"), true);
  assert.deepEqual(allowedProvidersFor("not-a-role", ["openai"]).allowed, []);
  assert.equal(getRole("not-a-role"), null);
});

test("reading never needs approval, whatever the role", () => {
  for (const role of AGENT_ROLES) {
    assert.equal(requiresHumanApprovalFor(role.id, "read"), false, role.id);
    assert.equal(requiresHumanApprovalFor(role.id), false, role.id);
  }
});

test("the research role is restricted to providers that actually search the web", () => {
  const { allowed, rejected, policy } = allowedProvidersFor("research", [
    "openai",
    "groq",
    "perplexity",
    "openrouter",
  ]);
  assert.equal(policy, "restrict");
  assert.deepEqual(allowed, ["openai", "perplexity"]);
  assert.equal(rejected.length, 2);
  assert.ok(rejected.every((entry) => entry.reason === "ROLE_RESTRICTS_PROVIDER"));
});

test("a preferring role puts its preferred providers first but keeps fallbacks", () => {
  const { allowed, policy } = allowedProvidersFor("finance-analyst", [
    "groq",
    "openai",
    "google",
  ]);
  assert.equal(policy, "prefer");
  assert.equal(allowed.length, 3);
  assert.deepEqual(allowed.slice(0, 2), ["openai", "google"]);
  assert.equal(allowed.at(-1), "groq");
});

test("with nothing connected no role has an allowed provider", () => {
  for (const role of AGENT_ROLES) {
    const { allowed } = allowedProvidersFor(role.id, []);
    assert.deepEqual(allowed, [], role.id);
  }
});

test("provider access is deterministic", () => {
  const first = allowedProvidersFor("seo-marketing", ["openai", "groq"]);
  const second = allowedProvidersFor("seo-marketing", ["openai", "groq"]);
  assert.deepEqual(first, second);
});
