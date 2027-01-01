import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_REPOS,
  STALE_BRANCH_DAYS,
  STALE_PR_DAYS,
  summarizeDevops,
} from "../lib/devops/engine.js";

const NOW = Date.parse("2027-01-01T12:00:00.000Z");

function daysAgo(days) {
  return new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();
}

function repo(overrides = {}) {
  return {
    repo: "owner/repo",
    defaultBranch: "main",
    workflowRuns: [
      {
        id: 1,
        name: "ci",
        status: "completed",
        conclusion: "success",
        branch: "main",
        createdAt: daysAgo(1),
      },
    ],
    latestCommit: { sha: "abcdef1234567890", message: "feat", committedAt: daysAgo(2) },
    pullRequests: [],
    ...overrides,
  };
}

test("an unconfigured module never reports a healthy estate", () => {
  const summary = summarizeDevops({ configured: false }, { now: NOW });
  assert.equal(summary.configured, false);
  assert.equal(summary.status, "unconfigured");
  assert.equal(summary.counts.repos, 0);
  assert.deepEqual(
    summary.blockers.map((entry) => entry.code),
    ["DEVOPS_NOT_CONFIGURED"],
  );
  assert.equal(summary.blockers[0].owner, "owner");
});

test("configured with no repository is still unconfigured, not healthy", () => {
  const summary = summarizeDevops({ configured: true, repos: [] }, { now: NOW });
  assert.equal(summary.status, "unconfigured");
  assert.equal(summary.blockers[0].code, "DEVOPS_NOT_CONFIGURED");
});

test("a passing run on a fresh branch is healthy", () => {
  const summary = summarizeDevops({ configured: true, repos: [repo()] }, { now: NOW });
  assert.equal(summary.status, "healthy");
  assert.equal(summary.counts.healthy, 1);
  assert.equal(summary.repos[0].ci.code, "CI_PASSING");
  assert.deepEqual(summary.blockers, []);
});

test("a failing run makes the repository broken and names an agent owner", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({ workflowRuns: [{ id: 9, status: "completed", conclusion: "failure" }] }),
      ],
    },
    { now: NOW },
  );
  assert.equal(summary.status, "broken");
  assert.equal(summary.repos[0].ci.code, "CI_FAILING");
  assert.equal(summary.blockers[0].code, "CI_FAILING");
  assert.equal(summary.blockers[0].owner, "agent");
  assert.equal(summary.blockers[0].nextAction, "fix_failing_ci");
});

test("timed_out and startup_failure count as failures", () => {
  for (const conclusion of ["timed_out", "startup_failure", "action_required"]) {
    const summary = summarizeDevops(
      {
        configured: true,
        repos: [repo({ workflowRuns: [{ id: 9, status: "completed", conclusion }] })],
      },
      { now: NOW },
    );
    assert.equal(summary.repos[0].ci.code, "CI_FAILING", conclusion);
  }
});

test("cancelled, skipped and neutral runs prove nothing and stay unknown", () => {
  for (const conclusion of ["cancelled", "skipped", "neutral"]) {
    const summary = summarizeDevops(
      {
        configured: true,
        repos: [repo({ workflowRuns: [{ id: 9, status: "completed", conclusion }] })],
      },
      { now: NOW },
    );
    assert.equal(summary.repos[0].ci.code, "CI_UNKNOWN", conclusion);
    assert.equal(summary.repos[0].status, "unverified", conclusion);
  }
});

test("no workflow run at all is unverified rather than passing", () => {
  const summary = summarizeDevops(
    { configured: true, repos: [repo({ workflowRuns: [] })] },
    { now: NOW },
  );
  assert.equal(summary.repos[0].status, "unverified");
  assert.equal(summary.repos[0].ci.code, "CI_UNKNOWN");
  assert.equal(summary.status, "unverified");
});

test("an in-progress run is reported as running, not as a result", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({ workflowRuns: [{ id: 9, status: "in_progress", conclusion: null }] }),
      ],
    },
    { now: NOW },
  );
  assert.equal(summary.repos[0].ci.code, "CI_RUNNING");
  assert.equal(summary.blockers[0].nextAction, "wait_for_ci");
});

test("open pull requests older than the threshold are flagged stale", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({
          pullRequests: [
            {
              number: 12,
              title: "old",
              state: "open",
              draft: false,
              createdAt: daysAgo(STALE_PR_DAYS + 1),
            },
            {
              number: 13,
              title: "fresh",
              state: "open",
              draft: false,
              createdAt: daysAgo(1),
            },
            {
              number: 14,
              title: "draft",
              state: "open",
              draft: true,
              createdAt: daysAgo(30),
            },
          ],
        }),
      ],
    },
    { now: NOW },
  );
  assert.equal(summary.repos[0].openPrs, 3);
  assert.equal(summary.repos[0].stalePrs.length, 1);
  assert.equal(summary.repos[0].stalePrs[0].number, 12);
  assert.equal(summary.repos[0].status, "watch");
  assert.equal(summary.counts.stalePrs, 1);
  assert.ok(summary.blockers.some((entry) => entry.code === "PRS_STALE"));
});

test("a passing repo with no commit for the branch threshold is only watch", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({ latestCommit: { sha: "abc", committedAt: daysAgo(STALE_BRANCH_DAYS) } }),
      ],
    },
    { now: NOW },
  );
  assert.equal(summary.repos[0].status, "watch");
  assert.ok(summary.blockers.some((entry) => entry.code === "BRANCH_STALE"));
});

test("a repository that could not be read is unverified, never healthy", () => {
  const summary = summarizeDevops(
    { configured: true, repos: [{ repo: "owner/repo", error: "REPO_UNAVAILABLE" }] },
    { now: NOW },
  );
  assert.equal(summary.repos[0].status, "unverified");
  assert.equal(summary.blockers[0].owner, "owner");
});

test("the worst repository drives the overall status", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({ repo: "owner/a" }),
        repo({
          repo: "owner/b",
          workflowRuns: [{ id: 2, status: "completed", conclusion: "failure" }],
        }),
      ],
    },
    { now: NOW },
  );
  assert.equal(summary.status, "broken");
  assert.equal(summary.counts.healthy, 1);
  assert.equal(summary.counts.broken, 1);
});

test("repositories are sorted and capped so the output is deterministic", () => {
  const repos = [];
  for (let index = 0; index < 12; index += 1) {
    repos.push(repo({ repo: `owner/repo-${String(index).padStart(2, "0")}` }));
  }
  const summary = summarizeDevops({ configured: true, repos }, { now: NOW });
  assert.equal(summary.repos.length, MAX_REPOS);
  const names = summary.repos.map((entry) => entry.repo);
  assert.deepEqual(names, [...names].sort());
});

test("an invalid repository entry does not crash the engine", () => {
  const summary = summarizeDevops(
    { configured: true, repos: [null, { repo: 42 }] },
    { now: NOW },
  );
  assert.equal(summary.counts.repos, 2);
  assert.ok(summary.repos.every((entry) => entry.status === "unverified"));
});

test("no blocker ever approves a production action", () => {
  const summary = summarizeDevops(
    {
      configured: true,
      repos: [
        repo({
          workflowRuns: [{ id: 2, status: "completed", conclusion: "failure" }],
          pullRequests: [
            { number: 1, state: "open", draft: false, createdAt: daysAgo(40) },
          ],
          latestCommit: { sha: "abc", committedAt: daysAgo(90) },
        }),
      ],
    },
    { now: NOW },
  );
  for (const entry of summary.blockers) {
    assert.ok(["agent", "owner"].includes(entry.owner), entry.code);
    assert.notEqual(entry.nextAction, "deploy", entry.code);
    assert.notEqual(entry.nextAction, "merge", entry.code);
  }
});
