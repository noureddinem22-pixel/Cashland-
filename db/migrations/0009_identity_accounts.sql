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
