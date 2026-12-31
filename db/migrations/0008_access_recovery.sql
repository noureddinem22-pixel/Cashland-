-- Self-service access recovery. A buyer who clears cookies or switches device
-- used to lose access with no way back except contacting support, which is how
-- paying subscribers churn. A one-time link restores the provider entitlement.
-- Only the SHA-256 hash of the token is stored, so a database dump cannot be
-- replayed as a working link. Additive and idempotent; safe on an existing base.
create schema if not exists dahka_billing;

create table if not exists dahka_billing.recovery_tokens (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references dahka_billing.customers(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint recovery_tokens_hash_unique unique (token_hash)
);

create index if not exists recovery_tokens_customer_idx
  on dahka_billing.recovery_tokens (customer_id, created_at desc);

-- Service-only like the other billing tables: no RLS policies on purpose.
alter table dahka_billing.recovery_tokens enable row level security;

comment on table dahka_billing.recovery_tokens is
  'Single-use access recovery links. Only the SHA-256 hash of the token is stored.';
