# Stripe webhooks, idempotence and refunds

Route: `POST /api/billing/webhooks` (Stripe) and `POST /api/billing/webhook`
(Polar). Both are thin wrappers around tested modules.

## Signature and size

- Stripe: `stripe-signature` HMAC verified by `verifyStripeSignature`
  (`lib/billing/webhooks.js`) with a 300 s tolerance and `timingSafeEqual`.
- Polar: Standard Webhooks signature (`webhook-id`/`-timestamp`/`-signature`).
- Body is capped at 64 KiB; oversized bodies return `413` before parsing.
- A bad signature returns `400 INVALID_SIGNATURE` and never reaches projection.

## Event coverage

Mapped in `mapStripeEvent` (`lib/billing/webhooks.js`):

| Stripe event                            | Action                    | Projected                       |
| --------------------------------------- | ------------------------- | ------------------------------- |
| `checkout.session.completed`            | `checkout_completed`      | customer                        |
| `checkout.session.expired`              | `checkout_expired`        | audit only                      |
| `customer.subscription.created/updated` | `subscription_updated`    | customer, subscription          |
| `customer.subscription.deleted`         | `subscription_deleted`    | customer, subscription          |
| `customer.subscription.paused`          | `subscription_paused`     | customer, subscription          |
| `invoice.paid`                          | `invoice_paid`            | customer, subscription, invoice |
| `invoice.payment_failed`                | `payment_failed`          | customer, subscription, invoice |
| `invoice.payment_action_required`       | `payment_action_required` | audit only                      |
| `payment_intent.succeeded`              | `payment_succeeded`       | audit only                      |
| `payment_intent.payment_failed`         | `payment_intent_failed`   | audit only                      |
| `charge.refunded`                       | `charge_refunded`         | customer, refund                |
| `customer.subscription.trial_will_end`  | `trial_will_end`          | audit only                      |

Unknown types map to `ignored` and are acknowledged `200` so Stripe stops
retrying. A success redirect never grants access: only `/api/billing/status` and
the signed entitlement/license cookie do.

## Idempotence

- Raw event persisted in `dahka_billing.webhook_events` keyed by event id
  (duplicate delivery returns `202 { duplicate: true }`).
- Upstash `SET NX EX` claim when configured; degradation is logged, not fatal.
- Refunds are idempotent on `(provider, provider_charge_id)`: a replay or a
  second partial refund updates the row with `greatest(amount_refunded)`.

## Refund ledger

`db/migrations/0005_refunds.sql` adds `dahka_billing.refunds` (RLS enabled, no
policies: service-only). `repository.recordRefund` upserts; `projectStripeRefund`
projects `charge.refunded`. Amounts stay in the provider's minor unit and the
provider currency; no conversion is performed.

## Out-of-order events

Stripe does not guarantee delivery order. `dahka_billing.subscriptions` stores
`last_event_at` (the provider event `created` timestamp, migration
`0006_subscription_event_order.sql`) and both `upsertSubscription` and
`updateSubscriptionStatus` refuse an event older than the stored one. A stale
subscription event returns `STALE_EVENT` from the projection instead of
overwriting newer state. An invoice is still recorded even when its subscription
update is stale, because the ledger is append-only and the invoice itself is real.

## Limits

- One-off orders (`orders`, `order_items`, `payments`) are not implemented: the
  product sells subscriptions and manual licences. Do not claim a one-off cart
  until those tables and a checkout flow exist.
- Refund reconciliation reads Stripe's cumulative `amount_refunded`; per-refund
  line items are not stored.
