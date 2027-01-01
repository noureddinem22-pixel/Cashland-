# DEVOPS CENTER

Module 7 of DAHKA ONE UNIVERSE. Read-only view of the delivery chain: CI state per
repository, open pull requests, latest commit and the blockers that stand between
the code and a deployment.

Proven in this environment (commands at the bottom): the module reads the real
GitHub API, refuses an unconfigured or unreadable estate, and never approves a
production action.

## What it is

| Piece            | File                      | Nature                                     |
| ---------------- | ------------------------- | ------------------------------------------ |
| Pure evaluation  | `lib/devops/engine.js`    | deterministic, no network, no storage      |
| GitHub collector | `lib/devops/github.js`    | read-only GET, server-side token           |
| HTTP handler     | `lib/devops/handler.js`   | same-origin, `no-store`, stable codes      |
| Route            | `app/api/devops/route.js` | one-line wrapper                           |
| Dashboard        | `app/devops-center/`      | private page, sidebar navigation, FR/EN/AR |
| Copy             | `lib/devops/copy.js`      | `fr`, `en`, `ar`; `dz` reuses Arabic       |

## Configuration

| Variable              | Required | Effect                                              |
| --------------------- | -------- | --------------------------------------------------- |
| `DEVOPS_REPOS`        | yes      | comma-separated `owner/name` allowlist, capped at 5 |
| `DEVOPS_GITHUB_TOKEN` | no       | dedicated token; falls back to `GITHUB_TOKEN`       |
| `GITHUB_API_BASE_URL` | no       | GitHub Enterprise or a test double                  |

Without `DEVOPS_REPOS` the module is **not configured**: it makes no network call
and says so. It never guesses a repository.

A token is optional for public repositories and required for private ones. A
missing or refused token is reported as `REPO_UNAVAILABLE` per repository, and as
`GITHUB_UPSTREAM_ERROR` when no repository could be read.

## The evaluation rules

Only the **most recent workflow run on the default branch** speaks for the
delivered code. Older runs are ignored rather than averaged into a score.

| Observation                                                  | Code               | Repository status                          |
| ------------------------------------------------------------ | ------------------ | ------------------------------------------ |
| conclusion `success`                                         | `CI_PASSING`       | `healthy`, or `watch` if a signal is stale |
| `failure`, `timed_out`, `startup_failure`, `action_required` | `CI_FAILING`       | `broken`                                   |
| status `queued`, `in_progress`, `waiting`, …                 | `CI_RUNNING`       | `unverified`                               |
| `cancelled`, `skipped`, `neutral`, no run at all             | `CI_UNKNOWN`       | `unverified`                               |
| open non-draft PR older than 7 days                          | `PRS_STALE`        | `watch`                                    |
| no commit on the default branch for 30 days                  | `BRANCH_STALE`     | `watch`                                    |
| repository unreadable                                        | `REPO_UNAVAILABLE` | `unverified`                               |

A cancelled, skipped or neutral run proves nothing about the build, so it stays
`unknown` instead of being read as a pass. The overall status is the worst
repository status, never an average.

Every blocker carries an `owner`: `agent` for something an agent can investigate,
`owner` for anything that needs account access or a human decision. No blocker
ever proposes a merge, a deployment or a DNS change.

## HTTP contract

`GET /api/devops`

| Case                     | Status | Body                                                               |
| ------------------------ | ------ | ------------------------------------------------------------------ |
| normal                   | 200    | `{ status: "ok", summary }`                                        |
| not configured           | 200    | `{ status: "ok", summary }` with `summary.status = "unconfigured"` |
| no repository readable   | 502    | `{ status: "error", code: "GITHUB_UPSTREAM_ERROR", summary }`      |
| cross-origin `Origin`    | 403    | `{ status: "error", code: "CROSS_ORIGIN_FORBIDDEN" }`              |
| malformed `DEVOPS_REPOS` | 500    | `{ status: "error", code: "DEVOPS_REPOS_INVALID" }`                |

`DEVOPS_REPOS` entries are matched against `/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/`
before being placed in a URL, so a value cannot add a path segment or a query
string. Responses are `Cache-Control: no-store` and never contain the token.

## What this module deliberately does not do

- **No writes.** No merge, no deployment, no branch change, no workflow dispatch.
- **No Vercel API.** Without `VERCEL_TOKEN` in the deployment, deployment state is
  not shown. The page states this instead of implying a live deployment feed.
- **No stored history.** Reads happen on demand; there is no database table, so
  there is no trend, no incident timeline and no uptime percentage here.
- **No invented status.** A repository with no fresh observation is `unverified`.

The persisted operations ledger (incidents, alerts, journal, agent task history)
is a separate, still-missing piece. It needs `DATABASE_URL`, which this
environment does not have; see the blockers in the build report.

## Tests

`tests/devops-engine.test.js` (15) — status rules, stale thresholds, determinism,
no approval of production actions.

`tests/devops-handler.test.js` (10) — allowlist validation, real conclusions
through a fake fetch, read-only endpoint usage, token absence, total-outage 502,
cross-origin refusal, fail-closed configuration.

`tests/devops-page.test.js` (8) — FR/EN/AR key parity, coverage of every status and
error code, `dz` fallback, privacy of the page, thin route, absence from sitemap.

`tests/e2e/a11y.spec.js` — `/devops-center` runs through axe-core on desktop and
mobile; it caught a real `scrollable-region-focusable` violation on the repository
table, fixed by making the scroll container focusable with a visible focus ring.

## Verification

```
npm test                                  # 1616 tests, 0 fail
npx playwright test tests/e2e/a11y.spec.js # 18 passed (desktop + mobile)
npm run build                             # /api/devops and /devops-center ship
```

Live proof, with `DEVOPS_REPOS=noureddinem22-pixel/Cashland-`:

```
GET /api/devops -> configured true, status "watch"
  repo  noureddinem22-pixel/Cashland-
  ci    CI_PASSING  run 53132527442 "Production smoke" success
  open PRs 2, stale PRs 1 (#111, 12 days)
  blocker PRS_STALE (owner: agent)
```

Cross-origin request returned 403, the response contained no token, and
`/devops-center` returned 200 with `noindex`, four navigation sections and
`dir="rtl"` under `dahka_locale=ar`.
