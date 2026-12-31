# DAHKA Chatbot

Next.js assistant for French and Algerian Darija. The app proxies chat requests to the
existing Cloudflare Worker that owns the AI model and rate limiting.

## Application

- Next.js App Router source: `app/`
- Chat API: `app/api/chat/route.js`
- Health endpoint: `app/api/health/route.js`
- Catalog API: `app/api/catalog/route.js` (inactive until `CLIC_DINO_FEED_URL` is set)
- Affiliate disclosure: `/transparence-affiliation` (public, FR/EN)
- Funnel events: `app/api/events/route.js` (same-origin, PII-stripped)
- DAHKA ONE applications: `/apps` and `/apps/<slug>` (twelve deterministic modules)
- Free tools hub: `/outils` (MARGE NETTE `/marge`, TVA CLAIRE `/tva`, ROAS CLAIRE `/roas`, NEXUS BUSINESS AI `/nexus-business-ai`)
- Free tools APIs: `app/api/margin/route.js` and `app/api/tva/route.js` (same-origin, no-store)
- Applications API: `app/api/apps/route.js` (same-origin, 64 KB body cap)
- Applications export: `app/api/apps/export/route.js` (JSON/CSV attachment, same-origin)
- AI gateway: `lib/ai/gateway.js` (Cloudflare Worker primary, OpenAI-compatible fallback)
- Retrieval: `lib/retrieval/retriever.js` (BM25 + citations; DREAMING returns citations)
- Darija evaluation: `lib/ai/eval/darija.js` and `npm run eval:darija`
- Business / Enterprise leads: `app/api/leads/route.js` (fail-closed)
- Affiliate catalog: `/produits` (only when `CLIC_DINO_FEED_URL` is set)
- SEO: `app/robots.js`, `app/sitemap.js`, canonical metadata
- Bilingual UI: `lib/i18n/` (`fr` default, `en` via the `dahka_locale` cookie)
- Shared upstream configuration: `lib/config.js`
- Tests: `tests/` (Node's built-in test runner)

The application calls the existing Cloudflare Worker for AI responses. Keep provider
credentials in server-side secret storage; never commit secrets.

## Requirements

- Node.js 20 or newer (CI uses 22, see `.nvmrc`)
- npm

## Dependencies

`package.json` pins Next.js and overrides its nested `postcss` to a patched 8.5.x
release. Keep the override until Next.js ships the fix; `npm audit --audit-level=high`
must stay clean in CI.

## Local development

```bash
npm ci
npm run dev
```

The app runs on http://localhost:3000.

## Environment variables

| Variable                   | Required        | Purpose                                                        |
| -------------------------- | --------------- | -------------------------------------------------------------- |
| `DAHKA_WORKER_URL`         | No              | Overrides the upstream Cloudflare Worker base URL.              |
| `DAHKA_PREVIEW_WORKER_URL` | No              | Dedicated Worker for Vercel Preview deployments.                |
| `DAHKA_PREVIEW_STRICT`     | No              | Set to `true` to refuse the live Worker in Preview.             |
| `AI_GATEWAY_ORDER`         | No              | Provider order (default `cloudflare-worker,openai-compatible`). |
| `AI_GATEWAY_OPENAI_BASE_URL` | No            | OpenAI-compatible base URL for the fallback.                    |
| `AI_GATEWAY_OPENAI_API_KEY` | With fallback  | Fallback API key (server-side only).                            |
| `AI_GATEWAY_OPENAI_MODEL`  | With fallback   | Fallback model name.                                            |
| `BILLING_ENABLED`          | No              | Set to `true` to expose paid plans.                             |
| `BILLING_PROVIDER`         | No              | `stripe` (default) or `polar` (merchant of record).             |
| `BILLING_ENFORCEMENT`      | No              | Set to `true` to apply quotas (free cookie + Pro server cap).   |
| `STRIPE_SECRET_KEY`        | When Stripe on  | Stripe secret key (server-side only).                           |
| `STRIPE_PRICE_PRO_MONTHLY` | When Stripe on  | Stripe recurring price ID for the monthly plan.                 |
| `STRIPE_PRICE_PRO_YEARLY`  | When Stripe on  | Stripe recurring price ID for the yearly plan.                  |
| `STRIPE_PRICE_PRO_MONTHLY_<CUR>` | For that currency | Local-currency monthly price ID (e.g. `_USD`).            |
| `STRIPE_PRICE_PRO_YEARLY_<CUR>`  | For that currency | Local-currency yearly price ID.                           |
| `STRIPE_WEBHOOK_SECRET`    | When Stripe webhooks on | Stripe signing secret for `/api/billing/webhooks`.      |
| `POLAR_ACCESS_TOKEN`       | When Polar on   | Polar organization access token (server-side only).             |
| `POLAR_PRODUCT_PRO_MONTHLY`| When Polar on   | Polar product ID for the monthly plan.                          |
| `POLAR_PRODUCT_PRO_YEARLY` | When Polar on   | Polar product ID for the yearly plan.                           |
| `POLAR_PRODUCT_PRO_MONTHLY_<CUR>` | For that currency | Local-currency Polar product ID.                         |
| `POLAR_PRODUCT_PRO_YEARLY_<CUR>`  | For that currency | Local-currency Polar product ID.                          |
| `POLAR_API_BASE`           | No              | Polar API base (default `https://api.polar.sh`; use sandbox).   |
| `POLAR_WEBHOOK_SECRET`     | When Polar webhooks on | `whsec_...` secret for `/api/billing/webhook`.           |
| `BILLING_COOKIE_SECRET`    | When online billing on | 32+ character HMAC secret for online entitlements and legacy manual keys; optional for the soft free quota. |
| `MANUAL_LICENSE_PUBLIC_KEY`| No              | Ed25519 public key that verifies offline manual licenses without a server secret. |
| `BILLING_CURRENCY`         | No              | Default ISO currency (default `eur`).                           |
| `BILLING_DEFAULT_COUNTRY`  | No              | Country fallback (default `FR`).                                |
| `BILLING_DEFAULT_LOCALE`   | No              | Locale fallback when `Accept-Language` is absent (`fr`, `en` or `ar`; default `fr-FR`). |
| `BILLING_TRIAL_DAYS`       | No              | Free-trial days (default `0`).                                  |
| `BILLING_GRACE_DAYS`       | No              | Dunning grace days after `past_due` (default `3`).              |
| `BILLING_SALES_EMAIL`      | No              | Contact address for Business / Enterprise.                      |
| `BILLING_PRO_MONTHLY_AMOUNT` | No            | Override the displayed monthly amount for the default currency (minor units). |
| `BILLING_PRO_YEARLY_AMOUNT`  | No            | Override the displayed yearly amount for the default currency (minor units).  |
| `FREE_DAILY_MESSAGES`      | No              | Free messages per UTC day when enforcement is on (default `5`).|
| `PRO_DAILY_MESSAGES`       | No              | Pro fair-use messages per UTC day (default `100`).              |
| `UPSTASH_REDIS_REST_URL`   | No              | Upstash Redis REST URL for the server-side Pro counter.         |
| `UPSTASH_REDIS_REST_TOKEN` | No              | Upstash Redis REST token for the server-side Pro counter.       |
| `BILLING_SITE_URL`         | No              | Public site URL used for billing redirects.                      |
| `STRIPE_AUTOMATIC_TAX`     | No              | Set to `true` to enable Stripe Tax on checkout.                 |
| `STRIPE_TAX_ID_COLLECTION` | No              | Collect VAT / tax IDs on checkout (default `true`).             |
| `STRIPE_BILLING_ADDRESS_COLLECTION` | No     | `required` by default; needed for tax calculation.              |
| `CLIC_DINO_FEED_URL`       | No              | Server-side https product feed; the catalog stays empty when unset. |
| `AFFILIATE_ALLOWED_HOSTS`  | With a feed     | Comma-separated hosts allowed for tracked links (subdomains included). |
| `CLIC_DINO_FEED_CURRENCY`  | Shopify feeds   | ISO currency for Shopify `/products.json`, which omits it (for example `EUR`). |
| `SITE_URL`                 | No              | Canonical public URL for metadata, `robots.txt` and `sitemap.xml`. |
| `ANALYTICS_WEBHOOK_URL`    | No              | Server-side collector for first-party funnel events; no-op when unset. |
| `ANALYTICS_WEBHOOK_TOKEN`  | No              | Bearer token sent to the analytics collector.                   |
| `LEADS_WEBHOOK_URL`        | No              | Server-side CRM/webhook for Business and Enterprise leads.      |
| `LEADS_WEBHOOK_TOKEN`      | No              | Bearer token sent to the lead webhook.                          |
| `EMAILS_ENABLED`           | No              | Set to `true` to send billing lifecycle emails.                 |
| `EMAIL_WEBHOOK_URL`        | When emails on  | Server-side sender webhook (Resend, Postmark, Make, Zapier...). |
| `EMAIL_WEBHOOK_TOKEN`      | No              | Bearer token sent to the email webhook.                         |
| `EMAIL_FROM`               | When emails on  | Sender shown in welcome, dunning and winback emails.            |
| `EMAIL_REPLY_TO`           | No              | Reply address; falls back to `BILLING_SALES_EMAIL`.             |

When `DAHKA_WORKER_URL` is unset, the production worker URL in `lib/config.js` is used.
Preview deployments use that live Worker unless `DAHKA_PREVIEW_WORKER_URL` is set;
`DAHKA_PREVIEW_STRICT=true` makes chat and health fail closed instead of calling
production. The Pro cap is enforced server-side through Upstash; without the two
Upstash variables it degrades open and the Worker rate limiter remains the hard limit.
Copy `.env.example` to `.env.local` to override values locally. Displayed amounts are
local price points, not live FX conversions: the amount actually charged is the
selected provider's price object (Stripe price or Polar product), so keep both in
sync. Stripe requires a merchant account in a supported country (Algeria is not
currently supported by Stripe); Polar is the merchant-of-record option. The full
international monetization plan, tax checklist and go-live matrix are in
[`docs/MONETIZATION_INTERNATIONAL.md`](docs/MONETIZATION_INTERNATIONAL.md).
The revenue levers, funnel events, lead capture and launch checklist are in
[`docs/REVENUE-PLAYBOOK.md`](docs/REVENUE-PLAYBOOK.md).

## Languages and affiliate tracking

The interface is bilingual. French is the default; the `dahka_locale` cookie switches
to English, and `<html lang>`/`dir` follow the cookie. The model still answers in
French and Algerian Darija, and the English copy says so. Adding English model
replies requires a Worker prompt change and is an open product decision.

`/transparence-affiliation` is a public disclosure page, deliberately not gated by
`LEGAL_*`. `lib/affiliate/links.js` builds UTM links only for `https` URLs whose host
is listed in `AFFILIATE_ALLOWED_HOSTS`; anything else returns `null`. The conventions
are in `docs/AFFILIATE_UTM.md`.

`/api/catalog` validates the Clic Dino feed (https, 512 KiB max, 200 products, strict
field checks) and always answers `Cache-Control: no-store`. Without
`CLIC_DINO_FEED_URL` it returns `{"configured":false,"products":[]}` and performs no
network call. No tracked link is emitted until the destination host is allowlisted.
Shopify `/products.json` feeds are normalized automatically; set
`CLIC_DINO_FEED_CURRENCY` because Shopify omits the currency.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm start` | Serve the production build. |
| `npm test` | Run the unit tests. |
| `npm run test:coverage` | Run tests with line/function/branch thresholds. |
| `npm run eval:darija` | Measure Algerian Darija language detection against the gold set. |
| `npm run test:e2e` | Run the Playwright browser tests on desktop and mobile. |
| `npm run lint` | Lint JavaScript, JSX and React hooks. |
| `npm run format` | Format the new agent, scripts and docs. |
| `npm run format:check` | Check formatting without writing. |
| `npm run scan:secrets` | Scan for hardcoded credentials. |
| `npm run audit:repo` | Check lockfile, CI, security headers and docs. |
| `npm run check:env` | Validate Stripe, Worker and agent environment variables. |
| `npm run billing:preflight` | Block a launch until billing, legal and site URL are ready. |
| `npm run stripe:setup` | Create the Stripe product and prices from the price book. |
| `npm run polar:setup` | Create the Polar products and prices per currency from the price book. |
| `npm run license:issue` | Issue an offline Pro key after a manual payment. |
| `npm run license:doctor` | Check that the offline private key matches the public key in `vercel.json`. |
| `npm run revenue:model` | Print unit economics from the real price book. |
| `npm run pricing:coverage` | Report which currencies have a provider price/product ID. |
| `npm run revenue:readiness` | Audit the revenue stack and the fastest path to the first euro. |
| `npm run revenue:path` | Turn an annual revenue target into units to sell per channel. |
| `npm run smoke` | Check `/api/health`; add `--chat` for a real chat round-trip. |
| `npm run agent` | Run the local read-only development agent. |
| `npm run verify` | Run the full local quality gate. |
| `npm run check` | Run tests and a production build together. |

## Developer toolkit

The repository includes lint, formatting, coverage, secret scanning, repository
auditing, environment validation, Playwright E2E on desktop and mobile, CodeQL,
Dependabot and a local read-only agent. See `docs/DEVELOPER-TOOLKIT.md` for the
full list, `docs/AGENT.md` for the agent architecture and safety model,
`docs/PR-TRIAGE-2026-12-13.md` for the open pull-request triage, and
`docs/DEPLOYMENT.md` for production deployment and rollback.

## Local agent

The agent is a CLI-only tool. It can inspect the repository and propose patches
under `.agent-sandbox/proposals/`; it cannot modify source files and is never
exposed by the Next.js application. Configure it with `AGENT_LLM_BASE_URL`,
`AGENT_LLM_API_KEY` and `AGENT_LLM_MODEL`, then run:

```bash
npm run agent -- --goal "Explain the billing flow and propose a missing test"
```

## API behavior

`POST /api/chat`

- Accepts `{ "messages": [{ "role": "user" | "assistant", "content": string }] }`.
- Limits: 1 to 20 messages, 4000 characters per message, 32 KB request body.
- Only the last 8 messages are forwarded, truncated to 1100 characters.
- Same-origin requests only; non-JSON content types are rejected.
- Error responses carry a stable `code` and a `requestId` for correlation.

`GET /api/health`

- Probes the worker and reports `ready` (chat can work) and `status`
  (`ok`, `degraded`, `unavailable`).

`GET /api/catalog`

- Returns `{ configured, products, skipped }` with `Cache-Control: no-store`.
- Stays `configured: false` with no network call until `CLIC_DINO_FEED_URL` is set.
- Maps failures to `CATALOG_*` codes with HTTP 502; never leaks upstream details.

## Tests and CI

`npm test` runs the route tests with mocked upstream `fetch` calls. The GitHub Actions
workflow installs with `npm ci`, runs the tests, builds the app, and runs live worker
smoke tests on pushes to `main` (not on pull requests, so upstream outages do not block
reviews).

## Deployment

The linked Vercel project builds from the repository root. Pull requests create preview
deployments. Production changes require a separate reviewed merge.

Pre-deploy checklist:

1. `npm ci && npm run check` must pass.
2. Confirm `npm audit --audit-level=high` is clean.
3. Verify every variable above in the Vercel project (Preview and Production).
4. Run `curl -fsS "$BASE_URL/api/health"` and check `status:"ok"` and `ready:true`.
5. Run one real chat round-trip and one `GET /api/billing/status`.
6. Only then promote the deployment.

Rollback: redeploy the previous successful Vercel deployment (Deployments → previous
build → Promote). No database or DNS change is required. The previous deployment keeps
its own environment variables.

## Security notes

- The worker URL and all credentials stay server-side.
- Security headers (CSP, frame denial, nosniff, referrer policy) are set in
  `next.config.mjs`. Vercel adds HSTS (`max-age=63072000; includeSubDomains; preload`)
  in production; do not duplicate it in application config.
- The site is marked `noindex` and `robots.txt` disallows all crawling.
- The chat API rejects cross-origin browser requests and non-JSON bodies.
- JSON request bodies are capped (32 KB chat, 16 KB billing) and malformed cookies are
  treated as absent instead of raising a 500.
- Entitlements and quotas are HMAC-signed HttpOnly cookies. The selected provider
  remains the source of truth; `GET /api/billing/status` re-checks the subscription.
- The free quota is per-browser and can be reset by clearing cookies. Keep the
  Cloudflare Worker rate limiter as the hard limit.
