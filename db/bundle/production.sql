-- DAHKA — bundle de migrations, généré par `npm run db:bundle`.
-- À coller dans l'éditeur SQL Supabase, puis « Run ». Chaque migration est
-- idempotente : le bundle peut être exécuté deux fois sans erreur.
-- 9 migration(s) : 0002_billing_accounts.sql, 0003_invoice_ledger.sql, 0005_refunds.sql, 0006_subscription_event_order.sql, 0007_dunning.sql, 0008_access_recovery.sql, 0009_identity_accounts.sql, 0011_funnel_daily_counters.sql, 0012_counter_store.sql

create table if not exists public.dahka_migration_state (
  name text primary key,
  applied_at timestamptz not null default now()
);

-- >>> 0002_billing_accounts.sql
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
insert into public.dahka_migration_state (name) values ('0002_billing_accounts.sql') on conflict (name) do nothing;

-- >>> 0003_invoice_ledger.sql
-- Append-only local invoice ledger. Additive and safe to apply to an existing
-- database. Apply to an isolated Preview or CI database first, never straight to
-- production without a backup.
create schema if not exists dahka_billing;

create table if not exists dahka_billing.invoice_counters (
  fiscal_year integer primary key,
  next_sequence integer not null default 1,
  constraint invoice_counters_sequence_positive check (next_sequence >= 1)
);

create table if not exists dahka_billing.invoice_ledger (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_invoice_id text not null,
  customer_id uuid references dahka_billing.customers(id) on delete set null,
  invoice_number text not null,
  fiscal_year integer not null,
  sequence integer not null,
  status text not null,
  currency text,
  amount_paid integer,
  amount_due integer,
  provider_period_end timestamptz,
  issued_at timestamptz not null default now(),
  recorded_at timestamptz not null default now(),
  constraint invoice_ledger_provider_unique unique (provider, provider_invoice_id),
  constraint invoice_ledger_number_unique unique (invoice_number),
  constraint invoice_ledger_year_sequence_unique unique (fiscal_year, sequence),
  constraint invoice_ledger_sequence_positive check (sequence >= 1)
);

create index if not exists invoice_ledger_customer_idx
  on dahka_billing.invoice_ledger (customer_id);

create index if not exists invoice_ledger_issued_idx
  on dahka_billing.invoice_ledger (issued_at desc);

alter table dahka_billing.invoice_counters enable row level security;
alter table dahka_billing.invoice_ledger enable row level security;

-- A fiscal number must never be reused or rewritten. The trigger blocks updates
-- and deletes for every role, including the schema owner.
create or replace function dahka_billing.reject_invoice_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'invoice_ledger is append-only';
end;
$$;

drop trigger if exists invoice_ledger_append_only
  on dahka_billing.invoice_ledger;
create trigger invoice_ledger_append_only
  before update or delete on dahka_billing.invoice_ledger
  for each row execute function dahka_billing.reject_invoice_mutation();

comment on table dahka_billing.invoice_ledger is
  'Append-only archive of provider invoices with a gap-free yearly number.';
comment on table dahka_billing.invoice_counters is
  'Per-year counter. Allocation and ledger insert share one transaction.';
insert into public.dahka_migration_state (name) values ('0003_invoice_ledger.sql') on conflict (name) do nothing;

-- >>> 0005_refunds.sql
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
insert into public.dahka_migration_state (name) values ('0005_refunds.sql') on conflict (name) do nothing;

-- >>> 0006_subscription_event_order.sql
-- Monotonic guard against out-of-order webhook delivery. Stripe does not
-- guarantee ordering, so a subscription row records the provider event
-- timestamp it last applied and refuses an older one. Additive and idempotent.
alter table dahka_billing.subscriptions
  add column if not exists last_event_at timestamptz;
insert into public.dahka_migration_state (name) values ('0006_subscription_event_order.sql') on conflict (name) do nothing;

-- >>> 0007_dunning.sql
-- Dunning cooldown for past_due subscriptions. A reminder is only sent when
-- last_dunning_at is null or older than the cooldown, so a daily cron cannot
-- spam a customer. Additive and idempotent.
alter table dahka_billing.subscriptions
  add column if not exists last_dunning_at timestamptz;

create index if not exists subscriptions_past_due_dunning_idx
  on dahka_billing.subscriptions (status, last_dunning_at);
insert into public.dahka_migration_state (name) values ('0007_dunning.sql') on conflict (name) do nothing;

-- >>> 0008_access_recovery.sql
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
insert into public.dahka_migration_state (name) values ('0008_access_recovery.sql') on conflict (name) do nothing;

-- >>> 0009_identity_accounts.sql
-- DAHKA OS identity. Until now the product had no user at all: a browser cookie
-- was the whole account, so a seat, an API key or a team could not exist.
-- Additive and idempotent; safe on an existing base.
create schema if not exists dahka_identity;

-- One account per signup. `plan` mirrors the billing plan; reconciliation with
-- a provider customer is a later step, so both columns stay nullable.
create table if not exists dahka_identity.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  plan text not null default 'free',
  provider text,
  provider_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounts_plan_check check (plan in ('free', 'pro', 'business', 'enterprise')),
  constraint accounts_provider_customer_unique unique (provider, provider_customer_id)
);

create table if not exists dahka_identity.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  display_name text not null default '',
  status text not null default 'active',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_email_unique unique (email),
  constraint users_status_check check (status in ('active', 'disabled')),
  constraint users_email_lowercase check (email = lower(email))
);

create table if not exists dahka_identity.members (
  account_id uuid not null references dahka_identity.accounts(id) on delete cascade,
  user_id uuid not null references dahka_identity.users(id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (account_id, user_id),
  constraint members_role_check check (role in ('owner', 'member'))
);

create index if not exists members_user_idx on dahka_identity.members (user_id);

-- Only the SHA-256 digest is stored: a database dump cannot be replayed.
create table if not exists dahka_identity.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references dahka_identity.users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  constraint sessions_token_hash_unique unique (token_hash)
);

create index if not exists sessions_user_idx
  on dahka_identity.sessions (user_id, created_at desc);

create table if not exists dahka_identity.api_keys (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references dahka_identity.accounts(id) on delete cascade,
  created_by uuid references dahka_identity.users(id) on delete set null,
  name text not null default '',
  prefix text not null,
  key_hash text not null,
  last4 text not null default '',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint api_keys_prefix_unique unique (prefix)
);

create index if not exists api_keys_account_idx
  on dahka_identity.api_keys (account_id, created_at desc);

create table if not exists dahka_identity.invitations (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references dahka_identity.accounts(id) on delete cascade,
  email text not null,
  role text not null default 'member',
  token_hash text not null,
  invited_by uuid references dahka_identity.users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint invitations_token_hash_unique unique (token_hash),
  constraint invitations_role_check check (role in ('owner', 'member'))
);

create index if not exists invitations_account_idx
  on dahka_identity.invitations (account_id, created_at desc);

-- Service-only like the billing tables: no RLS policy is defined on purpose,
-- only the schema owner reads these rows. Never expose them through a
-- client-facing key.
alter table dahka_identity.accounts enable row level security;
alter table dahka_identity.users enable row level security;
alter table dahka_identity.members enable row level security;
alter table dahka_identity.sessions enable row level security;
alter table dahka_identity.api_keys enable row level security;
alter table dahka_identity.invitations enable row level security;

comment on table dahka_identity.users is
  'DAHKA OS accounts. Password hashes are scrypt, self-describing (scrypt$N$r$p$salt$hash).';
comment on table dahka_identity.sessions is
  'Browser sessions. Only the SHA-256 digest of the token is stored.';
comment on table dahka_identity.api_keys is
  'Server-to-server API keys. Only the SHA-256 digest is stored; the clear prefix allows lookup.';
comment on table dahka_identity.invitations is
  'Single-use seat invitations. Only the SHA-256 digest of the token is stored.';
insert into public.dahka_migration_state (name) values ('0009_identity_accounts.sql') on conflict (name) do nothing;

-- >>> 0011_funnel_daily_counters.sql
-- Les compteurs de tunnel vivaient jusqu'ici uniquement dans une création à
-- l'exécution (`ensureSchema` dans lib/funnel.js). Un rôle qui peut lire et
-- écrire les compteurs mais pas créer de table rendait alors la mesure
-- illisible sans explication. La DDL a donc sa migration ; la création à
-- l'exécution reste en repli pour une base neuve.
--
-- Additif et idempotent. Aucune policy RLS : seul le rôle serveur lit et écrit.
create table if not exists funnel_daily_counters (
  day date not null,
  event text not null,
  total bigint not null default 0,
  primary key (day, event)
);

create index if not exists funnel_daily_counters_day_idx
  on funnel_daily_counters (day);

comment on table funnel_daily_counters is
  'Compteurs agrégés par jour et par événement allowlisté (lib/funnel.js). Aucune donnée personnelle : un jour, un nom, un total.';
insert into public.dahka_migration_state (name) values ('0011_funnel_daily_counters.sql') on conflict (name) do nothing;

-- >>> 0012_counter_store.sql
-- Fixed-window counters for the quotas that are sold: Pro fair use, monthly API
-- metering. Upstash Redis stays the preferred backend; this table is the fallback
-- that makes the caps true on a deployment that only has PostgreSQL.
CREATE SCHEMA IF NOT EXISTS dahka_ops;

CREATE TABLE IF NOT EXISTS dahka_ops.counters (
  key TEXT PRIMARY KEY,
  value BIGINT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dahka_ops_counters_expires_at
  ON dahka_ops.counters (expires_at);

ALTER TABLE dahka_ops.counters ENABLE ROW LEVEL SECURITY;
insert into public.dahka_migration_state (name) values ('0012_counter_store.sql') on conflict (name) do nothing;

