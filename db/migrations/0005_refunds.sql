-- Refund ledger. Stripe `charge.refunded` events project here so the finance
-- view can report refunded amounts without inventing numbers. One row per
-- charge: `amount_refunded` is Stripe's cumulative figure, so a partial refund
-- followed by another refund updates the same row instead of duplicating it.
-- Additive and idempotent; safe to apply to an existing database.
create schema if not exists dahka_billing;

create table if not exists dahka_billing.refunds (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_charge_id text not null,
  provider_refund_id text,
  customer_id uuid references dahka_billing.customers(id) on delete set null,
  amount integer not null check (amount >= 0),
  amount_refunded integer not null check (amount_refunded >= 0),
  currency text,
  full_refund boolean not null default false,
  provider_created_at timestamptz,
  recorded_at timestamptz not null default now(),
  constraint refunds_provider_charge_unique unique (provider, provider_charge_id)
);

create index if not exists refunds_customer_idx
  on dahka_billing.refunds (customer_id);

create index if not exists refunds_recorded_idx
  on dahka_billing.refunds (recorded_at);

-- Service-only like the other billing tables: no RLS policies on purpose.
alter table dahka_billing.refunds enable row level security;
