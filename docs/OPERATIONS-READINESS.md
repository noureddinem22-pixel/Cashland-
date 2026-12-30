# Operations readiness — what the owner must set to sell

This file is the single checklist behind `billing:preflight`. It records the
variables the code reads and what each one unlocks. No secret is stored here.

## Payment provider (choose one path)

### Path A — manual licence (no provider API)

| Variable                    | Required          | Unlocks                                |
| --------------------------- | ----------------- | -------------------------------------- |
| `MANUAL_LICENSES=true`      | yes               | offline `DAHKA2-` keys                 |
| `MANUAL_LICENSE_PUBLIC_KEY` | yes (recommended) | Ed25519 verification, no server secret |
| `BILLING_COOKIE_SECRET`     | alternative       | HMAC `DAHKA-` keys (32+ chars)         |
| `MANUAL_ORDER_URL`          | optional          | a hosted checkout page (https only)    |
| `BILLING_SALES_EMAIL`       | recommended       | `mailto:` order channel                |
| six `LEGAL_*` values        | yes before money  | legal pages + lead form                |

Private key stays offline: `npm run license:keygen` once, keep the file, and run
`npm run license:issue` per sale.

### Path B — Stripe (international cards)

| Variable                                            | Required         | Unlocks                |
| --------------------------------------------------- | ---------------- | ---------------------- |
| `BILLING_ENABLED=true`                              | yes              | checkout route         |
| `BILLING_PROVIDER=stripe`                           | yes              | Stripe dispatch        |
| `STRIPE_SECRET_KEY`                                 | yes              | provider calls         |
| `STRIPE_PRICE_PRO_MONTHLY` / `_YEARLY` (+ `_<CUR>`) | yes per currency | chargeable prices      |
| `STRIPE_WEBHOOK_SECRET`                             | yes              | signed webhooks        |
| `BILLING_SITE_URL`                                  | yes              | return URL + canonical |
| `STRIPE_AUTOMATIC_TAX=true`                         | for VAT          | tax collection         |
| `BILLING_TRIAL_DAYS`, `BILLING_GRACE_DAYS`          | optional         | trial + dunning window |

Run `npm run billing:rollout -- --provider stripe` after the token is set, then
`npm run billing:preflight -- --check-provider`.

### Path C — Polar (merchant of record)

`POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_PRODUCT_PRO_<INTERVAL>` and
`_<CUR>` variants. `npm run billing:rollout -- --provider polar` creates the
products from the price book.

## Runtime quality

| Variable                                      | Effect when missing                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| `UPSTASH_REDIS_REST_URL/TOKEN`                | Pro daily cap degrades open; webhook dedupe degrades                           |
| `EMAILS_ENABLED/EMAIL_WEBHOOK_URL/EMAIL_FROM` | no welcome, dunning or winback mail                                            |
| `LEADS_WEBHOOK_URL` + six `LEGAL_*`           | lead form falls back to `mailto:`                                              |
| `LEADS_ADMIN_TOKEN`                           | `/api/leads`, `/api/revenue/flow`, `/api/finance/summary` admin reads disabled |
| `ACCOUNTS_ENABLED=true` + `DATABASE_URL`      | no durable ledger, no finance summary                                          |
| `SITE_URL`                                    | canonical/robots/sitemap use the fallback                                      |

## Compliance gates

- **KYC / banking**: Stripe requires a supported entity country; Algeria is not
  in Stripe's list. Polar is the merchant-of-record alternative. Owner action.
- **VAT / sales tax**: `STRIPE_AUTOMATIC_TAX` is off by default; enabling it is a
  business decision, not a code default.
- **PCI DSS**: hosted Checkout only; no card data touches the app (SAQ A scope).
- **GDPR**: leads are forwarded, not stored; add a deletion runbook before
  storing customer records at scale.
- **Legal pages**: 404 and hidden from the footer until all six `LEGAL_*` values
  are set. `check:env` rejects a partial configuration.

## Verification commands

```
npm run check:env
npm run billing:preflight -- --check-provider
npm run revenue:readiness
npm run pricing:coverage -- --currencies eur,usd
npm run verify:prod -- --expect-commit <sha> --chat
```
