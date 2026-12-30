# Revenue strategy — grounded in the code

This document proposes revenue levers that the repository can actually execute today,
ranked by speed to first revenue. It records what is **TESTED**, **PREPARED**,
**BLOCKED** or **UNKNOWN**. It contains no invented customers, prices or margins: every
number comes from the price book or from an explicit assumption passed to
`npm run revenue:model`.

## 0. What the product is (CONFIRMED)

A subscription chatbot (FR + Algerian Darija) with four plans in `lib/billing/plans.js`:

| Plan       | Price                      | Daily messages |     Seats | Path                   |
| ---------- | -------------------------- | -------------: | --------: | ---------------------- |
| Free       | 0                          |              5 |         1 | self-serve             |
| Pro        | €9.99/mo, €99/yr (17% off) |            100 |         1 | checkout or manual key |
| Business   | quote                      |            500 |         5 | contact sales          |
| Enterprise | quote                      |      unlimited | unlimited | contact sales          |

Prices are **local price points** in `lib/billing/pricing.js` (34 currencies), not FX
conversions. The annual plan is 10 months for 12 — the primary cash lever.

## 1. Lever #1 — sell Pro with a manual license NOW (TESTED)

This is the only revenue path that works **without** a payment provider. It was verified
end-to-end on 2026-12-16 with Ed25519 keys: issue → valid, expired rejected, tampered
rejected, activation and `/api/billing/status` grant Pro without a server secret.

Setup (owner, once):

```bash
npm run license:keygen                       # keep .secrets/manual-license-private.key offline
# put the printed public key in vercel.json as MANUAL_LICENSE_PUBLIC_KEY
npm run license:doctor -- --private-key .secrets/manual-license-private.key  # Pair: MATCH
MANUAL_LICENSES=true
BILLING_ENFORCEMENT=true                     # soft free quota + upgrade prompt
BILLING_SALES_EMAIL=sales@<domain>           # optional: falls back to LEGAL_CONTACT_EMAIL
```

`BILLING_SALES_EMAIL` is optional: when it is empty, `lib/billing/config.js` reuses
`LEGAL_CONTACT_EMAIL`, which is already mandatory. Setting the six legal values is
therefore enough to turn the Pro "Commander une licence" button and the
Business/Enterprise cards into working `mailto:` actions.

Sell:

```bash
# after collecting payment (bank transfer, mobile money, PayPal, etc.)
npm run license:doctor -- --private-key .secrets/manual-license-private.key
npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 365
# send the printed DAHKA2-… key and the /pricing#license link
```

`license:issue` refuses to print an Ed25519 key that does not verify against
`MANUAL_LICENSE_PUBLIC_KEY`, so a paid customer cannot receive a key the site
rejects.

Channel: e-mail alone loses buyers on mobile, where a `mailto:` silently does
nothing when no mail client is configured. Set `BILLING_WHATSAPP_NUMBER` (country
code, digits only) and the Pro, Business, Enterprise and `/services` CTAs add a
`wa.me` button that opens the conversation with the order text already written.
WhatsApp is the dominant business channel in Algeria and common in France, so it
is the cheapest conversion gain available without a payment provider. Every click
emits `order_intent` with `channel: whatsapp`, next to `mailto`, `gmail` and
`copy`, so the owner can compare channels instead of guessing.

Why it matters: it turns the product into revenue today, validates willingness to pay,
and needs no Stripe/Polar account and no shared server secret. Limits: manual keys are
not individually revocable, not renewable, and rotating the Ed25519 pair invalidates them
(see `docs/MANUAL-LICENSES.md`). `BILLING_COOKIE_SECRET` remains optional: the free
quota runs with a public fallback cookie, and the secret only makes that cookie
tamper-resistant. The Pro daily cap still needs Upstash; the Worker limiter is always the
hard limit.

État production au 2026-12-16 : le CTA `mailto:` Pro/Business/Enterprise et
`/services` est en ligne, le quota gratuit renvoie `QUOTA_EXCEEDED` au 6e message,
et la relance Pro s'affiche après 3 messages. Restent l'identité légale, la clé
privée Ed25519 et le paiement en ligne.

## 2. Lever #2 — open online checkout via Polar (PREPARED → BLOCKED on account)

Stripe cannot onboard an Algerian entity. Polar is the merchant of record and handles VAT
and disputes. The code already dispatches Stripe/Polar behind `lib/billing/provider.js`.

To activate:

```bash
BILLING_ENABLED=true
BILLING_PROVIDER=polar
POLAR_ACCESS_TOKEN=...
POLAR_PRODUCT_PRO_MONTHLY=<id>
POLAR_PRODUCT_PRO_YEARLY=<id>
POLAR_WEBHOOK_SECRET=whsec_...
SITE_URL=https://<https-domain>
npm run billing:preflight -- --check-provider   # sandbox first
```

Blocker: a Polar account and product IDs (owner). See `docs/BILLING-LAUNCH-CHECKLIST.md`.

## 3. Lever #3 — annual prepay (PREPARED, already in the UI)

The annual CTA is already primary and shows a computed 17% saving (`annualSavingPercent`).
Annual prepay improves cash flow and cuts churn. No code change needed; it activates with
the checkout path. In manual mode, default the Pro order form to **yearly** (already the
default) and offer a yearly-only "founding member" price point if early cash matters.

## 4. Lever #4 — B2B: Business / Enterprise (TESTED for manual keys, BLOCKED on legal)

Both plans are `contactSales`, so they have no price in the book and no checkout. They
_can_ be sold today as negotiated manual licenses: `npm run license:issue -- --plan
business --days 365` was verified on 2026-12-16 to issue a key that grants 500 messages
per day and 5 seats, and `--plan enterprise` to grant uncapped limits. The amount is
negotiated per client (`--invoice --amount <cents> --email <buyer>` records it in the
ledger when `DATABASE_URL` is set), so no price-book entry is needed.

Lead capture still needs `LEGAL_*` + `LEADS_WEBHOOK_URL`; without them the card falls
back to a `mailto:` when `BILLING_SALES_EMAIL` is set. Do not advertise API/SSO/team
seats that are not implemented: `api` and `sso` are `false` in every plan since
2026-12-16, and `tests/billing-plans.test.js` fails if a plan promises them again.

## 4b. Lever #0 — services, the highest ticket the code can sell (PREPARED)

`lib/services/offers.js` prices four one-off or recurring services: diagnostic €49,
automation €149, website €490, maintenance €49/month. `/services` collects quote requests
through `/api/leads` with `plan=service` and a validated offer.

Why it ranks first: one €490 website sale equals 49 Pro-months (about four years of one
Pro subscriber), and a €49/month maintenance contract is 5x the Pro ARPU. A €9.99
subscription needs 7 paying subscribers just to cover €50 of fixed cost; services need
one client. The code path is complete; the only missing input is the legal identity plus
a leads webhook (or a sales e-mail for the `mailto:` fallback).

## 5. Lever #5 — affiliate / catalogue revenue (BLOCKED on feed + partners)

`/produits` and `/api/catalog` are fail-closed: without `CLIC_DINO_FEED_URL` they return
`{configured:false}` and no network call. Affiliate links are only built for allowlisted
HTTPS hosts. Clic Dino returned HTTP 402 on 2026-12-15.

Blocker: a live feed/API and a signed affiliate programme (owner). Until then, this lever
earns nothing and must not be marketed.

## 6. Unit economics — run it, don't guess

`npm run revenue:model` reads the real price book. Example with explicit assumptions
(cost €1.50/user/month, €50/month fixed, 50% annual share):

```
Monthly 9,99 € · Yearly 99,00 € · annual discount 17%
Effective monthly revenue: 9,12 €
Contribution: 7,62 € · margin 84%
Break-even at 50,00 € fixed: 7 subscribers
100 subs -> MRR 912 € · ARR 10 944 €
1 000 subs -> MRR 9 120 € · ARR 109 440 €
10 000 subs -> MRR 91 200 € · ARR 1 094 400 €
```

These are scenarios from inputs, **not** measured revenue. Set `--cost` to your real
inference+infra cost per Pro user; without it the model warns that margin is shown as
100%. Recompute per market: the DZD and XOF price points have very different absolute
margins than EUR.

## 7. Retention and dunning (PREPARED)

`lib/email/messages.js` has FR/EN/AR templates for welcome, `payment_failed`,
`trial_ending` and `winback`. Enable with `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL`,
`EMAIL_FROM`. `BILLING_GRACE_DAYS` keeps `past_due` access alive briefly. Retention
directly protects MRR; it is cheap to turn on once checkout exists.

## 8. Priority table

Start here: `npm run revenue:readiness` audits the whole stack (payment paths, legal,
international coverage, retention, B2B, affiliate) and prints the fastest path to the
first euro from the current environment.

| #   | Lever                            | Impact                | Effort | Status       | Dependency                        |
| --- | -------------------------------- | --------------------- | ------ | ------------ | --------------------------------- |
| 0   | Services quote (€49–490, €49/mo) | Highest cash per sale | Low    | **PREPARED** | `LEGAL_*` + leads or sales e-mail |
| 1   | Business/Enterprise manual key   | High ARPU, recurring  | Low    | **TESTED**   | sales e-mail                      |
| 2   | Manual Pro licenses              | First revenue         | Low    | **TESTED**   | Ed25519 public key + sales e-mail |
| 3   | Polar online checkout            | Scale                 | Medium | **PREPARED** | Polar account                     |
| 4   | Annual prepay                    | Cash + churn          | None   | **TESTED**   | manual order or checkout          |
| 5   | Dunning / winback                | Protects MRR          | Low    | **PREPARED** | email webhook                     |
| 6   | Affiliate catalogue              | New stream            | High   | **BLOCKED**  | feed + partner                    |

Ordered by cash per hour of owner effort, not by ARR potential: a single €490 project
covers the €50 fixed cost for ten months, while Pro needs 7 subscribers to break even.

## 8b. Measurement and provider setup added in this cycle

- `npm run billing:rollout -- --provider stripe|polar --apply` creates one price
  or product per price-book currency and interval from the same price book (no
  FX), so lever #3 no longer needs hand-created prices.
- `charge.refunded` is persisted in `dahka_billing.refunds`, so refunds are
  visible instead of silently reducing nothing.
- `GET /api/finance/summary` and `npm run finance:report` read the ledger and
  print revenue, refunds and subscription counts per currency. They report
  `proven: false` while the ledger is empty; they never estimate.
- These are measurement and setup tools. They do not change any status above:
  levers still need the owner dependencies listed in the table.

## 9. Guardrails (do not break)

- Never market "unlimited", API, SSO or team seats before they exist.
- Never charge a local amount without a matching provider price.
- Never invent a customer, sale, commission or margin.
- Sandbox only until the legal identity and tax review are done.
