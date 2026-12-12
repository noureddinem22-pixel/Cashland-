# Repository notes

## What this is

Next.js 15 App Router chatbot (French + Algerian Darija) that proxies chat to a
Cloudflare Worker which owns the model and rate limiting. No database, no auth.

## Commands

- `npm ci` — install from the committed lockfile.
- `npm test` — Node's built-in runner discovers `tests/*.test.js`.
- `npm run build` — production build (also type-checks).
- `npm run check` — tests + build.

## Conventions

- ESM everywhere: `package.json` has `"type": "module"`.
- Shared upstream settings live in `lib/config.js`; do not duplicate the worker URL.
- API routes stay thin: validate, map upstream errors to stable `code` values, and
  return `Cache-Control: no-store`.
- UI copy is French with proper accents. Keep the `noindex`/`robots.txt` posture.
- Never commit secrets; the worker URL is the only external dependency.

## Gotchas

- The chat route accepts at most 20 messages and forwards only the last 8. The client
  must filter out `error` bubbles and cap history before sending, otherwise a single
  failed turn would poison the conversation.
- `export const maxDuration = 30` on the chat route matches the 25s upstream timeout.
- Cross-origin POSTs are rejected by comparing `Origin` against `x-forwarded-host`/`Host`.
- Never send `cf-connecting-ip` to the worker: Cloudflare rejects client-set values with
  HTTP 403. Forward the verified client IP as `x-forwarded-for` instead.
- CI runs live worker smoke tests only on push/`workflow_dispatch`, never on PRs.

## Deployment

- Vercel project `dahka-chatbot-repaired` deploys production from `main`. Only the
  alias `dahka-chatbot-repaired.vercel.app` is public; per-deployment URLs require
  Vercel Authentication.
- `production-smoke.yml` runs a real chat round-trip after a successful production
  deployment. Unit tests mock `fetch`, so they cannot catch Worker edge behavior.
- Vercel can rate-limit deployments. `deploy-retry.yml` runs hourly while the latest
  production status is "rate limited". It calls `VERCEL_DEPLOY_HOOK_URL` when that
  secret exists, otherwise it pushes an empty commit. This is a stopgap: the real fix
  is disconnecting the unused `dahka-commerce-guardian-pilot` project so one push does
  not create two deployments.

## Billing

- Billing is off unless `BILLING_ENABLED=true` and Stripe price IDs plus a 32+ char
  `BILLING_COOKIE_SECRET` are configured. `/pricing` explains the state; checkout
  returns `BILLING_NOT_CONFIGURED` until then.
- `BILLING_ENFORCEMENT=true` adds a soft per-browser daily quota. Clearing cookies
  resets it, so keep the Worker rate limiter as the hard limit; add a server-side
  store before treating it as a hard paywall.
- Entitlements are signed HttpOnly cookies; Stripe stays the source of truth through
  `/api/billing/status`. Never trust a client-provided plan.
- Displayed prices are env values; the charged amount comes from the Stripe price
  IDs, so keep both in sync.
- Pro access travels as a signed license key (`DAHKA-...`) tied to the Stripe
  subscription. Users paste it on another device; `/api/billing/activate` re-checks
  Stripe before granting access. Treat the key as a bearer token and never post it
  publicly.
- Pro users manage or cancel through Stripe Billing Portal (`/api/billing/portal`),
  which needs `customerId` in the entitlement. Enable the portal in the Stripe
  dashboard before launch.

## Testing

Tests mock `globalThis.fetch` and restore it in `afterEach`. Test real route code paths;
do not mock the route module itself.
