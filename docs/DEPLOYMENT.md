# Deployment

## Current state — verified 2026-12-19

- Production project: `dahka-chatbot-repaired`.
- Latest Vercel production deployment: `READY`, branch `main`, commit
  `477e562768b0d2d6f922af669d6f5691e7b8a9f8` (2026-12-18).
- Deployment URL:
  `https://dahka-chatbot-repaired-2o1tmj12i-noureddinem22-1414.vercel.app`.
- Stable production URL: `https://dahka-chatbot-repaired.vercel.app`.
- GitHub Actions for that commit: Chat API tests and CodeQL completed
  successfully; the production deployment is marked READY by Vercel.
- Runtime error-log query for the most recent 30 minutes returned no matching
  error/fatal entries. The Hobby retention limit prevents a 24-hour query.
- Billing is **not verified as sellable**: the inspected Production Vercel
  environment-variable names did not include Stripe/Polar credentials,
  billing webhook secrets, or the six `LEGAL_*` values required by the
  repository preflight. The manual-license public key and sales email are
  declared in `vercel.json`, but legal identity details still need to be
  supplied and validated before accepting orders.
- The API health endpoint and a complete browser checkout were not verified
  during this audit. Do not infer either from the deployment READY state.

The deployment is live at the hosting layer; this is not evidence that
subscriptions, legal compliance, or revenue collection are operational.

The application has no database, no DNS record owned by this repository, and no
migration. A rollback is a Vercel deployment promotion.

## Option A — Git integration

1. Wait for the Vercel rate limit to clear.
2. Merge the reviewed PR into `main`.
3. Vercel builds the production deployment.
4. `production-smoke.yml` runs after a successful production deployment.
5. Check `/api/health`: `status:"ok"`, `ready:true`, and the expected `commit`.

## Option B — Manual workflow (recommended when Git deployments are rate limited)

Add these repository secrets in GitHub:

| Secret | Where to find it |
| --- | --- |
| `VERCEL_TOKEN` | Vercel account settings → Tokens |
| `VERCEL_ORG_ID` | `.vercel/project.json` after `vercel link` |
| `VERCEL_PROJECT_ID` | `.vercel/project.json` after `vercel link` |

Then run **Actions → Deploy production → Run workflow** with `ref=main`.
The workflow:

1. installs from the lockfile;
2. builds Next.js;
3. refuses to run if a secret is missing;
4. deploys with `vercel deploy --prod --yes`;
5. runs `npm run smoke -- --base-url https://dahka-chatbot-repaired.vercel.app --chat`.

Never commit the token or `.vercel/`.

## Rollback

- Vercel dashboard → Deployments → previous production deployment → **Promote**.
- Or `npx vercel rollback` with an authenticated CLI.
- No database, DNS, or migration rollback is needed.

## Vercel rate limit

The repository no longer pushes empty commits to retry deployments. The hourly
retry loop was removed because it consumed deployment quota and polluted `main`.

The durable fix is to disconnect the unused `dahka-commerce-guardian-pilot`
project from this repository so one push does not create two deployments. That
requires Vercel account access.

## Verification after deployment

```bash
curl --fail https://dahka-chatbot-repaired.vercel.app/api/health
npm run smoke -- --base-url https://dahka-chatbot-repaired.vercel.app --chat
```

Expected: HTTP 200, `status:"ok"`, `ready:true`, non-empty chat reply, and
`/api/billing/status` returns a valid plan.

## Current release state (2026-12-14)

- `main`: `df2dc33` (docs-only commit on top of `8fe5a20`).
- Application code on `main`: Next.js `16.5.1`, merge `674d9a2`.
- Production: `8fe5a20` (Next.js `16.5.1`), confirmed by `/api/health` `commit`
  on 2026-12-14. Next 16 is therefore live in production.
- The Vercel commit status on `df2dc33` is `failure` with
  `Deployment rate limited — retry in 24 hours`; only the docs commit is pending,
  the code is already deployed.
- Rollback target: re-promote the last known-good production deployment
  (`8fe5a20`) from the Vercel dashboard, or `git revert` the offending commit on
  `main` and let Vercel rebuild.

## Disconnect the unused Vercel project

One push currently creates two deployments because `dahka-commerce-guardian-pilot`
is still connected. To fix the rate-limit root cause:

1. Open the Vercel dashboard for the team that owns `dahka-chatbot-repaired`.
2. Select `dahka-commerce-guardian-pilot`.
3. Settings → Git → disconnect the GitHub repository.
4. Confirm that only `dahka-chatbot-repaired` remains connected to
   `noureddinem22-pixel/Cashland-`.
5. Push a documentation-only commit and verify that exactly one deployment is
   created for that commit.
6. Keep `vercel-deploy.yml` as the manual fallback.

Do not delete the project or its deployments without explicit authorization.
