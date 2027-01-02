# Repository notes

## Business context

DAHKA is an affiliate marketing and e-commerce business (primary market France,
languages French and English, channels Clic Dino and TikTok). This repository is the
DAHKA chatbot subscription product, not the Clic Dino store. Read
`docs/BUSINESS_ALIGNMENT.md` before changing language, market or monetization
assumptions; it records what is implemented versus what is still a product decision.

## What this is

Next.js 16 App Router chatbot (French + Algerian Darija) that proxies chat to a
Cloudflare Worker which owns the model and rate limiting. No database, no auth.

## Commands

- `npm ci` — install from the committed lockfile.
- `npm test` — Node's built-in runner discovers `tests/*.test.js`.
- `npm run test:rls` — applies the integration migrations to PostgreSQL and verifies tenant isolation and the billing schema (needs `DATABASE_URL` or `PG*` variables).
- `npm run test:coverage` — tests plus line/function/branch thresholds.
- `npm run test:e2e` — Playwright browser tests on desktop and mobile with mocked API routes.
- `npm run lint` — ESLint with React hooks rules.
- `npm run build` — production build (also type-checks).
- `npm run check` — tests + build.
- `npm run verify` — format, lint, secret scan, repo audit, env check, SEO audit, tests, build.
- `npm run revenue:model -- --cost 1.5 --fixed 50 --annual-share 0.5` — unit-economics scenarios from the real price book; `--cost`, `--fixed`, `--monthly` and `--yearly` are entered in major units, and output is planning only, never measured revenue.
- `npm run pricing:coverage -- --currencies eur,usd --provider polar` — reports which currencies have a provider price/product ID and can actually be charged locally, plus which can be sold with a manual key in any price-book currency.
- `npm run agent -- --goal "..."` — local read-only development agent.
- `npm run repair` — allowlisted diagnostics plus a bounded repair plan (3 attempts, protected paths, no auto-deploy).

## Conventions

- ESM everywhere: `package.json` has `"type": "module"`.
- Shared upstream settings live in `lib/config.js`; do not duplicate the worker URL.
- API routes stay thin: validate, map upstream errors to stable `code` values, and
  return `Cache-Control: no-store`.
- UI copy is French with proper accents. Public marketing pages (`/`, `/pricing`,
  `/services`, `/assistant-darija`, `/chatbot-francais`, `/chatbot-entreprise`,
  `/alternative-chatgpt`, `/transparence-affiliation`, legal pages when configured,
  `/produits` when the feed is configured) are indexable since 2026-12-15; only
  `/api/` and `/organigramme` stay out of the index. Do not re-add a global
  `noindex` or it kills acquisition.
- UI strings live in `lib/i18n/messages.js`; both locales must expose the same keys
  (enforced by `tests/i18n-messages.test.js`). French is the default locale and the
  model still answers in French/Darija, so English copy must never claim English
  replies.
- Pricing UI copy (plan cards, license panel, checkout errors, invoice dates) lives
  in `lib/billing/messages.js` with `fr`, `en`, `es`, `pt` and `ar`; key parity is
  enforced by `tests/billing-pricing-messages.test.js`. Pass the resolved messages
  and locale down to client components instead of hardcoding French. Each checkout
  button uses the charge currency of its own interval, not the monthly one.
- Pricing has its own FR/EN/ES/PT/AR switcher
  (`app/pricing/pricing-locale-switcher.js`) because the global app shell stays
  FR/EN. `normalizePricingLocale` accepts `es`, `pt` and `ar` while
  `normalizeLocale` does not, so do not reuse the global helper on pricing.
  Use `pricingContentLocale` for the rendered copy and `<main lang>`; keep the
  browser locale only for money formatting so a `de-DE` visitor does not receive
  French copy labelled German.
- `/transparence-affiliation` is public on purpose: a disclosure must stay reachable
  even while `LEGAL_*` keeps the legal pages closed. Do not gate it behind `LEGAL_*`.
- Affiliate links are built only by `lib/affiliate/links.js`, only for `https` URLs
  whose host is in `AFFILIATE_ALLOWED_HOSTS`. Never hand-write a tracked link in a
  template.
- Never commit secrets; the worker URL is the only external dependency.

## Revenue engineering

- `docs/REVENUE-STRATEGY.md` ranks the revenue levers the code can actually
  execute (manual licences, Polar checkout, annual prepay, B2B leads, affiliate,
  dunning) with TESTED/PREPARED/BLOCKED status. `docs/MONETIZATION-ROLLOUT.md`
  sequences the 34-currency rollout; `docs/BILLING-LAUNCH-CHECKLIST.md` lists the
  owner actions behind each `billing:preflight` blocker. `docs/REVENUE-FIRST-EURO-48H.md`
  is the ordered execution runbook from legal identity to the first paid licence.
- `readManualKeyState()` in `lib/billing/manual-key-state.js` is the single check of
  whether a manual key can be issued right now; `revenue:readiness` and
  `pricing:coverage` both use it, so the coverage table says "clé inutilisable"
  and prints the `MISSING_PRIVATE_KEY` blocker instead of claiming the manual
  path is ready while no key can be signed.
- `npm run pricing:coverage` reports which currencies have a provider price ID and
  can be charged locally, and which can be sold with a manual key (any price-book
  currency, since a manual key is not tied to a provider price); `npm run
revenue:model` prints unit economics from the real price book. Both are planning
  tools, not reports of actual revenue.
- `billing:preflight`, `revenue:readiness`, `revenue:flow` and `pricing:coverage`
  merge the non-secret `env` block of `vercel.json` into `process.env` before
  auditing, and print the source. Without that, a local run reported every manual
  path as blocked while production was already selling. Explicit environment
  values always win.
- `npm run revenue:flow` (and the admin-gated `GET /api/revenue/flow`) is the
  single financial-flow view: per-currency sellability (`checkout`/`manual`/
  `prepared`/`blocked`), each application's monetization channel gated by its real
  readiness flag, the blockers with their owner, and the fastest path to the first
  euro. The pure engine is `lib/revenue/flow.js`; the offline manual private key is
  operator context (`--private-key`), never sent to the server. See
  `docs/FLUX-FINANCIER-ENGINE.md`. It reports `provenRevenueCents: 0` by design.
- `GET /api/funnel` and `npm run funnel:report` join the measured funnel
  (`funnel_daily_counters`, fed by `/api/events` for `landing_view` →
  `pricing_view` → `order_intent` → `checkout_started` → `checkout_success`) with
  the measured ledger through `lib/revenue/acquisition.js`. A rate exists only
  when both of its counts were read; an unreadable side stays `unmeasured` with a
  stable reason, and `revenuePerLandingViewMinor` is published only for a single
  currency. `/nexus-control-tower` shows the same line. A read failure publishes
  its SQLSTATE (`FUNNEL_READ_FAILED:42501`), never the driver message, and a
  refused `CREATE TABLE` no longer hides a readable table; the DDL lives in
  `db/migrations/0011_funnel_daily_counters.sql`. `GET /api/health?db=1` runs a
  real `select 1` and publishes `subsystems.database`
  (`configured`/`reachable`/`sqlState`): a configured database that answers
  `XX000` is not a working database. `GET /api/health?engine=1` measures the
  model the same way: `lib/health/inference.js` performs a real `POST /api/chat`
  round-trip (5-minute cache) and a reduced-mode answer is measured as
  `degraded`, never `verified`. The default response stays a declaration
  (`aiBinding: configured`) and costs no inference — which is why health could
  answer `ok` while every chat reply was reduced.
  The API-product gate and the usage view use
  `isDatabaseConfigured`, never `env.DATABASE_URL`, or a `POSTGRES_URL`
  deployment declares the paid API closed. See `docs/ACQUISITION-MESUREE.md`.
- `npm run revenue:path -- --target 1000000` turns an annual target into units
  to sell per channel from the real price book and the services offers, then
  prints the funnel, the delay and the real status of each technique (payment,
  legal, WhatsApp, dunning, affiliate). Engine `lib/revenue/path.js`, doc
  `docs/CHEMIN-REVENUS.md`. `--strict` exits 1 while no technique can take
  money; a monetising technique is only `ready` when the six `LEGAL_*` are set,
  because `billing:preflight` blocks a launch without them. It reports
  `provenRevenueMinor: 0` and never converts a currency.
- `npm run billing:rollout -- --provider polar|stripe` is the one-command online
  rollout: without a token it prints the exact setup command (no invention,
  `--strict` exits 1); with the token it runs `polar:setup --all --apply` (or
  `stripe:setup --currencies=… --apply`) then `billing:preflight --check-provider`.
  Planner: `lib/billing/rollout.js`.
- `npm run market:launch [-- --currencies eur,usd --provider polar --json --strict]`
  is the executable per-market gate: `lib/billing/markets.js` maps every
  price-book currency to exactly one rollout wave and country hint, then
  computes the exact provider keys, the manual channel state, a status
  (`checkout`/`manual`/`prepared`/`blocked`), the blockers with their owner and
  the ordered steps. `--strict` exits 1 until a market is chargeable with no
  blocker left, so the six `LEGAL_*` values cannot be skipped. The same summary
  is rendered on `/nexus-control-tower` and served by `GET /api/control-tower`.
  Adding a currency to the price book without a market entry fails the engine
  and `tests/billing-markets.test.js`.
- `npm run payment:links -- --set EUR=https://…` validates owner-supplied payment
  pages (HTTPS only, price-book currency, known host flagged) and prints the
  `MANUAL_ORDER_URL[_<CUR>]` block for Vercel. No provider API call; the owner
  creates the Stripe/PayPal/Revolut/Wise/Shopify link in its dashboard. Validator:
  `lib/billing/payment-links.js`.
- `/services` sells the owner's digital services as quote requests, never as
  online payments. Offers live in `lib/services/offers.js`; `/api/leads` accepts
  `plan=service` with a validated `offer`. Prices are indicative "à partir de"
  and must stay out of `lib/billing/pricing.js`, which drives provider charges.
- `/es/servicios` and `/pt/servicos` sell the same offers in Spanish and
  Portuguese from `lib/services/copy-es-pt.js` (same key set as
  `messages.services`, enforced by `tests/services-localized.test.js`). One
  shared component `app/services-localized.js` renders both with the pure half in
  `lib/services/localized-page.js` (metadata, JSON-LD, paths) so a unit test can
  import it without JSX. The `.plan`/`.rp-services-banner` markup is the French
  one: never fork the design per language, only the copy.
- `npm run stripe:setup -- --apply` creates the Stripe product and monthly/yearly
  prices from the price book, then prints the `STRIPE_PRICE_PRO_*` values. See
  `docs/STRIPE-SETUP.md`.
- `npm run polar:setup -- --currencies eur,usd` (or `--all`) creates one recurring
  Polar product per currency and interval from the same price book, with
  `dahka_plan`, `dahka_interval`, `dahka_currency` and `dahka_price_book` metadata.
  It is a dry run unless `--apply` is passed, reuses existing products and
  environment IDs, and prints the `POLAR_PRODUCT_PRO_*` values.
- `npm run billing:preflight` (add `-- --check-provider`) blocks a launch on a
  disabled billing flag, missing provider IDs, missing webhook secret, incomplete
  `LEGAL_*`, or a non-HTTPS site URL. With `--check-provider`, each Stripe price
  must also be recurring, match its interval, currency and price-book amount; each
  Polar product must be recurring, unarchived and match its interval, currency and
  price-book amount. It warns on missing Upstash, disabled enforcement, a test key
  and missing sales e-mail. `BILLING_TRIAL_DAYS` is sent to both
  Stripe (`trial_period_days`) and Polar (`trial_interval` in days).
  `STRIPE_TAX_BEHAVIOR=inclusive|exclusive` makes `stripe:setup` create prices
  with that tax behavior and makes `billing:preflight --check-provider` reject a
  price whose `tax_behavior` differs. Leave it unset for Stripe's `unspecified`
  default.
- `/api/events` accepts only same-origin, allowlisted funnel events and strips
  PII-like props. Without `ANALYTICS_WEBHOOK_URL` it never errors;
  `ANALYTICS_LOG=true` prints the sanitized event to the platform logs so the
  funnel can still be read in the Vercel dashboard.
- Acquisition pages live under `app/(marketing)/` and share
  `app/marketing-page.js`; their copy is in `lib/i18n/messages.js` under
  `marketing`, with `fr`/`en` parity enforced by `tests/marketing.test.js`.
  They render FAQ JSON-LD, canonical metadata and tracked CTAs, and are listed in
  `app/sitemap.js` plus the home footer. Keep the copy factual: no English model
  replies, no image generation, no web browsing, no API/SSO/seat self-service.
- `/pricing` renders the localized FAQ from `lib/billing/messages.js` and emits
  `FAQPage` JSON-LD. The answers interpolate the live Pro/free caps and trial
  days, so keep the `{proDaily}`, `{freeDaily}` and `{trial}` placeholders.
- UTM/ref attribution is stored in the `dahka_attribution` cookie by
  `app/attribution-capture.js` and merged into every client funnel event by
  `lib/analytics-client.js`. Values are sanitized by `lib/attribution.js`; never
  store e-mail, tokens or free text there. `/api/billing/checkout` copies the
  sanitized values into Stripe Checkout/subscription metadata and Polar checkout
  metadata so paid subscriptions can be tied back to the campaign or referrer.
- Transactional billing emails are opt-in: `EMAILS_ENABLED=true`,
  `EMAIL_WEBHOOK_URL` and `EMAIL_FROM`. The webhook receives
  `{to, from, subject, text, template, locale, metadata}` and is best effort: a
  delivery failure never fails the provider webhook. Templates live in
  `lib/email/messages.js` in FR/EN/AR. Actions are welcome
  (`checkout.session.completed`, Polar `order.paid`), `payment_failed`,
  `trial_ending` (Stripe `trial_will_end`) and `winback` (subscription
  deleted/canceled/revoked). Stripe checkout metadata carries the base
  `locale`; Polar uses `customer.email` and its customer locale when present.
  `EMAIL_REPLY_TO` or `BILLING_SALES_EMAIL` supplies the support address; the
  sender address is the fallback.
- `GET /api/cron/dunning` re-sends `payment_failed` to `past_due` subscriptions
  with no reminder in the last 72 h (`subscriptions.last_dunning_at`,
  migration `0007`). It needs `CRON_SECRET` (16+ chars, `timingSafeEqual`),
  `ACCOUNTS_ENABLED` + `DATABASE_URL` and the three email variables; it fails
  closed with `CRON_NOT_CONFIGURED`, `UNAUTHORIZED`, `ACCOUNTS_DISABLED`,
  `EMAILS_DISABLED` or `DUNNING_STORE_UNAVAILABLE`. Batch of 25, cooldown
  stamped only after a successful send. The `vercel.json` cron entry is
  intentionally not committed: without `CRON_SECRET` Vercel would fail the task
  daily. See `docs/DUNNING.md`.
- `/produits` renders the Clic Dino feed server-side. It 404s without
  `CLIC_DINO_FEED_URL`, only links out through `affiliateUrl`, and stays out of
  the sitemap until the feed is configured.
- Shopify `/products.json` payloads are accepted directly. They omit the
  currency, so `CLIC_DINO_FEED_CURRENCY` is required or every product is skipped.
  The Clic Dino store returned HTTP 402 `Unavailable Shop` on 2026-12-15; do not
  publish a catalog while the store is frozen.
- A stored lead is only worth what the pipeline does with it: `npm run leads:queue`
  prints the open leads with their age and the exact command that advances them,
  `npm run leads:status -- --reference DHK-… --status …` moves one, and
  `PATCH /api/admin/leads` does the same over HTTP behind `LEADS_ADMIN_TOKEN`.
  `license:issue --lead DHK-…` marks the lead `won` after the invoice is recorded,
  best effort: a failed attribution never hides a paid key. Only `won` counts as
  a sale; an unknown status (`paid`, `done`) is refused. See
  `docs/PIPELINE-LEADS.md`.
- `/api/leads` bounds the database write to `LEAD_STORAGE_BUDGET_MS` (2.5 s) so a
  suspended database delays an order by the budget instead of the 12 s pool
  timeout: storage is a convenience, forwarding to the owner is the revenue. A
  timed-out insert is logged (`LEAD_STORAGE_TIMEOUT`) and the webhook still
  receives the lead; without a webhook the route still refuses with
  `LEAD_STORAGE_FAILED` rather than pretending the lead was kept.
- `/api/leads` is fail-closed: without `LEADS_WEBHOOK_URL` it returns
  `LEADS_NOT_CONFIGURED`. It validates plan/name/e-mail/consent and drops
  honeypot submissions without forwarding. No lead is stored in the repo.
  The pricing lead form only renders when both `LEADS_WEBHOOK_URL` and the six
  `LEGAL_*` values are configured; otherwise it falls back to a `mailto:` link.
  Do not collect leads while `/confidentialite` is still a 404.
- Pricing shows the real Pro cap from `PRO_DAILY_MESSAGES`, never "unlimited".
  The annual CTA is primary and the discount is computed from the price book.
- One configured interval is enough to open checkout; `billing:preflight` warns
  with `INTERVAL_NOT_CONFIGURED` when the other is missing. Each interval renders
  independently. Never gate both buttons on
  `monthly.checkoutAvailable && yearly.checkoutAvailable`: a missing annual price
  must not hide a working monthly checkout.
- Readiness is not default-currency-only: `hasConfiguredPrice` /
  `listConfiguredPrices` in `lib/billing/pricing.js` scan every price-book
  currency, so a USD-only launch opens checkout while `BILLING_CURRENCY` stays
  EUR. `billing:preflight --check-provider` verifies every configured
  currency/interval ID against its own currency and price-book amount, not just
  the default. A currency with no provider ID still fails closed with
  `PRICE_NOT_CONFIGURED` instead of charging the default price.
- Ledger exports and manual-sale output must be currency-aware:
  `centsToDecimal(value, currency)` uses `lib/billing/format.js` so XOF prints
  whole units and KWD/TND/BHD/JOD/OMR print three decimals. Never divide a
  stored amount by 100 unconditionally.
- `MANUAL_LICENSES=true` plus either an Ed25519 `MANUAL_LICENSE_PUBLIC_KEY`
  (recommended, no server secret) or a 32+ char `BILLING_COOKIE_SECRET`, and a
  purchase channel: `MANUAL_ORDER_URL`, `BILLING_SALES_EMAIL`, or
  `LEADS_WEBHOOK_URL` together with the six `LEGAL_*` values, is a valid launch
  path without Stripe/Polar. `BILLING_SALES_EMAIL` falls back to
  `LEGAL_CONTACT_EMAIL`, so setting the six legal values also enables the
  `mailto:` order path. `hasManualOrderChannel()` in
  `lib/billing/readiness.js` is the single predicate used by both
  `billing:preflight` and `/pricing`; without a channel the Pro price renders
  with a "coming soon" notice instead of a dead-end action. `billing:preflight` passes with `MANUAL_ONLY`; missing
  both order paths is a blocker. The Pro order form uses `/api/leads` with plan
  `pro` when leads and legal are configured, else a `mailto:` fallback.
  Provider and webhook blockers apply only when `BILLING_ENABLED=true`.
- `MANUAL_ORDER_URL` (https only) points the Pro "Commander une licence" button
  at an existing checkout page (a Shopify product, a Polar or PayPal payment
  link) so the owner takes payment without integrating a provider API; payment
  happens on that page and the key is delivered manually. When unset, the CTA is
  the lead form or the `mailto:` fallback. `MANUAL_ORDER_URL_<CUR>` (same
  `<CUR>` suffix as the provider IDs, https only) sends that currency's visitor
  to a market-specific payment page; `resolveManualOrderUrl` in
  `lib/billing/config.js` picks the currency link and falls back to the base
  URL. `config.manualOrderConfigured` is true when either the base link or any
  per-currency link exists, so readiness reports and `billing:preflight` count
  a per-currency-only setup as a valid order channel.
- `BILLING_WHATSAPP_NUMBER` (international digits, no `+`, spaces or leading
  `00`) adds a `wa.me` order button next to e-mail on `/pricing` (Pro, Business,
  Enterprise) and `/services`. It is optional and hidden when the value cannot
  form a valid `wa.me` link. Clicks are tracked as `order_intent` with
  `channel: whatsapp`, so the channel can be compared with `mailto`, `gmail`
  and `copy`.
- `vercel.json` carries the non-secret launch config: `MANUAL_LICENSES`,
  `BILLING_ENFORCEMENT`, `BILLING_SALES_EMAIL`, `BILLING_SITE_URL` and the
  Ed25519 `MANUAL_LICENSE_PUBLIC_KEY`. No secret is needed to verify manual keys
  or to run the soft free quota. The sales address is the owner's public contact;
  replace it with a domain address when one exists. Set the six `LEGAL_*`, the
  optional `MANUAL_ORDER_URL` and any secret (`BILLING_COOKIE_SECRET`) in the
  Vercel dashboard. Set the six `LEGAL_*` together before taking money: partial
  legal config fails `check:env`, and selling while the legal pages are a 404 is
  a compliance risk.
- Without `BILLING_COOKIE_SECRET`, the quota cookie is signed with a public
  fallback: it is a soft per-browser limit that clearing cookies resets. The
  Worker limiter remains the hard limit. Paid manual keys are unaffected because
  they are verified from their HttpOnly license cookie.
- The annual discount only compares amounts in the same charge currency. Use
  `annualSavingPercent` from `lib/billing/pricing.js`, never an inline division.
  In manual-only mode, show the annual catalog price as the primary price and
  the monthly price as secondary; do not hide the annual prepay lever just
  because online checkout is closed. `proPriceView` in
  `lib/billing/display.js` owns that order. The Pro order form defaults to
  yearly and forwards `interval` to `/api/leads`.
- The home page tracks `landing_view` and exposes a Pro CTA to `/pricing#pro`;
  quota errors link to the same anchor. The chat Pro nudge emits
  `upgrade_nudge_shown` and `upgrade_clicked` (`from: chat_nudge`) so its funnel
  is measurable. `pricing_view` carries `billing_ready`, `checkout_available`
  and `manual_available` so a closed payment path is visible in the funnel.
  `license_activated` fires from the license panel after a successful key
  activation. `order_intent` fires from every manual contact CTA (`/pricing` Pro,
  Business, Enterprise and the `/services` quote block) with `channel`
  (`mailto`, `gmail`, `copy`), `from` and, for Pro, `interval`. Those CTAs are
  `app/manual-order-cta.js`: it keeps the `mailto:` link, adds a Gmail web-compose
  link and a copy button, because a bare `mailto:` silently fails when no mail
  client is configured — a common case on mobile.
- Business/Enterprise no longer display "API access": no customer-facing API
  exists. Do not sell API, SSO or team seats before they are implemented.
- `SITE_URL` (fallback `BILLING_SITE_URL`) drives canonical URLs, `robots.txt`
  and `sitemap.xml`. Set it at build time on Vercel.

## DAHKA ONE applications

- `/apps` lists the twelve named products and `/apps/<slug>` opens one workspace.
  `app/api/apps/route.js` runs one application: `GET` returns the registry with a
  status, `POST` runs it. It is same-origin, body-capped (64 KB) and returns
  `Cache-Control: no-store`.
- `app/api/apps/export/route.js` returns the same result as a JSON or CSV
  attachment. It re-runs the pure handler, uses the same 64 KB cap and same-origin
  check, and never writes a file server-side. CSV is a flattened `champ,valeur`
  table, UTF-8 with BOM, capped at 10 000 rows (`_truncated`). Cells starting with
  `=`, `+`, `-`, `@`, tab or CR are prefixed with an apostrophe to block formula
  injection.
- `app/api/apps/ai/route.js` is an optional AI copilot, not part of the
  deterministic core. It runs the same pure handler first, then asks the shared
  gateway (`lib/ai/gateway.js`) to explain that JSON result. It is same-origin,
  64 KB capped, `Cache-Control: no-store`, and returns stable codes
  (`AI_NOT_CONFIGURED`, `INVALID_QUESTION`, `RATE_LIMITED`,
  `ALL_PROVIDERS_FAILED`). Google Gemini is the preferred provider
  (`AI_GATEWAY_GOOGLE_API_KEY`, `AI_GATEWAY_GOOGLE_MODEL`, default
  `gemini-2.5-pro`). The copilot only uses an explicitly configured
  OpenAI-compatible model and fails closed with `AI_NOT_CONFIGURED` otherwise;
  it never borrows the product chat Worker. The public chat route still bypasses
  the gateway. Never move model calls into `/api/apps` or the app handlers.
- `lib/apps/registry.js` is the single source of truth for slugs, categories,
  actions and input fields. `lib/apps/run.js` maps each slug to one pure handler.
  Adding an application means adding a registry entry, a domain module and one
  line in `HANDLERS`; never branch on the slug inside the route.
- Every handler is deterministic and side-effect free: no network call, no
  database write, no payment, no outbound e-mail. AURA explicitly returns
  `dryRun: true` (live execution is the server-only, approval-gated
  `executeAutomation` in `lib/apps/aura.js`, never wired into `/api/apps`);
  CLIC DINO never builds a tracked link; FIN-LOG never converts
  a currency (margin is `null` outside EUR).
- `lib/apps/messages.js` holds FR/EN copy for the hub, categories, field labels,
  select options and every application. `tests/apps-registry.test.js` enforces key
  parity and completeness, so add both locales together.
- Status is honest, not aspirational: `getAppStatus` in `lib/apps/status.js` marks
  CLIC DINO `degraded` until `CLIC_DINO_FEED_URL` is set. Do not claim BOALEM or
  DziriGPT generate model replies: BOALEM detects language/intent and prepares a
  brief plus a labelled template draft, DziriGPT prepares a prompt only.
- Every application declares its revenue model in `lib/apps/revenue-model.js`
  (channels, value unit, service offer) and `lib/apps/monetization.js` reports
  what it can really bill today. Three channels only: `quote` (needs
  `LEADS_WEBHOOK_URL` and the six `LEGAL_*`), `usage` (the metered
  `POST /api/apps`, needs a database) and `commission` (needs
  `CLIC_DINO_FEED_URL`). Prices are never written there: a quote channel borrows
  `referencePrices` from `lib/services/offers.js`, a usage channel borrows the
  quotas from `lib/api-products/registry.js`. `appValueUnits()` reads the billable
  volume from the engine's own output and returns `null` when the result cannot
  prove it. A configured database is not a reachable one: `--probe` runs a real
  `select 1` (`lib/health/database.js`) and turns the `usage` channel
  `degraded` (`ACCOUNTS_UNREACHABLE`) when it fails, and `GET /api/revenue/flow`
  probes the same way. `npm run apps:revenue [-- --json --strict --probe
  --app <slug>]` prints the table; the same block is served as `appRevenue`. Per-app
  revenue stays `unmeasured` (the ledger has no application column): never report
  it as zero, never attribute a payment by hand. `npm run apps:audit` fails when
  an application has no model, no known channel or no FR/EN label for its unit.
  See `docs/MONETISATION-APPLICATIONS.md`.
- Tests live in `tests/apps-registry.test.js`, `tests/apps-domains.test.js`,
  `tests/apps-route.test.js`, `tests/apps-export.test.js`,
  `tests/apps-export-route.test.js`, `tests/apps-ai.test.js`,
  `tests/apps-ai-route.test.js`, `tests/apps-monetization.test.js` and
  `tests/e2e/apps.spec.js`.
  `docs/APPLICATIONS.md` records what each application really computes and what
  remains out of scope.
- `app_view`, `app_run` and `app_export` are allowlisted in `lib/analytics.js`.
  Their props stay limited to `app`, `category`, `format` and `status`; never add
  a free-text field or an e-mail.

## Calculateurs (`/lib/calc`)

- `lib/calc/specs.js` est le catalogue déclaratif : champs typés (`money`,
  `percent`, `integer`), `compute` pur, sorties déclarées. `lib/calc/engine.js`
  possède tout le reste (parsing, bornes, unité mineure entière via
  `currencyDivisor`, arrondi, drapeaux). Aucun calculateur ne convertit une
  devise ni ne devine un taux.
- Un outil = une entrée dans `specs.js`, un bloc de copie par locale dans
  `lib/calc/copy.js`, une entrée `CALC_TOOLS` dans `lib/tools/registry.js`, puis
  cinq fichiers de trois lignes (`app/<slug>/page.js`, `app/<slug>/<slug>-client.js`,
  `app/api/<slug>/route.js`, `lib/<slug>/engine.js`, `lib/<slug>/copy.js`), ses
  tests (`<slug>-engine`, `<slug>-page`), sa doc et son chemin dans le sitemap,
  robots et `tests/e2e/tools.spec.js`. `npm run tools:audit` refuse l'oubli.
- L'interface est partagée : `app/calc/calculator-page.js` (serveur) et
  `app/calc/calculator-client.js` (navigateur). Ne jamais passer un `spec` du
  serveur au client : il porte sa fonction `compute`, que React refuse de
  sérialiser (500 à l'exécution). On passe `specId` et le client résout la spec.
- Le client recalcule localement avec le même moteur ; l'API existe pour l'usage
  programmatique. `POST /api/<slug>` : même origine, 64 Ko, `no-store`, codes
  stables `CALC_INVALID_INPUT` (avec `fields`), `CROSS_ORIGIN_FORBIDDEN`,
  `REQUEST_TOO_LARGE`, `INVALID_JSON`, `CALC_FAILED`.
- Un résultat non calculable renvoie `null` et un drapeau
  (`UNIT_ECONOMICS_IMPOSSIBLE`, `FEES_ABOVE_REVENUE`, `PROFIT_NEGATIVE`,
  `BELOW_BREAKEVEN_CONFIRMATION`, `NO_COMMISSION`, ...) : jamais un nombre inventé.
- Docs : `docs/PRIX-DE-VENTE.md`, `docs/COD.md`, `docs/COMMISSION-AFFILIATION.md`,
  `docs/OBJECTIF-CA.md`, `docs/CAC-LTV.md`.
- `app/robots.js` dérive sa liste `allow` du sitemap **et** du registre d'outils :
  ne jamais y recopier un chemin à la main. La liste tenue à la main avait 30
  pages indexables manquantes (dont `/pricing`) et divergeait en silence.
  `tests/seo.test.js` vérifie l'invariant « toute URL du sitemap est autorisée »
  au lieu de figer 143 chaînes.

## MARGE NETTE (`/marge`)

- Public unit-economics calculator for the affiliate/e-commerce business. The pure
  engine is `lib/margin/engine.js` (no network, no storage, deterministic); copy
  lives in `lib/margin/copy.js` (FR/EN/AR, `dz` reuses the Arabic copy) and the key
  parity is enforced by `tests/margin-page.test.js`.
- Money is computed in the exact minor unit of the selected currency through
  `currencyDivisor`, never a hardcoded `/ 100`. The page stays within one currency
  on purpose: no FX conversion.
- Price and charged shipping are treated as VAT included; marketplace and
  affiliate fees apply to the collected amount. Returns are modelled as lost ad
  spend, non-refunded payment fees and two shipping legs, with resellable goods.
  These assumptions are printed in the UI; do not turn them into silent changes.
- Thresholds (breakeven CPA, floor price, maximum discount, target price) are
  derived, not measured. When `1 − VAT share − fee share ≤ 0` the app fails closed
  with `FEES_ABOVE_REVENUE` and null price thresholds instead of printing a number.
- `/api/margin` is same-origin, 16 KB capped, `Cache-Control: no-store`, and
  returns stable codes (`MARGIN_INVALID_INPUT`, `CROSS_ORIGIN_FORBIDDEN`, ...).
  The client recalculates locally with the same engine and never calls an external
  service.
- `docs/MARGE-NETTE.md` records the formulas, assumptions and extension steps.
  `/marge` is in the sitemap and robots and is linked from the `/services` banner
  and footer, and from the free tools hub `/outils`.

## TVA CLAIRE (`/tva`)

- Public French VAT calculator: HT ↔ TTC conversion, VAT amount check, multi-line
  invoice with a breakdown by rate. The pure engine is `lib/vat/engine.js`, copy and
  SEO FAQ live in `lib/vat/copy.js` (FR/EN/AR, `dz` reuses Arabic), parity is
  enforced by `tests/vat-page.test.js`.
- Money is integer minor units through `currencyDivisor`; rates are entered in
  points. Two rounding modes exist: `line` (each line rounded, totals are sums) and
  `total` (unrounded lines summed per rate, rounded once). Both guarantee
  `HT + TVA = TTC` and the per-rate totals add up to the invoice totals, but they can
  differ by a few cents. That is expected and explained in the UI.
- Rates shipped (20 %, 10 %, 5.5 %, 2.1 %) are French rates, not universal: the UI
  and API always accept a custom rate. Never present them as applicable everywhere.
- `/api/tva` is same-origin, 64 KB capped, `Cache-Control: no-store`, and returns
  stable codes (`VAT_INVALID_INPUT` with per-field details, `CROSS_ORIGIN_FORBIDDEN`,
  `REQUEST_TOO_LARGE`). The client recalculates locally and never calls an external
  service.
- CSV export is client-side: BOM, `;` separator, quoted cells and a `'` prefix for
  `=`, `+`, `-`, `@`, tab or CR to block formula injection. Do not move it to a
  server route that writes files.
- `buildVatJsonLd` emits `WebPage`, a free `SoftwareApplication`, `FAQPage` (the six
  visible questions) and `BreadcrumbList`; do not add ratings or reviews. `/tva` is
  in the sitemap and robots, and linked from `/services` and `/marge`.
- `docs/TVA.md` records the formulas, rounding rules, API and limits. This is not a
  compliant invoice generator nor tax advice; keep that disclaimer visible.

## ROAS CLAIRE (`/roas`)

- `lib/roas/engine.js` computes per-campaign ROAS (net and gross), break-even ROAS,
  ROI, CPA, maximum CPA, AOV and profit from gross revenue, VAT, COGS, shipping,
  platform, affiliate and payment fees, all in integer minor units.
- Break-even ROAS is `net revenue / gross profit before ads`. A good ROAS can still
  lose money: keep the disclaimer and the `BELOW_BREAKEVEN_ROAS` /
  `NEGATIVE_PROFIT` flags. Blended metrics use the totals, never an average of
  campaign ROAS.
- VAT at 20% is a default, not an assumption: `vatRatePct` is editable and `0` is
  valid. Net ROAS is the piloting metric; gross ROAS exists only to compare with ad
  platforms.
- `buildRoasCsv` is client-side and formula-safe like the VAT export. `/api/roas` is
  same-origin, 64 KB capped and returns `Cache-Control: no-store`.
- `buildRoasJsonLd` emits `WebPage`, a free `SoftwareApplication`, `FAQPage` (five
  visible questions) and `BreadcrumbList`; no ratings or reviews. `/roas` is in the
  sitemap, robots and the hub, and links to `/marge` and `/tva`.
- `docs/ROAS.md` records formulas, API, flags and limits. This is not advertising or
  accounting advice.

## NEXUS BUSINESS AI (`/nexus-business-ai`)

- `lib/nexus/engine.js` is the single scoring engine. `lib/apps/nexus-business.js`
  re-exports the legacy `qualifyLead` contract for `/apps` and `/api/apps` (French
  labels), while `calculateNexus` powers the public page with stable codes. Do not
  fork the barème: one engine, two presentations.
- Score out of 100: size 25, budget 30, timeline 20, need signals 20 (5 per
  whole-word keyword, 4 max), new project 5. Tiers A/B/C at 75/50.
- The public API is `POST /api/nexus-business-ai`, same-origin, 64 KB capped,
  `Cache-Control: no-store`, `NEXUS_INVALID_INPUT` with a `fields` array.
- The public page is a free tool in `/outils` (category `vente`) and stays a DAHKA ONE
  app in `/apps`; the hub, sitemap and robots list `/nexus-business-ai`.
- It is deterministic: no LLM, no network, no database, no e-mail, no storage. The
  name "AI" is a brand; never claim generative qualification. The FAQ says it.
- `docs/NEXUS-BUSINESS.md` records the barème, risk codes, question codes, API and
  limits. `tests/nexus-engine.test.js`, `tests/nexus-route.test.js`,
  `tests/nexus-page.test.js` and `tests/e2e/tools.spec.js` guard them.

## BOALEM (`/boalem`)

- `boalem.dahka.shop` is rebuilt as a first-party product inside this repo:
  Arabic-first UI (`lang="ar-DZ"`, `dir="rtl"`), the same page, style, engine and
  API. `app/boalem-ai/page.js` links to it; the deterministic DAHKA ONE app stays
  at `/apps/boalem-ai`.
- Two engines, one contract: `POST /api/boalem` relays to the Cloudflare Worker
  (`engine: boalem-live`, `X-Engine: boalem-live`); `lib/boalem/engine.js` answers
  offline (`degraded: true`, `generatedByModel: false`, `X-Engine-Fallback:
  boalem-rules`). Never let the local engine claim to be a model.
- `lib/boalem/content.js` holds every mode, label, wilaya and proverb in `ar` and
  `fr`; `tests/boalem-page.test.js` fails when a key misses one language. Modes
  are `chat`, `proverb`, `message`, `job`, `plan`; scripts are `ar`, `latin`,
  `fr`, `auto`. Add a mode by adding one entry, never by branching in the client.
- The local engine stays honest: no recited hadith, no religious date, no invented
  experience, salary or result, and `requiresHumanReview: true` on money, health,
  justice and safety. `job` gives the STAR method and refuses to invent a CV;
  `plan` asks for the missing numbers; `message` returns a draft with
  placeholders.
- `lib/boalem/quality.js` rejects a looping answer (unique-word ratio, repeated
  n-grams and sentences): one retry with the model, then the local engine. A
  small model that repeats a sentence has not answered.
- `lib/boalem/limit.js` caps a visitor per UTC day (`BOALEM_DAILY_MESSAGES`, 40 by
  default) through `lib/kv/counters.js`. Counting happens after validation, a
  store outage degrades open with `X-RateLimit-Degraded: true`, and the Worker
  limiter remains the hard limit. Over the cap: `BOALEM_DAILY_LIMIT` with
  `resetAt`.
- `/api/boalem` is same-origin, `application/json`, 64 KB, `Cache-Control:
  no-store`, `BOALEM_INVALID_INPUT` with `fields`. It is not a billed API product:
  do not add it to `lib/api-products/registry.js` before a price exists.
- The page is indexable, canonical and in the sitemap; `app/robots.js` derives its
  allow list from it. JSON-LD (`WebApplication` + `BreadcrumbList`, no rating) is
  built by `lib/boalem/page-meta.js`. Do not add `/boalem` to
  `TRANSLATED_ROUTES` without a complete cluster, or `hreflang` publishes an empty
  `x-default`.
- The stylesheet owns RTL, dark/light, focus-visible, `prefers-reduced-motion` and
  print. The `microphone=(self)` policy in `next.config.mjs` exists for dictation;
  do not widen it to `*`.
- Sources are cited, never invented: Journal officiel n° 47 of 2021-07-18 (69
  wilayas) and the Ministry of Culture intangible-heritage portal. A proverb's
  origin is "التراث الشفهي الجزائري", never a region or a person.
- `docs/BOALEM.md` records the contract; `tests/boalem-engine.test.js`,
  `tests/boalem-route.test.js`, `tests/boalem-limit.test.js` and
  `tests/boalem-page.test.js` guard it.

## Building applications

- `docs/APP-FACTORY.md` is the contract for a complete DAHKA application: registry,
  pure engine, copy in FR/EN/AR/DZ, thin same-origin API, client, page with JSON-LD,
  sitemap/robots, unit/route/page/E2E tests and a doc. Follow it before adding a tool.
- `lib/tools/registry.js` is the single source for the free tools hub `/outils`
  (name, path, category, `module`, `api`, `docs`, copy loader). Adding a calculator
  means adding one registry entry plus its own page, API, copy and tests; the hub,
  sitemap and JSON-LD follow. `tests/tools.test.js` enforces unique slugs, locale
  parity and hub links.
- `npm run tools:audit` is the conformance gate: it fails when a registered tool is
  missing its page, client, API, engine, copy, engine/page tests, doc, sitemap,
  robots or E2E path, or when the hub stopped using the registry. Keep it green.
- `npm run seo:audit` is the offline Google-signals gate (no server): every sitemap
  `<loc>` must resolve to a real `page.js`, no `/api/` entry, absolute same-origin
  HTTPS URLs, valid `priority`/`changefreq`, `x-default` on multilingual clusters, a
  `lastmod` that is identical between two builds, `/api/` excluded in robots, valid
  JSON-LD without invented ratings, a complete `Organization` entity (name, url,
  absolute logo, https `sameAs`), no `noindex` page advertised, and an Open Graph
  image with `summary_large_image`. Engine `lib/seo/audit.js`, report
  `lib/seo/report.js`, doc `docs/SEO-AUDIT.md`. It runs inside `npm run verify`.
- `npm run seo:lastmod` compares the published `SITEMAP_LAST_MODIFIED` with the
  date of the last commit touching `app/`, `lib/`, `public/` or `docs/`, and says
  `stale` with the number of days. `--apply` rewrites `vercel.json` with that
  commit date, `--strict` exits 1. It is inside `npm run verify` (report only), so
  a deploy that ships pages while the sitemap keeps an old date is visible instead
  of silent. Engine `lib/seo/lastmod.js`.
- The sitemap never invents `<lastmod>`: a date is published only when
  `SITEMAP_LAST_MODIFIED` (ISO 8601) is set by the deploy that ships content.
  `new Date()` per request made every crawl claim the whole site had changed.
- Search Console proof of ownership comes from `GOOGLE_SITE_VERIFICATION` through
  `lib/seo/verification.js`; a value that does not look like a token is ignored
  instead of emitting a broken meta tag. `app/not-found.js` is a real 404 with
  `robots: { index: false }` and links back to `/`, `/outils` and `/pricing`.
  `app/web-vitals.js` sends real LCP/INP/CLS to `/api/events` as `web_vitals`,
  because lab scores are not what Google ranks. Runbook: `docs/GOOGLE-SEO.md`.
- `Organization` publishes only verified identity: `contactPoint` from
  `LEGAL_CONTACT_EMAIL`/`BILLING_SALES_EMAIL`, `sameAs` from the comma-separated
  https list `SEO_SAME_AS`, and `legalName`/`address`/`vatID`/`taxID` only when
  `getLegalConfig().configured` is true. Never add a profile or an address by hand.
- Every page footer reaches the money page in its own language through
  `app/pricing-footer-link.js`, which reads the path locale instead of the cookie:
  `/pricing`, `/en/pricing`, `/es/precios`, `/pt/precos` or `/ar/tarifs` via
  `lib/i18n/money-page.js`. Before this, 149 of 162 pages linked nothing to
  `/pricing`, so the only page that can take money had no internal authority.
  `tests/internal-links.test.js` fails when a new footer forgets the link. Do not
  hard-write `href="/pricing"` in a localized page.
- `SITEMAP_LAST_MODIFIED` (ISO date) is set in `vercel.json` for the deploy that
  ships content, so the sitemap publishes a `lastmod` Google can trust. Bump it
  when a deploy changes copy or adds pages; never compute it at request time.
- 78 duplicated "engineering journal" URLs (26 FR + 26 ES + 26 PT) were retired on
  2027-01-01: they restated the same ecosystem state in three languages, were
  powered by no engine and could take no payment. `lib/seo/retired-pages.js` is the
  single table; `next.config.mjs` derives the 308 redirects from it (FR to
  `/flux-financier`, ES/PT to their own money-language sibling), the sitemap and
  robots no longer advertise them, and the page files, copy modules and tests are
  deleted rather than hidden. `tests/seo-retired-pages.test.js` refuses a dangling
  target, a duplicate, a retired page still on disk, or a payment page added by
  mistake. The sitemap went from 173 to 95 URLs. See `docs/CONSOLIDATION-PAGES.md`.
  `npm run seo:lastmod` compares it with the last content commit and reports the
  lag in days (`--apply` rewrites `vercel.json`, `--strict` exits 1). It runs inside
  `npm run verify` as a report, so a stale date is visible instead of silent.

## International

- Two notions of language are deliberately separate. UI locales are
  `fr/en/es/pt/ar/dz` (`lib/i18n/locales.js`, `lib/i18n/messages.js`, cookie
  `dahka_locale`). Content locales are `fr/en/es/pt/ar`
  (`lib/i18n/translated-routes.js`) and describe the language a page is actually
  written in.
- `es` and `pt` join the UI the same way `ar`/`dz` did: `mergeMessages(fr, ...)` over
  a translated chrome in `lib/i18n/messages-es.js` / `messages-pt.js` (hero, chat,
  chat modes, form, errors, footer, catalog, services, not-found). Anything left out
  falls back to French, so marketing articles stay French inside a Spanish
  interface. That is why `hero.notice` states that the assistant replies in French
  and Darija: never let an `es`/`pt` string promise Spanish replies, and never drop
  that notice. Adding a UI locale means translating the chrome, not the articles.
- Every locale that owns pricing copy owns an indexable URL: `/pricing`,
  `/en/pricing`, `/es/precios`, `/pt/precos`, `/ar/tarifs`. Clusters may still be
  incomplete elsewhere; `hreflangLanguages` and the tests follow the languages a
  cluster actually declares, and `localizedPath(path, locale)` never returns a
  translation that does not exist. Arabic, Spanish and Portuguese pricing used to
  exist only behind `dahka_locale`, so those waves had no URL to index.
- Legal pages have copy in `fr/en/ar/dz` only, so `legalHtmlLang` returns `fr` for a
  locale without legal text (`LEGAL_COPY_LOCALES`): labelling a French legal text
  `lang="es"` makes a screen reader mispronounce it.
- `TRANSLATED_ROUTES` is the single table of translated pages. It feeds the sitemap
  hreflang (with `x-default` always French), `proxy.js` and `npm run i18n:audit`.
  Adding a translation is one line there; `tests/i18n-translated-routes.test.js`
  fails when a page under `app/es`/`app/pt`/`app/en`/`app/ar` has no entry.
- The pricing canonical follows the language actually served, not the path: a
  visitor with `dahka_locale=en` on `/pricing` gets `canonical=/en/pricing`, and
  `PricingLocaleSwitcher` navigates to the sibling URL instead of only writing a
  cookie, because the localized pages pin their language. A wrapper page must
  forward `props` to `PricingPage`: forcing the locale while dropping
  `searchParams` served EUR JSON-LD on the Arabic page.
- `<html lang>` comes from the URL: `proxy.js` resolves the content locale of the
  path into `x-dahka-path-locale`, `app/layout.js` validates it against
  `CONTENT_LOCALES`. Therefore no page under `app/en`, `app/es` or `app/pt` may be
  `force-static` — a prerendered page reads no header and publishes `lang="fr"` on
  Spanish content. `tests/i18n-route-locale.test.js` enforces it.
- `npm run i18n:audit -- --base <url>` crawls the sitemap and fails on a wrong
  `<html lang>`, a canonical that is not self-referential, or non-reciprocal
  hreflang in the page or in `sitemap.xml`. Run it against a local build and the
  production alias.
- Replies mirror the visitor's own language when `CHAT_MULTILINGUAL_REPLIES=true`
  (set in `vercel.json`): the directive asks for the language of the last message,
  falls back to `resolveReplyLocale()` (page locale from `x-dahka-path-locale`,
  else the **raw** `body.locale`, else `fr`), and keeps Darija reachable. `es` and
  `pt` are reply locales only (`lib/i18n/reply-locales.js`); never add them to
  `SUPPORTED_LOCALES` before the UI is translated. The UI normalizer collapses
  `es`/`pt` to `fr`, so pass the raw value to `resolveReplyLocale`.
- `npm run eval:replies` measures the language actually answered (`--target app`
  for the deployed route, `--target worker` for the model alone, `--control` for
  the delta, `--min` gate). `identifyReplyLanguage()` matches Darija markers on
  whole tokens: substring matching once labelled every Spanish reply as Darija.
  Its own gold set must classify at 95% before its verdict counts. Never advertise
  a reply language without a fresh measurement; `npm run eval:darija` only
  measures detection.
- `docs/INTERNATIONAL.md` records the whole model, the audit contract and what
  remains an owner decision (legal identity, provider price per currency).

## Gotchas

- When no model can answer (Worker down, quota exhausted, no gateway key), the chat
  route returns a **reduced-mode answer** instead of a bare 503:
  `lib/ai/degraded-engine.js` detects the intent in fr/en/es/pt/ar/dz and answers
  from verified product facts (plans and live caps, ordering, activation, tools,
  apps, services, privacy, terms, affiliate, contact). It announces reduced mode,
  never calls the network, never burns a quota (`chargeQuota: false`, Pro usage
  refunded) and sets `X-Engine-Fallback: degraded-rules` with `degraded: true`.
  `verify:prod --chat` treats `degraded: true` as a **failure**: the visitor keeps a
  useful answer, the operator keeps a red light. Do not let that control pass on a
  reduced-mode reply — it would declare a working model that answers nothing.
- The chat route accepts at most 20 messages and forwards only the last 8. The client
  uses `lib/chat-history.js`, which filters `error` bubbles, keeps the last 8 messages,
  trims to 4000 chars and enforces a 30 KB serialized budget. Do not send raw state.
- `export const maxDuration = 30` on the chat route matches the 25s upstream timeout.
- Cross-origin POSTs are rejected by comparing `Origin` against `x-forwarded-host`/`Host`.
  The check fails closed when neither host header is present.
- Never send `cf-connecting-ip` to the worker: Cloudflare rejects client-set values with
  HTTP 403. Forward the verified client IP as `x-forwarded-for` instead.
- Use `readJsonBody` from `lib/http.js` for JSON routes; it caps bodies (16 KB by default)
  and returns `REQUEST_TOO_LARGE` instead of buffering unbounded input.
- `lib/cookies.js` returns `null` for malformed percent escapes. Never let a bad cookie
  become a 500.
- Stripe calls default to an 8s timeout. Keep route `maxDuration` at 20s so a checkout
  return (two sequential Stripe calls) still redirects gracefully.
- `postcss` is overridden to 8.5.x in `package.json` to clear a high-severity advisory
  nested under Next 16.5.1. Keep `npm audit --audit-level=high` green.
- `formatAmount` handles 0-, 2- and 3-decimal currencies (BHD/JOD/KWD/OMR/TND).
- `/api/catalog` is fail-closed: without `CLIC_DINO_FEED_URL` it returns
  `{configured:false}` and performs no network call. Feed and product URLs must be
  `https`; the feed is capped at 512 KiB and 200 products. `affiliateUrl` stays
  `null` unless the host is allowlisted.
- The locale cookie is `dahka_locale`. `cookies()` in `app/layout.js` makes every
  page dynamic; that is intentional so `<html lang>` matches the UI.
- Vercel already sends HSTS in production. Do not add a second HSTS header in
  `next.config.mjs`; a duplicate can drop the platform's `preload` directive.
- CI runs live worker smoke tests only on push/`workflow_dispatch`, never on PRs.
- The agent in `lib/agent/` is CLI-only. Never import it from an API route or expose
  `run_check`/`propose_patch` over HTTP.
- Agent tools are read-only by default; `propose_patch` writes only under
  `.agent-sandbox/`, and `run_check` uses an exact command allowlist.
- `.agent-sandbox/` is gitignored and must stay out of commits.
- Preview deployments use the live Worker unless `DAHKA_PREVIEW_WORKER_URL` is set.
  `DAHKA_PREVIEW_STRICT=true` makes chat and health fail closed with
  `PREVIEW_WORKER_NOT_CONFIGURED`; never enable strict mode without a preview Worker.
- The free quota and the quota-triggered upgrade prompt exist when
  `BILLING_ENFORCEMENT=true` and a billing path is ready. Manual Ed25519 keys are
  verified from their HttpOnly cookie, so no `BILLING_COOKIE_SECRET` is required
  for paid access. Without that secret the quota cookie uses a public fallback
  and is a soft per-browser limit (`QUOTA_SOFT`); clearing cookies resets it. A
  free visitor also sees a dismissible Pro nudge in the chat after three
  messages. `/api/health` exposes `billing.enforcement`; `billing:preflight`
  warns `FUNNEL_DORMANT` when enforcement is off, `revenue:readiness` prints the
  funnel state and `verify:prod` prints a WARN. Never turn that warning into a
  failure: it is an owner configuration gap, not a deployment defect.
  `revenue:readiness` also checks the default Ed25519 private key
  (`.secrets/manual-license-private.key`, or `--private-key`) against the
  configured public key and reports `MISSING_PRIVATE_KEY` or `PAIR_MISMATCH`
  instead of telling the owner to sell a key it cannot issue.
- The Pro fair-use cap uses Upstash Redis REST (`UPSTASH_REDIS_REST_URL`,
  `UPSTASH_REDIS_REST_TOKEN`). Without it the cap degrades open; keep the Worker
  limiter as the hard limit and alert on the degraded path.
- PWA: `app/manifest.js` + `public/sw.js` (network passthrough, no caching). Do not
  add caching to the service worker without cache versioning and a rollback plan.
- `next start` spawns a `next-server` child. Killing the npm process leaves it
  holding the port and serving a stale build; kill the `next-server` PID before
  re-testing, or curl results lie.
- DB integration tests drop role `dahka_rls_app` at teardown. Drop any temporary
  restore database that owns objects granted to that role, or the suite fails with
  `role ... cannot be dropped because some objects depend on it`.

## Deployment

- Vercel project `dahka-chatbot-repaired` deploys production from `main`. Only the
  alias `dahka-chatbot-repaired.vercel.app` is public; per-deployment URLs require
  Vercel Authentication.
- `npm run verify:prod -- --expect-commit <sha> --chat` checks health, deployed commit,
  security headers, robots, pricing, billing status and the chat round-trip in one pass.
- A Hobby Vercel rate limit reports `Deployment rate limited — retry in 24 hours`; the
  fix is waiting for that window, not pushing another commit.
- `uptime-monitor.yml` compares `/api/health` `commit` with `main` every 30 minutes and
  emits a warning on drift. It never fails the probe: drift is an owner action, and
  pushing during a rate-limit window can delay the deploy further.
- `production-smoke.yml` runs a real chat round-trip after a successful production
  deployment. Unit tests mock `fetch`, so they cannot catch Worker edge behavior.
- Vercel can rate-limit deployments. `deploy-retry.yml` runs every 6h (plus
  manual/`repository_dispatch`) and, only while the latest `Vercel` status is a
  rate-limit failure, POSTs `VERCEL_DEPLOY_HOOK_URL` so main catches up without a
  manual redeploy. Set that secret in the repo for it to act; without it the job
  warns and exits. It never pushes empty commits. Vercel posts the commit status
  with context `Vercel`, so match the context or `target_url`, not the project name.
- `vercel-deploy.yml` is the manual production path: it needs `VERCEL_TOKEN`,
  `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, builds, deploys and runs a real smoke.
  See `docs/DEPLOYMENT.md`.
- The durable fix is disconnecting the unused `dahka-commerce-guardian-pilot`
  project so one push does not create two deployments.

## AI Core

- `app/api/ai-core/*` is a guarded, fail-closed subsystem. Handlers live in
  `lib/ai-core/` and are dependency-injected so tests exercise real logic with a fake
  pool or fetch. Routes are thin wrappers; keep them that way.
- Inference needs `AI_CORE_INTERNAL_TOKEN` and `AI_CORE_INFERENCE_ENABLED=true`.
  Tasks need `AI_CORE_INTERNAL_TOKEN`, `AI_CORE_DATABASE_ENABLED=true` and
  `DATABASE_URL`. Without the gates, routes return a stable blocked code.
- Preview inference requires `DAHKA_AI_WORKER_URL` (isolated `*.workers.dev`). It
  rejects the live Worker and HTTP/credentialed/non-Cloudflare URLs. Production stays
  pinned to the live Worker in `lib/ai-core/worker-target.mjs`.
- The registry (`config/ai-core/agents.json`) keeps every agent disabled and read-only.
  Sensitive actions must stay in `requireHumanApprovalFor`.
- Task endpoints are service-to-service only. `actorSubject` must come from a trusted
  server-side identity provider; membership is re-checked in Postgres per transaction.
  Never call these routes from browser code.
- `pg` is a direct dependency and is listed in `serverExternalPackages`. Regenerate
  `package-lock.json` with `npm install`, never hand-edit it.
- The migration `db/migrations/0001_ai_core_tenant_runtime.sql` targets an isolated
  Preview or CI database only. Do not apply it to the production database.
- `dahka.tasks` needs `UNIQUE (tenant_id,id)` for the composite foreign keys in
  `approvals` and `agent_runs`; without it the migration fails on PostgreSQL.
- The public chat keeps the Cloudflare Worker as its engine, but
  `lib/ai/chat-fallback.js` relays to the gateway's non-worker providers when the
  Worker answers an error, so an exhausted Workers AI quota is not a full outage.
  The reply carries `degraded: true` and `X-Engine-Fallback`. Without
  `AI_GATEWAY_GOOGLE_API_KEY` (or an OpenAI-compatible trio) the route keeps
  failing closed with `UPSTREAM_UNAVAILABLE`.
- `lib/ai/gateway.js` is the provider-neutral chat gateway. `AI_GATEWAY_ORDER`
  defaults to `google,cloudflare-worker,openai-compatible`. The Google provider
  uses Gemini's OpenAI-compatible endpoint and activates when
  `AI_GATEWAY_GOOGLE_API_KEY` is set (`AI_GATEWAY_GOOGLE_MODEL`, default
  `gemini-2.5-pro`; `AI_GATEWAY_GOOGLE_BASE_URL` overrides the endpoint). The
  generic OpenAI-compatible fallback activates only
  when `AI_GATEWAY_OPENAI_BASE_URL`, `AI_GATEWAY_OPENAI_API_KEY` and
  `AI_GATEWAY_OPENAI_MODEL` are all set. It returns stable codes
  (`RATE_LIMITED`, `UPSTREAM_ERROR`, `PROVIDER_UNAVAILABLE`,
  `INVALID_PROVIDER_RESPONSE`, `ALL_PROVIDERS_FAILED`) and never puts a secret in
  an error. `handleInference` keeps the Cloudflare Worker as primary and uses the
  gateway only as a fallback; the original upstream error is preserved when the
  fallback also fails.
- `lib/retrieval/retriever.js` provides deterministic BM25 retrieval with
  citations. DREAMING attaches up to three `citations` per result. Do not replace
  the existing DREAMING score without updating `tests/apps-domains.test.js`.
- `lib/ai/eval/darija.js` is the Algerian Darija gold set (42 phrases, `arq`,
  Arabic and Arabizi) and `npm run eval:darija` prints accuracy and fails below
  0.9. It measures language detection only; it is not proof of reply quality.
  Public "Darija" models such as DarijaBERT (`ary`) and Atlas-Chat/GemMaroc are
  Moroccan: do not assume they transfer to Algerian `arq` without evaluation.
- `detectLanguage` matches Arabic Darija markers on whole words. Do not revert to
  `includes()` or `راك` will match inside `الاشتراك`.
- Do not claim the AI Core is running until real provider inference, persistent tasks,
  audit writes and approval enforcement each have passing tests and evidence.

## Accounts (billing state)

- `db/migrations/0002_billing_accounts.sql` adds the `dahka_billing` schema. It is
  additive and idempotent; its test runs inside a rolled-back transaction.
- Persistence is closed by default: `ACCOUNTS_ENABLED=true` **and** `DATABASE_URL`.
  Without both, the Polar webhook stays an audit trail and returns 202.
- The webhook stores the raw event keyed by `webhook-id`. A duplicate delivery returns
  202 with `duplicate: true`; a store failure returns 503 so the provider retries.
- No RLS policies are defined on purpose: only the server role (schema owner) reads
  these tables. Never expose them through the Supabase anon key.
- Webhook events project into `customers` / `subscriptions` / `license_keys` through
  `lib/accounts/projection.js`.
- Access recovery is self-service for provider subscriptions: `POST
/api/billing/recover` always answers the same way (no account enumeration) and
  mails a single-use link; `GET /api/billing/recover/verify` consumes it, re-checks
  the provider and restores the entitlement cookie. Only the SHA-256 hash of the
  token is stored (`db/migrations/0008_access_recovery.sql`), links expire after 30
  minutes, and a new request invalidates the previous unused link. Manually issued
  licences are signed offline and cannot be re-sent by the server, so those buyers
  are routed to the support path with their order reference — do not promise
  automatic recovery for manual keys.
- `db/migrations/0003_invoice_ledger.sql` adds an append-only invoice ledger.
  `repository.recordInvoice()` allocates `DAHKA-<year>-<seq>` and inserts in one
  transaction, so a rollback releases the number and the yearly sequence has no
  gap. A trigger blocks `UPDATE` and `DELETE` for every role. Stripe
  `invoice.paid` / `invoice.payment_failed` archive one-off invoices too. It
  stores references and amounts, not PDFs; do not call it a tax invoice system.
- `npm run accounting:export` reads `invoice_ledger` with `DATABASE_URL` and
  prints a CSV (optional `--year`, `--sep`, `--out`). It is a ledger export, not
  a full accounting package; the provider still issues the legal invoice.
- `GET /api/finance/summary` (admin bearer, `ACCOUNTS_ENABLED` + `DATABASE_URL`)
  returns a per-currency summary of `invoice_ledger` and `refunds` via
  `lib/finance/summary.js`. It never sums across currencies (no FX rate is
  invented) and reports `proven: false` on an empty ledger. See
  `docs/FINANCE-DASHBOARD.md`; owner configuration is listed in
  `docs/OPERATIONS-READINESS.md`.
- `npm run backup:verify` dumps the database, restores it into a throwaway
  database, compares per-table row counts and drops the throwaway database. It
  needs `DATABASE_URL` or `PG*` and the `pg_dump`/`pg_restore` binaries; it is
  read-only on the source and prints no connection string. `--schemas` narrows
  the comparison and `--keep` keeps the restore database for inspection.
- `npm run license:issue -- --invoice --amount <cents> --email <buyer>` records
  a manual sale as provider `manual` in the same ledger. The customer id is a
  hash of the e-mail. Without `--invoice` the CLI only prints the key.

## API facturée (DAHKA Apps)

- `lib/api-products/*` est l'API payante : registre (`registry.js`), comptage
  mensuel (`metering.js`), garde HTTP (`gate.js`), vue de consommation
  (`usage-handler.js`). Doc : `docs/API-PRODUIT.md`.
- Un produit = un endpoint. Aujourd'hui un seul : `apps` -> `POST /api/apps`.
  Ajouter un produit = une entrée dans `API_PRODUCTS` (quotas par offre inclus),
  pas un `if` dans une route.
- Les quotas d'API vivent dans `lib/api-products/registry.js` et **jamais** dans
  `lib/billing/plans.js` : ce dernier pilote les prix chargés par le fournisseur.
  `plans.features.api` reste `false` tant qu'aucun prix d'API n'est publié.
- Sans clé, `POST /api/apps` garde son chemin anonyme (même origine, 64 Ko,
  `no-store`). Une clé n'ouvre donc rien de plus qu'un visiteur : elle ajoute un
  quota, un comptage et une révocation. Ne pas transformer l'API en accès premium
  sans le dire dans `docs/API-PRODUIT.md`.
- Un appel n'est décompté qu'une fois la requête exécutable : `app` inconnu, JSON
  invalide et origine refusée ne coûtent rien. Ne pas déplacer le comptage avant
  la validation.
- Codes stables : `API_KEY_INVALID` 401, `API_NOT_INCLUDED` 403,
  `QUOTA_EXCEEDED` 429 (+ `Retry-After`), `ACCOUNTS_UNAVAILABLE` /
  `ACCOUNT_STORE_ERROR` 503, `UNKNOWN_API_PRODUCT` 404. Une panne de la base ne
  doit jamais ressembler à une clé invalide ni laisser fuir une stack.
- Le compteur est Redis (`dahka:api:<clé>:<AAAA-MM>`, `INCR` + `EXPIRE NX`). Sans
  Upstash il **dégrade ouvert** avec `X-RateLimit-Degraded: true` et l'interface
  `/compte` l'affiche. Ne pas remplacer ce repli par un refus global, et ne pas le
  rendre silencieux.
- Le quota suit ce que le client paie : `linkPlanToAccount`
  (`lib/identity/plan-link.js`) recopie le plan vérifié sur
  `dahka_identity.accounts.plan` depuis `POST /api/billing/activate`. Trois
  règles : jamais de rétrogradation (`syncPlanFromEntitlement` compare les rangs
  de `PLAN_IDS`), jamais bloquant (une base en panne ne doit pas faire échouer
  une activation), jamais silencieux (échec journalisé). Sans session, aucun lien.
- `/pricing` publie les quotas d'API lus depuis `apiAccessForPlan()` : la page ne
  peut pas annoncer un nombre que la garde n'applique pas. Une offre sans API
  n'affiche aucun quota.
- `/nexus-control-tower` rend `buildFinancialFlow()` en direct : devises
  encaissables, canal par application, blocages avec leur propriétaire, revenus
  prouvés calculés (0 aujourd'hui). La tour ne recopie jamais un montant et
  n'invente pas de texte : chaque code de blocage a sa copie fr/en/ar dans
  `lib/control-tower/snapshot.js`, avec repli sur `blocker.nextAction`.
- `GET /api/control-tower/supervision` ne croit jamais une déclaration : le
  contrôle `inference_engine` vient d'un vrai aller-retour `POST /api/chat`
  (`lib/control-tower/inference-probe.js`), mis en cache 5 min
  (`SUPERVISION_PROBE_TTL_MS`) pour ne pas transformer chaque visite en
  inférence. Le 31/12/2026 le Worker annonçait `aiBinding: configured` pendant que
  le chat répondait 503 : une déclaration seule reste `degraded`, jamais `ok`.
  `.github/workflows/engine-watch.yml` sonde la production toutes les 30 min et
  ouvre ou ferme un ticket « Moteur IA indisponible en production » ; il ne
  remplace pas `verify:prod`, il rend la panne visible entre deux déploiements.
  Les quatre garde-fous de production (`engine-watch`, `production-smoke`,
  `uptime-monitor`, `daily-report`) rejettent `degraded: true` : le mode réduit
  répond `200` avec du texte, donc « HTTP 200 + une réponse » ne prouve plus un
  modèle. Ils étaient tous verts pendant la panne du 1-2/01/2027 ;
  `tests/reduced-mode-health-gates.test.js` empêche le retour de cette cécité.
- Les compteurs à fenêtre fixe (quota Pro, métrage mensuel de l'API payante)
  vivent dans `lib/kv/counters.js` : Upstash Redis quand il est configuré, la base
  PostgreSQL sinon (`dahka_ops.counters`, migration `0012`). Sans Redis, les
  quotas vendus sur `/pricing` restaient donc décoratifs ; la base les rend réels
  sans nouveau fournisseur. Une panne des deux dégrade ouvert et le dit
  (`degraded: true`, `X-RateLimit-Degraded`), jamais un refus global.
  `GET /api/health` publie `apiProducts.meteringBackend` (`redis` / `postgres` /
  `none`) : un déploiement sans Redis n'annonce plus un compteur dégradé s'il a
  une base. Appliquer la migration avec `npm run db:doctor -- --apply` ; sans
  elle, le repli échoue proprement et reste dégradé.
- `GET /api/account/usage` est la seule vue client de la consommation- Upstash Redis REST (`UPSTASH_REDIS_REST_URL`/`_TOKEN`) porte cinq compteurs :
  quota Pro (`lib/billing/usage-store.js`), idempotence des webhooks
  (`event-store.js`, `SET NX EX`), anti-bruteforce identité
  (`lib/identity/rate-limit.js`), anti-spam des leads (`lib/leads-rate-limit.js`)
  et métrage de l'API payante (`lib/api-products/metering.js`). Sans Redis, ces
  gardes sont « souples » et marquées `degraded`, jamais muettes.
- `/api/cron/dunning` accepte **deux** appelants : `CRON_SECRET` bearer, ou une
  livraison QStash vérifiée (`lib/qstash/signature.js` : HMAC temps constant,
  `iss`/`sub`/`nbf`/`exp`, empreinte du corps brut). Une signature invalide ne
  retombe jamais sur le bearer, et le chemin QStash n'existe que si
  `QSTASH_CURRENT_SIGNING_KEY`/`QSTASH_NEXT_SIGNING_KEY` sont posées. Voir
  `docs/QSTASH.md` ; `npm run qstash:doctor` ne dit que des booléens.
  ; elle
  n'invente rien (pas de prix, pas de facture). La facturation du dépassement
  reste à construire : ne pas annoncer « facturé à l'appel » avant.

- Une seule politique TLS pour toutes les couches PostgreSQL :
  `resolvePostgresSsl()` dans `lib/leads-store.js` est la seule décision
  (`DATABASE_SSL=disable|no-verify`, `POSTGRES_CA_CERT`/`DATABASE_SSL_CA`, et le
  repli libpq `require` + `uselibpqcompat` pour un hôte `.supabase.co` sauf
  `sslmode=verify-full|verify-ca`). `lib/accounts/db.js` l'utilise aussi : deux
  politiques faisaient échouer l'identité et l'API sur une chaîne TLS que le
  stockage des leads acceptait. `tests/db-connection-policy.test.js` garde
  l'accord entre les deux couches.
- `db/bundle/production.sql` est ce fichier, **commité** : le propriétaire le
  copie directement depuis le dépôt. `tests/db-bundle.test.js` échoue dès qu'il
  diverge des migrations, donc le régénérer après toute nouvelle migration
  (`npm run db:bundle -- --out db/bundle/production.sql`).
- `npm run db:bundle [-- --out fichier.sql]` produit **un seul** fichier SQL à
  coller dans l'éditeur Supabase : les 9 migrations de production, dans l'ordre,
  suivies de l'enregistrement dans `public.dahka_migration_state`. C'est le
  chemin sans chaîne de connexion ni outillage local, et il est prouvé
  idempotent (deux passes consécutives sur PostgreSQL 17 sans erreur). Après le
  collage, `db:doctor` dit « à jour ».
- `npm run db:doctor` ignore par défaut les deux migrations AI Core (0001, 0004)
  et l'écrit dans son rapport : elles vivent dans un schéma isolé et ne doivent
  jamais aller en production. Sans cela, une base de production correctement
  migrée affichait « 2 migrations non appliquées » pour toujours. `--all` les
  inclut, `--only`/`--skip` gardent la main.
- `npm run db:doctor` dit quelles migrations sont réellement appliquées sur la
  base du serveur (`to_regclass`), et `--apply` applique celles qui manquent.
  Aucune migration n'est jouée automatiquement au déploiement : une base présente
  sans `dahka_identity` renvoie `ACCOUNT_STORE_ERROR`. En production, sauter les
  deux migrations AI Core : `--apply --skip 0001,0004` (0004 vit dans le schéma
  que 0001 crée). Voir `docs/DB-MIGRATIONS.md`.
- Une seule règle décide de la base : `resolveDatabaseUrl()` dans
  `lib/db/connection.js` lit `DATABASE_URL` puis `POSTGRES_URL` (l'intégration
  Postgres/Supabase de Vercel publie `POSTGRES_URL`). Toute nouvelle couche
  serveur passe par `isDatabaseConfigured()`, jamais par
  `process.env.DATABASE_URL` en direct : la production avait une base réelle et
  les couches identité/API se déclaraient fermées.
- `GET /api/health` publie un bloc `subsystems` : `identity.storeConfigured`,
  `identity.apiKeys`, `apiProducts.enabled` et `apiProducts.metering`
  (`configured` / `degraded`). Ce sont des faits lus dans l'environnement, pas des
  intentions : un déploiement sans `DATABASE_URL` annonce l'API fermée et le
  compteur dégradé, ce qui évite de croire un produit vendable alors qu'il est
  fermé.

## Identité (comptes nommés)

- `lib/identity/*` est la couche d'identité de DAHKA OS : compte, utilisateur,
  membre, session, clé d'API, invitation. Schéma `dahka_identity` dans
  `db/migrations/0009_identity_accounts.sql` (additif, idempotent, RLS activée,
  aucune policy : seul le rôle serveur lit). Doc : `docs/IDENTITE.md`.
- Sans `DATABASE_URL`, chaque route `/api/account/*` répond `503
ACCOUNTS_UNAVAILABLE`. Ne jamais ajouter de repli mémoire côté serveur : un
  compte qui n'existe pas ne doit pas sembler exister.
- Le schéma ne stocke que des empreintes : `password_hash` (scrypt), `token_hash`,
  `key_hash` (SHA-256). Aucune colonne ne peut contenir un jeton en clair, et
  `tests/identity-migration.test.js` échoue si on en ajoute une.
- `lib/identity/handlers.js` porte toutes les décisions HTTP (même origine, corps
  de 8 Ko maximum, `no-store`, codes stables, `Set-Cookie`). Les routes
  `app/api/account/**` restent des wrappers d'une ligne. Tester via
  `tests/identity-handlers.test.js` (pool factice) et
  `tests/integration/identity-migration.test.js` (PostgreSQL réel).
- Un e-mail inconnu et un mot de passe faux renvoient la même réponse : ne jamais
  introduire de message distinct, c'est une énumération de comptes.
- Une invitation en attente consomme son siège jusqu'à expiration
  (`countPendingInvitations`). `canAddSeat` dans `lib/identity/policy.js` lit
  `lib/billing/plans.js` : les sièges ne viennent jamais de la requête.
- `/compte` est privé : `robots: { index: false, follow: false }`, absent du
  sitemap, et `app/robots.js` garde `disallow: ["/api/"]` — ne pas élargir cette
  liste, trois tests l'encodent. La page est un îlot client (`app/account-console.js`)
  qui n'appelle que `/api/account/*` et ne stocke rien côté navigateur.
- Limitation de débit : `AUTH_RATE_LIMIT_MAX` (10) /
  `AUTH_RATE_LIMIT_WINDOW_SECONDS` (300), Upstash si configuré, repli mémoire
  sinon. Redis en panne ne doit jamais bloquer tout le monde.
- Pas encore fait, à ne pas annoncer : MFA, réinitialisation de mot de passe,
  e-mail d'invitation (la route renvoie `inviteUrl`), rapprochement avec la
  facturation (`accounts.plan` vaut `free` à l'inscription).

## Legal pages

- `app/(legal)/` returns 404 and the footer hides its links until all six
  `LEGAL_*` values are set. `npm run check:env` rejects a partial configuration.
- The text is standard French boilerplate; have a lawyer review it before selling.
- Never commit real identity data to `.env.example` or any tracked file.

## Billing

- Billing is off unless `BILLING_ENABLED=true` and the selected provider is fully
  configured plus a 32+ char `BILLING_COOKIE_SECRET`. `/pricing` explains the state;
  checkout returns `BILLING_NOT_CONFIGURED` until then.
- `BILLING_PROVIDER` selects `stripe` (default) or `polar`. Polar is the merchant of
  record for Algerian payouts; it uses `POLAR_ACCESS_TOKEN`, the default
  `POLAR_PRODUCT_PRO_<INTERVAL>` IDs, optional per-currency
  `POLAR_PRODUCT_PRO_<INTERVAL>_<CUR>` IDs and `POLAR_API_BASE`.
  `lib/billing/provider.js` dispatches checkout, return, status, activate and portal
  without changing the routes.
- Polar checkout redirects with `checkout_id`; Stripe uses `session_id`. Polar
  subscriptions return an ISO `current_period_end`; Stripe returns epoch seconds.
  Routes pass a normalized `periodEnd` to the lifecycle helper.
- `/api/billing/webhook` verifies Polar Standard Webhooks signatures
  (`webhook-id`, `webhook-timestamp`, `webhook-signature`) and needs
  `POLAR_WEBHOOK_SECRET`. It is an audit trail until accounts and a database exist.
- Stripe webhook coverage (see `docs/STRIPE-WEBHOOKS.md`): besides the
  subscription/invoice events, `checkout.session.expired`, `payment_intent.*` and
  `invoice.payment_action_required` map to distinct actions, and `charge.refunded`
  projects into `dahka_billing.refunds` (`db/migrations/0005_refunds.sql`,
  idempotent on `(provider, provider_charge_id)`, RLS enabled, service-only).
  `subscriptions.last_event_at` (migration `0006_subscription_event_order.sql`)
  makes subscription projections refuse an out-of-order event (`STALE_EVENT`).
  One-off orders are not implemented: do not claim a cart until `orders`/
  `payments` tables and a checkout flow exist.
- `/api/billing/invoices` is Stripe-only. For Polar, the UI sends users to the
  provider portal instead.
- A paid visitor must never meet a wall because the counter store is down. When
  `consumeUsage` returns `USAGE_STORE_UNAVAILABLE` (no Upstash, no database, or
  `PRO_QUOTA_FAIL_CLOSED=true`), the chat route enforces the **same plan limit**
  through the signed per-browser cookie and answers `200` with `X-Quota-Soft: 1`
  instead of `503`. The cap is then per-browser (clearing cookies resets it) and
  the Worker limiter stays the hard limit; a plan with no application cap
  (`Enterprise`) never touches the store at all. Never reintroduce the 503:
  it turned every paying customer into a refund request during a database outage.
- `BILLING_ENFORCEMENT=true` applies a soft per-browser free quota
  (`FREE_DAILY_MESSAGES`, default 5) and a server-side Pro cap
  (`PRO_DAILY_MESSAGES`, default 100) when Upstash is configured. It no longer
  requires `BILLING_COOKIE_SECRET`: without it the quota cookie uses a public
  fallback. Clearing cookies resets only the free quota; keep the Worker rate
  limiter as the hard limit.
- Entitlements are signed HttpOnly cookies (v1 and v2); the provider stays the
  source of truth through `/api/billing/status`. Never trust a client-provided plan.
- Plan features and limits live in `lib/billing/plans.js`. Entitlements carry them
  for convenience, but verification always re-derives them from the plan catalogue.
- Displayed prices are local price points in `lib/billing/pricing.js`, not live FX
  conversions. The charged amount comes from Stripe price IDs or Polar product IDs;
  add `STRIPE_PRICE_PRO_<INTERVAL>_<CUR>` or `POLAR_PRODUCT_PRO_<INTERVAL>_<CUR>` for
  each currency actually sold. Never invent a conversion or charge a local amount
  without a matching provider price.
- `BILLING_DEFAULT_COUNTRY` and `BILLING_DEFAULT_LOCALE` are applied by
  `resolvePricingContext` only when no platform country or `Accept-Language` is
  present. `BILLING_PRO_<INTERVAL>_AMOUNT` overrides the displayed amount only for
  the default currency; local-currency price points always win.
- Both providers receive `plan`, `interval`, `currency`, `country`, `product`,
  `locale` and UTM metadata at checkout. Keep the Stripe and Polar payloads aligned
  so revenue can be segmented by market and offer.
- Polar `subscription.canceled` does not revoke access: the customer may keep Pro
  until period end. Send winback only on `subscription.revoked`; Stripe winback and
  trial reminders depend on `customerId` being present in `mapStripeEvent`.
- `BILLING_TRIAL_DAYS` adds a provider trial. `BILLING_GRACE_DAYS` keeps `past_due`
  access alive after a failed payment; after the grace window the entitlement is free.
- `/api/billing/webhooks` verifies the Stripe HMAC signature and uses Upstash
  `SET NX EX` for idempotence. `/api/billing/webhook` verifies Polar Standard
  Webhooks signatures. When `ACCOUNTS_ENABLED=true` and `DATABASE_URL` are set,
  both persist the raw event to `dahka_billing.webhook_events` and project it into
  `customers` / `subscriptions` / `license_keys`. Projection is best effort: a
  database outage is logged and never turns a valid delivery into a retry loop.
  Neither route replaces `/status` as source of truth.
- `/api/billing/status` falls back to the durable subscription row when the
  provider cannot be reached, and only grants the plan carried by the signed
  cookie. Never grant a higher plan from the database. When rewriting that
  cookie, spread the verified payload first: rebuilding it field by field drops
  `v` and turns a v2 Business/Enterprise entitlement into a v1 cookie that only
  accepts Pro.
- Paid chat limits come from the entitlement plan: Pro stays overridable through
  `PRO_DAILY_MESSAGES`, Business uses its 500/day plan limit, and Enterprise has no
  application cap (`null`), leaving the Worker limiter as the only hard limit.
- `/api/billing/invoices` lists the customer's Stripe invoices and requires an active
  entitlement with a `customerId`.
- Pro access travels as a signed license key (`DAHKA-...`) tied to the subscription.
  Users paste it on another device; `/api/billing/activate` re-checks the provider
  before granting access. Treat the key as a bearer token and never post it publicly.
- `MANUAL_LICENSES=true` adds an offline key path for manual sales: the owner
  collects payment, runs `npm run license:issue`, and sends the key. Ed25519
  keys (`DAHKA2-...`) are verified with `MANUAL_LICENSE_PUBLIC_KEY`; the private
  key stays offline (`npm run license:keygen`). `npm run license:doctor --
--private-key <file>` checks that the private key matches the public key in
  the environment or `vercel.json`, and `license:issue` refuses to print a key
  that does not verify. HMAC keys (`DAHKA-...`) still use
  `BILLING_COOKIE_SECRET`. Both carry an expiry and never call the provider.
  They are not renewable, refundable or revocable individually; rotating the
  Ed25519 pair or the HMAC secret invalidates every matching key. See
  `docs/MANUAL-LICENSES.md`.
- Pro users manage or cancel through the provider portal (`/api/billing/portal`),
  which needs `customerId` in the entitlement. Enable the portal in the provider
  dashboard before launch.
- Stripe requires the merchant entity to be in a supported country; Algeria is not in
  Stripe's country list. Do not enable `BILLING_ENABLED` for production until the
  provider account country and tax settings are confirmed.
- The Pro daily cap (`PRO_DAILY_MESSAGES`) depends on Upstash; without it the Worker
  remains the hard limit. Do not market "unlimited" without a configured cap.
- International rollout, tax and MoR decisions are documented in
  `docs/MONETIZATION_INTERNATIONAL.md`; keep that file aligned with code changes.

## Accessibility

- `tests/e2e/web-vitals.spec.js` gates the Core Web Vitals budgets Google ranks
  on (`/`, `/pricing`, `/outils`, `/apps`, `/tva`, desktop and mobile): TTFB < 800 ms,
  LCP < 2500 ms, CLS < 0.1, measured with `PerformanceObserver` in a real browser.
  Lab numbers are not field data — the gate only stops a regression before it
  ships, and `app/web-vitals.js` still sends the real values to `/api/events`.
- `tests/e2e/a11y.spec.js` runs axe-core (WCAG 2.0/2.1/2.2 A+AA) on `/`,
  `/pricing`, `/outils`, `/tva`, `/apps` and `/services`, desktop and mobile, and
  fails only on `critical`/`serious` impacts. It is part of `npm run test:e2e`,
  so the CI `e2e` job is the accessibility gate.
- `localeButtonLabel` in `lib/i18n/locales.js` keeps a control's visible text
  inside its accessible name (WCAG 2.5.3). Both language switchers use it: the
  global shell and the pricing one. Never give a switcher button an `aria-label`
  that omits the badge it displays.
- Do not silence axe with `disableRules` or by ignoring `moderate` findings;
  fix the markup instead. `docs/ACCESSIBILITE.md` lists what only a human
  screen-reader test can prove.

## Testing

Tests mock `globalThis.fetch` and restore it in `afterEach`. Test real route code paths;
do not mock the route module itself. Agent tests inject a fake LLM client and use a
temporary project root; E2E tests intercept HTTP routes in the browser and run on
Desktop Chrome and Pixel 5. A fresh sandbox needs `npx playwright install chromium`
before `npx playwright test`; the suite starts its own `next start` on port 3100, so
build first and kill a leftover `next-server` before re-running.

`tests/integration/*.test.js` share one PostgreSQL database. Run them through
`npm run test:rls` (one worker): parallel files deadlock on DDL and row locks, and
that deadlock is a harness artifact, not a product defect. The CI coverage step
serializes with `--test-concurrency=1` for the same reason.

Open pull requests are triaged in `docs/PR-TRIAGE-2026-12-13.md`. Do not close or merge
a PR without the owner's explicit decision.

`format:check` is intentionally scoped to the new agent, AI Core, scripts, E2E and docs. Do not
reformat the whole repository in a repair PR.
