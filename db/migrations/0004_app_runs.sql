-- Application run history. Additive; apply after 0001.
-- Runs are written by a trusted server that has already resolved the tenant
-- from an authenticated membership. The tenant id never comes from the browser.

create table if not exists dahka.app_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references dahka.tenants(id),
  app_slug text not null,
  app_version text not null default '1',
  actor_subject text not null,
  status text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error_code text,
  duration_ms integer,
  request_id text,
  created_at timestamptz not null default now(),
  constraint app_runs_status_check check (status in ('succeeded','failed')),
  constraint app_runs_input_object check (jsonb_typeof(input)='object'),
  constraint app_runs_output_object check (output is null or jsonb_typeof(output)='object'),
  constraint app_runs_duration_check
    check (duration_ms is null or (duration_ms >= 0 and duration_ms <= 600000)),
  constraint app_runs_slug_check check (app_slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  unique (tenant_id, id)
);

create index if not exists app_runs_tenant_created_idx
  on dahka.app_runs (tenant_id, created_at desc);

create index if not exists app_runs_tenant_app_created_idx
  on dahka.app_runs (tenant_id, app_slug, created_at desc);

alter table dahka.app_runs enable row level security;
alter table dahka.app_runs force row level security;

drop policy if exists app_run_isolation on dahka.app_runs;
create policy app_run_isolation on dahka.app_runs
using (tenant_id=dahka.current_tenant_id())
with check (tenant_id=dahka.current_tenant_id());

insert into dahka.schema_migrations(version,checksum)
values ('0004_app_runs','sha256:app-runs-v1')
on conflict (version) do nothing;
