# Deployment

## Current state — verified 2026-12-19

- Production: `https://dahka-chatbot-repaired.vercel.app`
- Production commit: read `commit` from `/api/health` and compare it with
  `git rev-parse origin/main`; the two must match. Last verified on 2026-12-19
  with an 18/18 `verify:prod` run and a real chat round-trip.
- `/api/health`: `status:"ok"`, `ready:true`, `engine:"cloudflare-workers-ai"`,
  `rateLimiterConfigured:true`, `billing.manualLicenses:true`,
  `billing.enforcement:true`
- `npm run verify:prod -- --expect-commit "$(git rev-parse origin/main)" --chat`:
  **18/18 PASS** with a real chat round-trip (`SMOKE_OK`)

A hosting deployment marked READY is not proof that the product can take money. On this
commit `billing:preflight` is still **BLOCKED** on `LEGAL_NOT_CONFIGURED` (the six
`LEGAL_*` values), which only the owner can supply. No revenue is claimed.

The application has no database, no DNS record owned by this repository, and no
migration. A rollback is a Vercel deployment promotion.

## Release gates before accepting orders

1. Set the six `LEGAL_*` values together; `npm run check:env` rejects a partial set.
2. Keep the Ed25519 private key offline and prove it matches the deployed public key:
   `npm run license:doctor -- --private-key .secrets/manual-license-private.key`.
3. Configure an order channel: `MANUAL_ORDER_URL` (https), `BILLING_SALES_EMAIL`, or
   `LEADS_WEBHOOK_URL` with the six `LEGAL_*` values.
4. Configure one payment provider if online checkout is wanted (Polar for an Algerian
   entity); Stripe Payments cannot onboard Algeria.
5. Run `npm run billing:preflight -- --check-provider` until it passes.
6. Run `npm run verify:prod -- --expect-commit <sha> --chat` after the deployment.

The ordered runbook is `docs/REVENUE-FIRST-EURO-48H.md`; the owner actions behind each
blocker are in `docs/BILLING-LAUNCH-CHECKLIST.md`.

## Option A — Git integration

1. Wait for any Vercel rate-limit window to clear.
2. Merge the reviewed PR into `main`.
3. Vercel builds the production deployment.
4. `production-smoke.yml` runs after a successful production deployment.
5. Check `/api/health`: `status:"ok"`, `ready:true`, and the expected `commit`.

## Option B — Manual workflow (when Git deployments are rate limited)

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

The repository does not push empty commits to retry deployments. `deploy-retry.yml` is
manual/`repository_dispatch` only and calls `VERCEL_DEPLOY_HOOK_URL` when configured.
`vercel-deploy.yml` is the manual production fallback.

The durable fix is to keep only `dahka-chatbot-repaired` connected to
`noureddinem22-pixel/Cashland-`, so one push does not create two deployments. That
requires Vercel account access. Do not delete a project or its deployments without
explicit authorization.

## Verification after deployment

```bash
curl --fail https://dahka-chatbot-repaired.vercel.app/api/health
npm run smoke -- --base-url https://dahka-chatbot-repaired.vercel.app --chat
npm run verify:prod -- --expect-commit <sha> --chat
```

Expected: HTTP 200, `status:"ok"`, `ready:true`, a non-empty chat reply,
`/api/billing/status` returns a valid plan, and the deployed `commit` equals the
reviewed `main`.
