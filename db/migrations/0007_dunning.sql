-- Dunning cooldown for past_due subscriptions. A reminder is only sent when
-- last_dunning_at is null or older than the cooldown, so a daily cron cannot
-- spam a customer. Additive and idempotent.
alter table dahka_billing.subscriptions
  add column if not exists last_dunning_at timestamptz;

create index if not exists subscriptions_past_due_dunning_idx
  on dahka_billing.subscriptions (status, last_dunning_at);
