import test from "node:test";
import assert from "node:assert/strict";
import { createDevopsHandler } from "../lib/devops/handler.js";
import { DevopsConfigError, readDevopsConfig } from "../lib/devops/github.js";

const NOW = Date.parse("2027-01-01T12:00:00.000Z");

function request({ origin } = {}) {
  const headers = new Headers({ host: "dahka.test" });
  if (origin) headers.set("origin", origin);
  return new Request("https://dahka.test/api/devops", { headers });
}

// Minimal fake GitHub: answers the four read endpoints per repository.
function fakeGithub({ conclusion = "success", repoStatus = 200 } = {}) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    const parsed = new URL(url);
    if (parsed.pathname.match(/^\/repos\/[^/]+\/[^/]+$/)) {
      if (repoStatus !== 200) return new Response("nope", { status: repoStatus });
      return Response.json({ default_branch: "main" });
    }
    if (parsed.pathname.endsWith("/actions/runs")) {
      return Response.json({
        workflow_runs: [
          {
            id: 4242,
            name: "ci",
            status: "completed",
            conclusion,
            head_branch: "main",
            created_at: "2026-12-31T10:00:00Z",
            html_url: "https://github.com/owner/repo/actions/runs/4242",
          },
        ],
      });
    }
    if (parsed.pathname.endsWith("/commits")) {
      return Response.json([
        {
          sha: "abcdef1234567890",
          commit: { message: "feat: x", committer: { date: "2026-12-30T10:00:00Z" } },
        },
      ]);
    }
    if (parsed.pathname.endsWith("/pulls")) return Response.json([]);
    return new Response("not found", { status: 404 });
  };
  return { fetchImpl, calls };
}

test("reads the environment and exposes only allowlisted repositories", () => {
  const config = readDevopsConfig({
    DEVOPS_REPOS: "owner/a, owner/b ",
    GITHUB_TOKEN: "tok",
  });
  assert.equal(config.configured, true);
  assert.deepEqual(config.repos, ["owner/a", "owner/b"]);
  assert.equal(config.token, "tok");
});

test("an invalid repository entry is refused instead of interpolated into a URL", () => {
  for (const value of [
    "owner/repo/../etc",
    "no-slash",
    "owner/re po",
    "owner/repo?x=1",
  ]) {
    assert.throws(
      () => readDevopsConfig({ DEVOPS_REPOS: value }),
      DevopsConfigError,
      value,
    );
  }
});

test("unconfigured module answers 200 with an honest unconfigured summary", async () => {
  const handler = createDevopsHandler({
    env: {},
    fetchImpl: async () => {
      throw new Error("must not be called");
    },
    now: () => NOW,
  });
  const response = await handler(request());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.summary.configured, false);
  assert.equal(body.summary.status, "unconfigured");
  assert.equal(body.summary.blockers[0].code, "DEVOPS_NOT_CONFIGURED");
});

test("a configured module returns the real CI conclusion from GitHub", async () => {
  const { fetchImpl } = fakeGithub({ conclusion: "failure" });
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo", GITHUB_TOKEN: "tok" },
    fetchImpl,
    now: () => NOW,
  });
  const response = await handler(request());
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.summary.status, "broken");
  assert.equal(body.summary.repos[0].ci.code, "CI_FAILING");
  assert.equal(body.summary.repos[0].ci.run.id, 4242);
});

test("only read endpoints are called, never a mutating one", async () => {
  const { fetchImpl, calls } = fakeGithub();
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo", GITHUB_TOKEN: "tok" },
    fetchImpl,
    now: () => NOW,
  });
  await handler(request());
  assert.ok(calls.length > 0);
  for (const url of calls) {
    assert.match(url, /^https:\/\/api\.github\.com\/repos\/owner\/repo/);
    assert.doesNotMatch(url, /\/(merge|dispatches|deployments)$/);
  }
});

test("the token never appears in the response body", async () => {
  const { fetchImpl } = fakeGithub();
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo", GITHUB_TOKEN: "super-secret-token" },
    fetchImpl,
    now: () => NOW,
  });
  const text = await (await handler(request())).text();
  assert.ok(!text.includes("super-secret-token"));
});

test("a total GitHub outage is a 502, never a green estate", async () => {
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo", GITHUB_TOKEN: "tok" },
    fetchImpl: async () => new Response("unauthorized", { status: 401 }),
    now: () => NOW,
  });
  const response = await handler(request());
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.equal(body.code, "GITHUB_UPSTREAM_ERROR");
});

test("cross-origin reads are refused", async () => {
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo" },
    now: () => NOW,
  });
  const response = await handler(request({ origin: "https://evil.example" }));
  assert.equal(response.status, 403);
  const body = await response.json();
  assert.equal(body.code, "CROSS_ORIGIN_FORBIDDEN");
});

test("an invalid DEVOPS_REPOS value fails closed with a stable code", async () => {
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "bad entry" },
    now: () => NOW,
  });
  const response = await handler(request());
  assert.equal(response.status, 500);
  assert.equal((await response.json()).code, "DEVOPS_REPOS_INVALID");
});

test("a thrown network error becomes an unverified repo, not a crash", async () => {
  const handler = createDevopsHandler({
    env: { DEVOPS_REPOS: "owner/repo" },
    fetchImpl: async () => {
      throw new Error("ECONNRESET");
    },
    now: () => NOW,
  });
  const response = await handler(request());
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.equal(body.summary.repos[0].status, "unverified");
});
