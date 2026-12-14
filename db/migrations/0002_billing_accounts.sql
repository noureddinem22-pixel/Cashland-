-- Durable billing state, used as a fallback once the entitlement cookie or the
-- license key is not available. Additive and safe to apply to an existing database.
create schema if not exists dahka_billing;

-- The Next.js server connects as the schema owner and bypasses RLS. Every other
-- role is denied by default: no policies are defined below on purpose.
revoke all on schema dahka_billing from public;

create table if not exists dahka_billing.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  provider text not null,
  provider_customer_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_provider_customer_unique unique (provider, provider_customer_id)
);

create unique index if not exists customers_provider_email_unique
  on dahka_billing.customers (provider, lower(email));

create table if not exists dahka_billing.subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references dahka_billing.customers(id) on delete cascade,
  provider text not null,
  provider_subscription_id text not null,
  status text not null,
  price_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now(),
  constraint subscriptions_provider_subscription_unique unique (provider, provider_subscription_id)
);

create index if not exists subscriptions_customer_idx
  on dahka_billing.subscriptions (customer_id);

create table if not exists dahka_billing.license_keys (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references dahka_billing.customers(id) on delete cascade,
  provider text not null,
  provider_key_id text not null,
  key_prefix text,
  status text not null default 'granted',
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint license_keys_provider_key_unique unique (provider, provider_key_id)
);

create index if not exists license_keys_customer_idx
  on dahka_billing.license_keys (customer_id);

create table if not exists dahka_billing.webhook_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  payload jsonb not null
);

create index if not exists webhook_events_received_idx
  on dahka_billing.webhook_events (received_at desc);

alter table dahka_billing.customers enable row level security;
alter table dahka_billing.subscriptions enable row level security;
alter table dahka_billing.license_keys enable row level security;
alter table dahka_billing.webhook_events enable row level security;

comment on table dahka_billing.webhook_events is
  'Raw provider events, keyed by webhook-id. Replayable source for projections.';
comment on schema dahka_billing is
  'Billing state. Service-only: no RLS policies, public role revoked.';
