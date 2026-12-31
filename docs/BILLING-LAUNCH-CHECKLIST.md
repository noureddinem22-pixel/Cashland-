# Billing launch checklist

This checklist turns the current `billing:preflight` blockers into an ordered set of owner
actions. It reflects the code on 2026-12-16; re-run the commands after each change.

Current state (captured 2026-12-16, manual launch path):

```
Billing provider: stripe
Enforcement: on
Billing preflight: BLOCKED
- BLOCKER LEGAL_NOT_CONFIGURED
- WARNING MANUAL_ONLY
- WARNING MANUAL_KEY_ONLY
- WARNING QUOTA_SOFT
- WARNING USAGE_STORE_MISSING
- WARNING EMAILS_NOT_CONFIGURED
- WARNING TAX_AUTOMATIC_DISABLED
```

The only launch blocker is the owner's legal identity. The manual Pro order path,
the soft free quota and the license activation panel are already live in
production.

### 2026-12-31 — what production actually reports (measured, not assumed)

`GET /api/health` on `dahka-chatbot-repaired.vercel.app`, deploy `f54f768`:

```json
"billing": { "manualLicenses": true, "manualReady": true, "enforcement": true },
"capabilities": { "leadsWebhookConfigured": true, "leadsDatabaseConfigured": true,
                  "legalConfigured": true, "billingEnabled": false }
```

So the legal identity **is** configured in production and the manual path is
open. A local `npm run billing:preflight` still prints `LEGAL_NOT_CONFIGURED`,
because it reads `process.env` plus the non-secret `env` block of `vercel.json`,
and the six `LEGAL_*` values live only in the Vercel dashboard. Do not "fix" that
by copying identity data into a tracked file: trust `/api/health` for the
deployed state and use the local command only for the values it can see.

Two facts that were verified end to end on that deploy, not inferred:

- `GET /cette-page-n-existe-pas` → HTTP 404, every `robots` tag on the page says
  `noindex`, and the page links back to `/`, `/outils` and `/pricing`.
- A Pro licence signed with the offline Ed25519 key activates through
  `POST /api/billing/activate` (`{"license":"DAHKA2-..."}`) and `/api/billing/status`
  then returns `plan: pro`, `interval: manual`. A manual sale is therefore
  deliverable today, without any provider account.

What is still closed on purpose: online checkout (`billingEnabled: false`, no
Stripe/Polar account) and `MANUAL_ORDER_URL` (no payment page yet), so an order
still needs a human reply. Adding a payment link is the one change that makes the
manual path self-serve.

## 0. Two valid launch paths

Pick one:

- **Online checkout** — `BILLING_ENABLED=true` plus a fully configured provider (Stripe or
  Polar), a webhook secret and `BILLING_COOKIE_SECRET`.
- **Manual licenses** — `MANUAL_LICENSES=true` + either an Ed25519
  `MANUAL_LICENSE_PUBLIC_KEY` (recommended, no server secret) or
  `BILLING_COOKIE_SECRET`, plus an order channel: `MANUAL_ORDER_URL`,
  `BILLING_SALES_EMAIL` (or the six `LEGAL_*` values, which supply
  `LEGAL_CONTACT_EMAIL`), or `LEADS_WEBHOOK_URL` together with the six
  `LEGAL_*` values. No provider calls.

Missing both paths is a blocker. Provider and webhook blockers only apply when
`BILLING_ENABLED=true`.

## 1. Legal identity (blocks every path)

Set all six values. Partial configuration is rejected by `check:env`.

| Variable | Meaning |
| --- | --- |
| `LEGAL_ENTITY_NAME` | Legal name of the seller |
| `LEGAL_ENTITY_ADDRESS` | Registered address |
| `LEGAL_CONTACT_EMAIL` | Contact e-mail |
| `LEGAL_PUBLICATION_DIRECTOR` | Publication director |
| `LEGAL_HOST_NAME` | Hosting provider name |
| `LEGAL_HOST_ADDRESS` | Hosting provider address |

Optional: `LEGAL_ENTITY_FORM`, `LEGAL_SIRET`, `LEGAL_VAT`, `LEGAL_UPDATED_AT`,
`LEGAL_COUNTRY`.

Until these are set, `/confidentialite` and the other legal pages return 404 and the lead
form stays inactive. Do not collect leads before this is done.

## 2. Entitlement secret or Ed25519 public key

Online checkout always needs `BILLING_COOKIE_SECRET`:

```bash
# 32+ random characters, stored as a deployment secret, never committed
openssl rand -hex 32
```

Manual licenses have two options:

- **Ed25519 (recommended)** — `npm run license:keygen`, keep the private key
  offline and set the printed public key as `MANUAL_LICENSE_PUBLIC_KEY` in
  `vercel.json`. No server secret is needed to activate or verify a key.
- **HMAC** — set the same `BILLING_COOKIE_SECRET` on the server and on the
  issuing machine.

`BILLING_COOKIE_SECRET` is optional for manual Ed25519 licenses.
`BILLING_ENFORCEMENT=true` applies the soft free quota without it; the quota
cookie then uses a public fallback and clearing cookies resets it. Set the secret
to make that cookie tamper-resistant. Online checkout always needs the secret.
Rotating an Ed25519 pair invalidates every Ed25519 license; rotating the HMAC
secret invalidates every HMAC license and entitlement cookie.

> **2026-12-19 — paire Ed25519 régénérée.** La clé privée d'origine n'était pas
> disponible sur le poste, donc une nouvelle paire a été générée et la clé publique
> a été alignée dans `vercel.json` et `playwright.config.js`. Empreinte SPKI :
> `51d491d7c99264dc389f043eb022470e4eddfca13375a89bde2ee5cc528715d3`.
> La rotation n'est sûre que si aucune licence n'a été vendue avec l'ancienne paire.
> Remplacer aussi `MANUAL_LICENSE_PUBLIC_KEY` dans le tableau de bord Vercel (il prime
> sur `vercel.json`) avant de déployer. Détails : `docs/CLOTURE-2026-12-19.md`.

## 3. Choose and configure the order path

### Option A — Stripe

```bash
STRIPE_SECRET_KEY=sk_live_...
npm run stripe:setup -- --apply          # creates product + monthly/yearly prices
# copy the printed STRIPE_PRICE_PRO_MONTHLY / STRIPE_PRICE_PRO_YEARLY
STRIPE_WEBHOOK_SECRET=whsec_...
SITE_URL=https://<your-https-domain>
npm run billing:preflight -- --check-provider
```

Note: Stripe cannot onboard an Algerian merchant entity. Use Polar for Algerian payouts.

### Option B — Polar (merchant of record)

```bash
BILLING_PROVIDER=polar
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_API_BASE=https://sandbox-api.polar.sh   # sandbox first
npm run polar:setup -- --all --plan                      # 68 price points, no token
npm run polar:setup -- --currencies=eur,usd,dzd          # dry run
npm run polar:setup -- --currencies=eur,usd,dzd --apply  # create products
# copy the printed POLAR_PRODUCT_PRO_MONTHLY / _YEARLY and _<CUR> values
POLAR_WEBHOOK_SECRET=whsec_...
SITE_URL=https://<your-https-domain>
npm run billing:preflight -- --check-provider
```

`polar:setup --all` covers the full 34-currency book. It reuses existing products by
`dahka_*` metadata and never prints the access token.

`polar:setup --all --plan` prints the 68 products (34 currencies x 2 intervals) with each
amount in the currency's own minor unit (XOF 6500, KWD 3500), before any Polar account
exists. Without `--apply` and without a token, the command now falls back to that offline
plan instead of failing on the missing token.

### Option C — Manual licenses

Ed25519, no server secret:

```bash
npm run license:keygen
# put the printed public key in vercel.json as MANUAL_LICENSE_PUBLIC_KEY
npm run license:doctor -- --private-key .secrets/manual-license-private.key
MANUAL_LICENSES=true
BILLING_SALES_EMAIL=sales@<domain>      # or LEADS_WEBHOOK_URL
```

HMAC fallback:

```bash
MANUAL_LICENSES=true
BILLING_COOKIE_SECRET=<32+ chars>
BILLING_SALES_EMAIL=sales@<domain>      # or LEADS_WEBHOOK_URL
```

Issue a key after payment is collected:

```bash
# Ed25519 (refuses to print a key that does not verify against MANUAL_LICENSE_PUBLIC_KEY)
npm run license:doctor -- --private-key .secrets/manual-license-private.key
npm run license:issue -- --private-key .secrets/manual-license-private.key --plan pro --days 365
# HMAC
BILLING_COOKIE_SECRET=<32+ chars> npm run license:issue -- --plan pro --days 365
```

## 4. Recommended (warnings, not blockers)

- `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` — otherwise the Pro daily cap
  degrades open and only the Worker limiter is hard.
- `BILLING_SALES_EMAIL` — fallback contact for Business/Enterprise.
- `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL`, `EMAIL_FROM` — welcome, dunning, winback.
- `STRIPE_AUTOMATIC_TAX=true` — cross-border VAT/sales tax collection.

## 5. Verify before selling

```bash
npm run check:env
npm run billing:preflight -- --check-provider
npm run verify:prod -- --expect-commit <sha>
```

`--check-provider` verifies each price/product is recurring, matches its interval, currency
and price-book amount. Sandbox only until the tax and legal review is complete.

## 6. Do not claim

Do not market "unlimited" (Pro has a real daily cap), API access, SSO or team seats — none
are implemented. Do not enable `BILLING_ENABLED` in production until the provider account
country and tax settings are confirmed.
