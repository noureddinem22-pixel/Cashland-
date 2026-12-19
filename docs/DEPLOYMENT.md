# Deployment

## Current state — verified 2026-12-19

- Production project: `dahka-chatbot-repaired`.
- Latest Vercel production deployment inspected: `READY`, branch `main`,
  commit `477e562768b0d2d6f922af669d6f5691e7b8a9f8` (2026-12-18).
- Deployment URL:
  `https://dahka-chatbot-repaired-2o1tmj12i-noureddinem22-1414.vercel.app`.
- Stable production URL: `https://dahka-chatbot-repaired.vercel.app`.
- GitHub Actions for that commit: Chat API tests and CodeQL completed
  successfully.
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

A hosting deployment marked READY is not proof that subscriptions, legal
compliance, payment collection, or revenue generation are operational.

## Release gates before accepting real orders

1. Confirm the legal entity against its current RNE registration record.
2. Enter the exact legal name, legal form, registered address, registration
   identifiers, and contact details in the repository's required legal
   configuration. Never use placeholders or inferred personal details.
3. Publish and review the legal notice, terms of service, privacy notice,
   refund/cancellation terms, and any applicable consumer information.
4. Configure one payment provider using its dashboard. Keep credentials in
   Vercel/GitHub secret storage; never commit them or print secret values.
5. Configure and verify webhook signing, event idempotency, subscription
   entitlements, failed-payment handling, cancellation, and refunds.
6. Run the repository billing preflight and sandbox checkout tests. Confirm
   the order, webhook, entitlement, invoice/receipt, and cancellation flows.
7. Only after all gates pass, review the release diff and request explicit
   approval before merging or deploying production.

## Vercel deployment

### Git integration

After a reviewed change is merged, Vercel may build from the connected Git
repository. Verify the deployment's commit SHA and run the health and smoke
checks; do not infer success solely from a green deployment badge.

### Manual workflow

The repository's manual workflow requires these GitHub Actions secrets:

| Secret | Where to find it |
| --- | --- |
| `VERCEL_TOKEN` | Vercel account settings → Tokens |
| `VERCEL_ORG_ID` | `.vercel/project.json` after `vercel link` |
| `VERCEL_PROJECT_ID` | `.vercel/project.json` after `vercel link` |

Then **Actions → Deploy production → Run workflow** with the intended ref.
The workflow is documented to build Next.js, require the secrets, deploy, and
run:

```bash
npm run smoke -- --base-url https://dahka-chatbot-repaired.vercel.app --chat
```

Never commit a Vercel token or the `.vercel/` directory.

## Runtime verification

Run:

```bash
curl --fail https://dahka-chatbot-repaired.vercel.app/api/health
npm run smoke -- --base-url https://dahka-chatbot-repaired.vercel.app --chat
```

Expected results must be checked against the current application contract:
HTTP 200, healthy/readiness status, expected commit, and a non-empty chat
reply. Verify `/api/billing/status` separately. These checks were not completed
as part of the 2026-12-19 read-only audit.

## Vercel rate-limit investigation

A second Vercel project, `dahka-commerce-guardian-pilot`, was previously
reported as connected to this repository and may create duplicate deployments.
This connection has **not** been changed in this audit. Inspect the Vercel Git
integration and deployment history before changing it. Do not disconnect,
delete, or alter a project without explicit approval.

## Rollback

Use the Vercel dashboard to promote a previously verified production
deployment. Confirm the target deployment and smoke-test it after promotion.
No database, DNS, or migration rollback is asserted by this document.

## Evidence boundary

This document records only the checks listed above. It does not claim that a
complete checkout, legal review, payment-provider activation, or commercial
launch has passed. Update this section only with dated evidence and commit/run
identifiers.
