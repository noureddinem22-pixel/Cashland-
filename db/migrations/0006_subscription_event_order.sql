-- Monotonic guard against out-of-order webhook delivery. Stripe does not
-- guarantee ordering, so a subscription row records the provider event
-- timestamp it last applied and refuses an older one. Additive and idempotent.
alter table dahka_billing.subscriptions
  add column if not exists last_event_at timestamptz;
