-- DAHKA AI Core tenant runtime schema
-- Apply only to the dedicated Preview database branch first.
-- App transactions must SET LOCAL dahka.tenant_id = '<verified UUID>' before tenant-scoped queries.
-- The application must derive tenant_id from authenticated server-side membership, never from client input.

BEGIN;

CREATE SCHEMA IF NOT EXISTS dahka;

CREATE TABLE IF NOT EXISTS dahka.schema_migrations (
  version text PRIMARY KEY,
  checksum text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dahka.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dahka.tenant_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  user_subject text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','admin','operator','viewer')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id,user_subject)
);

CREATE TABLE IF NOT EXISTS dahka.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  slug text NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived','blocked')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id,slug),
  UNIQUE (tenant_id,id)
);

CREATE TABLE IF NOT EXISTS dahka.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  project_id uuid,
  task_type text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
  priority smallint NOT NULL DEFAULT 100 CHECK (priority BETWEEN 0 AND 1000),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload)='object'),
  result jsonb CHECK (result IS NULL OR jsonb_typeof(result)='object'),
  idempotency_key text,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 2 CHECK (max_attempts BETWEEN 1 AND 10),
  available_at timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  FOREIGN KEY (tenant_id,project_id) REFERENCES dahka.projects(tenant_id,id),
  UNIQUE (tenant_id,id),
  UNIQUE (tenant_id,idempotency_key)
);

CREATE TABLE IF NOT EXISTS dahka.approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  task_id uuid,
  action_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired','cancelled')),
  requested_by text NOT NULL,
  decided_by text,
  reason text,
  request_payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(request_payload)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  FOREIGN KEY (tenant_id, task_id) REFERENCES dahka.tasks(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS dahka.agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  task_id uuid,
  agent_id text NOT NULL,
  agent_version text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
  permission_level text NOT NULL DEFAULT 'read' CHECK (permission_level IN ('read','write','sensitive')),
  input jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(input)='object'),
  output jsonb CHECK (output IS NULL OR jsonb_typeof(output)='object'),
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, task_id) REFERENCES dahka.tasks(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS dahka.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  actor_subject text,
  event_type text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  request_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tasks_queue_idx ON dahka.tasks(status,available_at,priority,created_at);
CREATE INDEX IF NOT EXISTS tasks_tenant_project_idx ON dahka.tasks(tenant_id,project_id,created_at DESC);
CREATE INDEX IF NOT EXISTS approvals_pending_idx ON dahka.approvals(tenant_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS agent_runs_task_idx ON dahka.agent_runs(tenant_id,task_id,created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_tenant_created_idx ON dahka.audit_events(tenant_id,created_at DESC);

CREATE OR REPLACE FUNCTION dahka.current_tenant_id()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT NULLIF(current_setting('dahka.tenant_id', true),'')::uuid $$;

CREATE OR REPLACE FUNCTION dahka.prevent_audit_mutation()
RETURNS trigger LANGUAGE plpgsql
AS $$ BEGIN RAISE EXCEPTION 'audit_events is append-only'; END $$;

DROP TRIGGER IF EXISTS audit_events_immutable ON dahka.audit_events;
CREATE TRIGGER audit_events_immutable
BEFORE UPDATE OR DELETE ON dahka.audit_events
FOR EACH ROW EXECUTE FUNCTION dahka.prevent_audit_mutation();

ALTER TABLE dahka.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.tenants FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.tenant_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.projects FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.tasks FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.approvals FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.agent_runs FORCE ROW LEVEL SECURITY;
ALTER TABLE dahka.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE dahka.audit_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation ON dahka.tenants;
CREATE POLICY tenant_isolation ON dahka.tenants
USING (id=dahka.current_tenant_id())
WITH CHECK (id=dahka.current_tenant_id());

DROP POLICY IF EXISTS membership_isolation ON dahka.tenant_memberships;
CREATE POLICY membership_isolation ON dahka.tenant_memberships
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

DROP POLICY IF EXISTS project_isolation ON dahka.projects;
CREATE POLICY project_isolation ON dahka.projects
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

DROP POLICY IF EXISTS task_isolation ON dahka.tasks;
CREATE POLICY task_isolation ON dahka.tasks
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

DROP POLICY IF EXISTS approval_isolation ON dahka.approvals;
CREATE POLICY approval_isolation ON dahka.approvals
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

DROP POLICY IF EXISTS agent_run_isolation ON dahka.agent_runs;
CREATE POLICY agent_run_isolation ON dahka.agent_runs
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

DROP POLICY IF EXISTS audit_isolation ON dahka.audit_events;
CREATE POLICY audit_isolation ON dahka.audit_events
USING (tenant_id=dahka.current_tenant_id())
WITH CHECK (tenant_id=dahka.current_tenant_id());

INSERT INTO dahka.schema_migrations(version,checksum)
VALUES ('0001_ai_core_tenant_runtime','sha256:da4c9f1d-schema-v1')
ON CONFLICT (version) DO NOTHING;

COMMIT;
