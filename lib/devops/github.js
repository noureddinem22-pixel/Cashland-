// Read-only GitHub collector for the DEVOPS CENTER. Only GET requests to a
// small allowlist of endpoints; the token is read from the server environment
// and never placed in a response, an error message or a page.
import { MAX_REPOS } from "./engine.js";

export const GITHUB_TIMEOUT_MS = 8000;
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export class DevopsConfigError extends Error {}

export function readDevopsConfig(env = process.env) {
  const raw = typeof env.DEVOPS_REPOS === "string" ? env.DEVOPS_REPOS : "";
  const repos = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const invalid = repos.filter((repo) => !REPO_PATTERN.test(repo));
  if (invalid.length > 0) {
    throw new DevopsConfigError(`invalid DEVOPS_REPOS entry: ${invalid.join(", ")}`);
  }

  const token =
    (typeof env.DEVOPS_GITHUB_TOKEN === "string" && env.DEVOPS_GITHUB_TOKEN.trim()) ||
    (typeof env.GITHUB_TOKEN === "string" && env.GITHUB_TOKEN.trim()) ||
    "";

  const baseUrl =
    (typeof env.GITHUB_API_BASE_URL === "string" && env.GITHUB_API_BASE_URL.trim()) ||
    "https://api.github.com";

  return {
    configured: repos.length > 0,
    repos: repos.slice(0, MAX_REPOS),
    token,
    baseUrl: baseUrl.replace(/\/+$/, ""),
  };
}

function githubHeaders(token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "dahka-devops-center",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function getJson(url, { token, fetchImpl, signal }) {
  const response = await fetchImpl(url, { headers: githubHeaders(token), signal });
  if (!response.ok) {
    return { ok: false, status: response.status };
  }
  try {
    return { ok: true, body: await response.json() };
  } catch {
    return { ok: false, status: response.status, invalidJson: true };
  }
}

function mapRun(run) {
  return {
    id: run?.id ?? null,
    name: run?.name ?? run?.workflow_name ?? null,
    status: run?.status ?? null,
    conclusion: run?.conclusion ?? null,
    branch: run?.head_branch ?? null,
    createdAt: run?.created_at ?? null,
    htmlUrl: run?.html_url ?? null,
  };
}

function mapPullRequest(pr) {
  return {
    number: pr?.number ?? null,
    title: pr?.title ?? null,
    state: pr?.state ?? null,
    draft: pr?.draft === true,
    createdAt: pr?.created_at ?? null,
    htmlUrl: pr?.html_url ?? null,
  };
}

async function fetchRepo(repo, { token, baseUrl, fetchImpl, signal }) {
  const repoResult = await getJson(`${baseUrl}/repos/${repo}`, {
    token,
    fetchImpl,
    signal,
  });
  if (!repoResult.ok) {
    return { repo, error: "REPO_UNAVAILABLE" };
  }

  const defaultBranch =
    typeof repoResult.body?.default_branch === "string"
      ? repoResult.body.default_branch
      : null;

  const runsUrl = defaultBranch
    ? `${baseUrl}/repos/${repo}/actions/runs?branch=${encodeURIComponent(defaultBranch)}&per_page=1`
    : `${baseUrl}/repos/${repo}/actions/runs?per_page=1`;
  const commitsUrl = defaultBranch
    ? `${baseUrl}/repos/${repo}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`
    : `${baseUrl}/repos/${repo}/commits?per_page=1`;
  const pullsUrl = `${baseUrl}/repos/${repo}/pulls?state=open&per_page=20`;

  const [runsResult, commitsResult, pullsResult] = await Promise.all([
    getJson(runsUrl, { token, fetchImpl, signal }),
    getJson(commitsUrl, { token, fetchImpl, signal }),
    getJson(pullsUrl, { token, fetchImpl, signal }),
  ]);

  const runs =
    runsResult.ok && Array.isArray(runsResult.body?.workflow_runs)
      ? runsResult.body.workflow_runs.map(mapRun)
      : [];

  const commit =
    commitsResult.ok && Array.isArray(commitsResult.body) && commitsResult.body[0]
      ? {
          sha: commitsResult.body[0]?.sha ?? null,
          message: commitsResult.body[0]?.commit?.message ?? null,
          committedAt: commitsResult.body[0]?.commit?.committer?.date ?? null,
        }
      : null;

  const pullRequests =
    pullsResult.ok && Array.isArray(pullsResult.body)
      ? pullsResult.body.map(mapPullRequest)
      : [];

  return { repo, defaultBranch, workflowRuns: runs, latestCommit: commit, pullRequests };
}

export async function collectDevopsObservations({
  config,
  fetchImpl = globalThis.fetch,
  now = Date.now(),
  timeoutMs = GITHUB_TIMEOUT_MS,
} = {}) {
  const fetchedAt = new Date(now).toISOString();
  if (!config?.configured) {
    return { configured: false, fetchedAt, repos: [] };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const repos = await Promise.all(
      config.repos.map((repo) =>
        fetchRepo(repo, {
          token: config.token,
          baseUrl: config.baseUrl,
          fetchImpl,
          signal: controller.signal,
        }).catch(() => ({ repo, error: "REPO_UNAVAILABLE" })),
      ),
    );
    return { configured: true, fetchedAt, repos };
  } finally {
    clearTimeout(timer);
  }
}
