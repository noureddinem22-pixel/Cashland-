// Pure, deterministic evaluation of DevOps signals. No network call, no storage.
// A status is only "healthy" when a fresh observation proves it; anything
// missing, failed or stale is reported as such instead of assumed.

export const CI_FAILING_CONCLUSIONS = Object.freeze([
  "failure",
  "timed_out",
  "startup_failure",
  "action_required",
]);

export const CI_RUNNING_STATUSES = Object.freeze([
  "queued",
  "in_progress",
  "waiting",
  "requested",
  "pending",
]);

export const STALE_PR_DAYS = 7;
export const STALE_BRANCH_DAYS = 30;
export const MAX_REPOS = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export const DEVOPS_STATUSES = Object.freeze([
  "healthy",
  "watch",
  "broken",
  "unverified",
  "unconfigured",
]);

// Severity used to aggregate the worst repo status into the overall one.
const STATUS_RANK = Object.freeze({
  healthy: 0,
  watch: 1,
  unverified: 2,
  broken: 3,
  unconfigured: 4,
});

// Every blocker names who can clear it: an agent acts read-only, so anything
// touching production access stays with the owner.
const BLOCKER_OWNERS = Object.freeze({
  CI_FAILING: "agent",
  CI_RUNNING: "agent",
  CI_UNKNOWN: "owner",
  PRS_STALE: "agent",
  BRANCH_STALE: "agent",
  REPO_UNAVAILABLE: "owner",
  DEVOPS_NOT_CONFIGURED: "owner",
});

const NEXT_ACTIONS = Object.freeze({
  CI_FAILING: "fix_failing_ci",
  CI_RUNNING: "wait_for_ci",
  CI_UNKNOWN: "verify_workflow_coverage",
  PRS_STALE: "review_stale_pr",
  BRANCH_STALE: "confirm_branch_activity",
  REPO_UNAVAILABLE: "restore_repo_access",
  DEVOPS_NOT_CONFIGURED: "set_devops_repos",
});

// A passing run is a fact, not a blocker; only these codes raise one.
const BLOCKER_CODES = new Set([
  "CI_FAILING",
  "CI_RUNNING",
  "CI_UNKNOWN",
  "PRS_STALE",
  "BRANCH_STALE",
  "REPO_UNAVAILABLE",
]);

function worst(statuses) {
  let result = "healthy";
  for (const status of statuses) {
    if (STATUS_RANK[status] > STATUS_RANK[result]) result = status;
  }
  return result;
}

function ageInDays(iso, now) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  const days = Math.floor((now - time) / DAY_MS);
  return days < 0 ? 0 : days;
}

function classifyRun(run) {
  if (!run || typeof run !== "object") return { code: "CI_UNKNOWN", run: null };
  const status = typeof run.status === "string" ? run.status : "";
  const conclusion = typeof run.conclusion === "string" ? run.conclusion : null;
  const summary = {
    id: run.id ?? null,
    name: typeof run.name === "string" ? run.name : null,
    status: status || null,
    conclusion,
    branch: typeof run.branch === "string" ? run.branch : null,
    createdAt: typeof run.createdAt === "string" ? run.createdAt : null,
    htmlUrl: typeof run.htmlUrl === "string" ? run.htmlUrl : null,
  };
  if (CI_FAILING_CONCLUSIONS.includes(conclusion)) {
    return { code: "CI_FAILING", run: summary };
  }
  if (CI_RUNNING_STATUSES.includes(status)) return { code: "CI_RUNNING", run: summary };
  if (conclusion === "success") return { code: "CI_PASSING", run: summary };
  // skipped / neutral / cancelled runs prove nothing about the build.
  return { code: "CI_UNKNOWN", run: summary };
}

function unavailable(repoName, code) {
  return {
    repo: repoName,
    defaultBranch: null,
    status: "unverified",
    codes: [code],
    ci: { code: "CI_UNKNOWN", run: null },
    latestCommit: null,
    openPrs: 0,
    stalePrs: [],
    reasons: [code],
  };
}

function evaluateRepo(repo, now) {
  if (!repo || typeof repo !== "object" || typeof repo.repo !== "string") {
    return unavailable(
      typeof repo?.repo === "string" ? repo.repo : "unknown",
      "REPO_UNAVAILABLE",
    );
  }
  if (repo.error) {
    return unavailable(
      repo.repo,
      typeof repo.error === "string" ? repo.error : "REPO_UNAVAILABLE",
    );
  }

  const runs = Array.isArray(repo.workflowRuns) ? repo.workflowRuns : [];
  // Only the most recent run on the default branch can speak for the deployed
  // code; older runs are ignored rather than averaged into a score.
  const latestRun = runs[0] ? classifyRun(runs[0]) : { code: "CI_UNKNOWN", run: null };

  const pullRequests = Array.isArray(repo.pullRequests) ? repo.pullRequests : [];
  const openPrs = pullRequests.filter((pr) => pr && pr.state !== "closed").length;
  const stalePrs = pullRequests
    .filter((pr) => pr && !pr.draft && pr.state !== "closed")
    .map((pr) => ({
      number: pr.number ?? null,
      title: typeof pr.title === "string" ? pr.title : null,
      ageDays: ageInDays(pr.createdAt, now),
      htmlUrl: typeof pr.htmlUrl === "string" ? pr.htmlUrl : null,
    }))
    .filter((pr) => pr.ageDays !== null && pr.ageDays >= STALE_PR_DAYS);

  const latestCommit =
    repo.latestCommit && typeof repo.latestCommit === "object"
      ? {
          sha: typeof repo.latestCommit.sha === "string" ? repo.latestCommit.sha : null,
          message:
            typeof repo.latestCommit.message === "string"
              ? repo.latestCommit.message
              : null,
          committedAt:
            typeof repo.latestCommit.committedAt === "string"
              ? repo.latestCommit.committedAt
              : null,
          ageDays: ageInDays(repo.latestCommit.committedAt, now),
        }
      : null;

  const codes = [latestRun.code];
  const reasons = codes.filter((code) => BLOCKER_CODES.has(code));
  if (stalePrs.length > 0) {
    codes.push("PRS_STALE");
    reasons.push("PRS_STALE");
  }
  const branchStale =
    latestCommit?.ageDays !== null && latestCommit?.ageDays >= STALE_BRANCH_DAYS;
  if (branchStale) {
    codes.push("BRANCH_STALE");
    reasons.push("BRANCH_STALE");
  }

  let status;
  if (latestRun.code === "CI_FAILING") status = "broken";
  else if (latestRun.code === "CI_PASSING") {
    status = stalePrs.length > 0 || branchStale ? "watch" : "healthy";
  } else status = "unverified";

  return {
    repo: repo.repo,
    defaultBranch: typeof repo.defaultBranch === "string" ? repo.defaultBranch : null,
    status,
    codes: reasons,
    ci: latestRun,
    latestCommit,
    openPrs,
    stalePrs,
    reasons,
  };
}

function blocker(code, repo) {
  return {
    code,
    repo,
    owner: BLOCKER_OWNERS[code] || "owner",
    nextAction: NEXT_ACTIONS[code] || "verify_manually",
  };
}

export function summarizeDevops(input = {}, { now = Date.now() } = {}) {
  const configured = input?.configured === true;
  const fetchedAt = typeof input?.fetchedAt === "string" ? input.fetchedAt : null;

  if (!configured) {
    return {
      configured: false,
      fetchedAt,
      status: "unconfigured",
      counts: {
        repos: 0,
        healthy: 0,
        watch: 0,
        broken: 0,
        unverified: 0,
        openPrs: 0,
        stalePrs: 0,
      },
      repos: [],
      blockers: [blocker("DEVOPS_NOT_CONFIGURED", null)],
    };
  }

  const rawRepos = Array.isArray(input?.repos) ? input.repos : [];
  const repos = rawRepos
    .map((repo) => evaluateRepo(repo, now))
    .sort((a, b) => (a.repo < b.repo ? -1 : a.repo > b.repo ? 1 : 0))
    .slice(0, MAX_REPOS);

  const blockers = [];
  for (const repo of repos) {
    for (const code of new Set(repo.reasons)) {
      blockers.push(blocker(code, repo.repo));
    }
  }
  if (repos.length === 0) {
    blockers.push(blocker("DEVOPS_NOT_CONFIGURED", null));
  }

  const counts = {
    repos: repos.length,
    healthy: repos.filter((r) => r.status === "healthy").length,
    watch: repos.filter((r) => r.status === "watch").length,
    broken: repos.filter((r) => r.status === "broken").length,
    unverified: repos.filter((r) => r.status === "unverified").length,
    openPrs: repos.reduce((sum, r) => sum + r.openPrs, 0),
    stalePrs: repos.reduce((sum, r) => sum + r.stalePrs.length, 0),
  };

  return {
    configured: true,
    fetchedAt,
    status: repos.length === 0 ? "unconfigured" : worst(repos.map((r) => r.status)),
    counts,
    repos,
    blockers,
  };
}
