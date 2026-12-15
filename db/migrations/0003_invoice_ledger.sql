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
