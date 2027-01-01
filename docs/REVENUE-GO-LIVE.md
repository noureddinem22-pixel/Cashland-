# Revenue go-live runbook

One ordered sequence from code to first revenue. Every step is real; blocked steps are
marked **BLOCKED** with the exact missing input. Start with the readiness report:

```bash
npm run revenue:readiness
```

## Step 1 — Pick the payment path

- **Manual license (fastest, no provider).** Works today once three variables are set.
- **Polar (merchant of record).** Recommended for an Algerian entity; handles VAT.
- **Stripe.** Requires a merchant entity in a supported country (Algeria is not).

## Step 2 — Create provider prices

Stripe, one command for every market in the price book:

```bash
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --all --apply
# or a subset:
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --currencies=eur,usd,gbp,aed --apply
```

Polar: create one product per currency/interval in the Polar dashboard and note the IDs.

## Step 3 — Configure the environment

```bash
# payment
BILLING_ENABLED=true
BILLING_PROVIDER=polar            # or stripe
BILLING_COOKIE_SECRET=<32+ chars>
SITE_URL=https://<https-domain>
# manual path (no provider needed)
MANUAL_LICENSES=true
BILLING_SALES_EMAIL=sales@<domain>
# legal (opens legal pages and the B2B lead form)
LEGAL_ENTITY_NAME=...
LEGAL_ENTITY_ADDRESS=...
LEGAL_CONTACT_EMAIL=...
LEGAL_PUBLICATION_DIRECTOR=...
LEGAL_HOST_NAME=...
LEGAL_HOST_ADDRESS=...
# Required for French B2C sales: actual designated consumer mediator
LEGAL_MEDIATOR_NAME=...
LEGAL_MEDIATOR_ADDRESS=...
LEGAL_MEDIATOR_URL=https://...
```

## Step 4 — Prove coverage and readiness

```bash
npm run pricing:coverage -- --currencies eur,usd,gbp,aed,dzd   # must show YES per market
npm run billing:preflight -- --check-provider                 # provider IDs verified live
npm run revenue:readiness                                     # fastest path should be green
```

## Step 5 — Deploy

Production deploys from `main` on Vercel. Two supported paths:

- **Merge the reviewed PR** into `main` → Vercel builds production automatically.
- **Manual workflow** `vercel-deploy.yml` with `VERCEL_TOKEN`, `VERCEL_ORG_ID`,
  `VERCEL_PROJECT_ID` (see `docs/DEPLOYMENT.md`).

Neither runs from this workspace: no Vercel credentials are configured here, and merging
is an owner decision. Status: **BLOCKED (owner + credentials)**.

## Step 6 — Verify production

```bash
npm run verify:prod -- --expect-commit <sha> --chat
```

Expect health, deployed commit, security headers, robots, pricing, billing status and a
real chat round-trip.

## Step 7 — Take the first payment

- Manual: `npm run license:issue -- --private-key .secrets/manual-license-private.key --plan pro --days 365`, send the key.
- Online: open `/pricing`, complete Checkout in the provider dashboard (sandbox first).

## Current blockers

| Blocker                 | Needed from owner                        |
| ----------------------- | ---------------------------------------- |
| Production deploy       | Merge approval and/or Vercel credentials |
| Online checkout         | Polar (or Stripe) account + product IDs  |
| Legal pages / B2B leads | Six `LEGAL_*` values                     |
| Affiliate catalogue     | Clic Dino feed + affiliate programme     |

## Guardrails

- Sandbox only until the legal identity and tax review are done.
- Never charge a local amount without a matching provider price.
- Never advertise unlimited, API, SSO or team seats before they exist.
