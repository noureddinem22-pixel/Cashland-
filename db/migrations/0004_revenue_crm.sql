-- Tenant-isolated commercial CRM. Apply to a dedicated Preview database first.
BEGIN;

CREATE SCHEMA IF NOT EXISTS dahka_crm;
REVOKE ALL ON SCHEMA dahka_crm FROM PUBLIC;

CREATE TABLE IF NOT EXISTS dahka_crm.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 160),
  website text,
  sector text,
  public_phone text,
  public_email text,
  address text,
  source_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS crm_companies_name_unique
  ON dahka_crm.companies (tenant_id, (lower(name)));

CREATE TABLE IF NOT EXISTS dahka_crm.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  company_id uuid NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 180),
  stage text NOT NULL DEFAULT 'research'
    CHECK (stage IN ('research','new','qualified','meeting','proposal','won','lost')),
  source text NOT NULL DEFAULT 'manual',
  source_url text,
  estimated_value_minor bigint CHECK (estimated_value_minor IS NULL OR estimated_value_minor >= 0),
  currency char(3) NOT NULL DEFAULT 'EUR',
  consent_status text NOT NULL DEFAULT 'unknown'
    CHECK (consent_status IN ('unknown','granted','withdrawn')),
  outreach_basis text,
  contact_allowed boolean NOT NULL DEFAULT false,
  next_action text,
  next_action_at timestamptz,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,company_id) REFERENCES dahka_crm.companies(tenant_id,id),
  UNIQUE (tenant_id,id)
);

CREATE TABLE IF NOT EXISTS dahka_crm.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  lead_id uuid NOT NULL,
  name text NOT NULL,
  stage text NOT NULL DEFAULT 'qualified'
    CHECK (stage IN ('qualified','proposal','negotiation','won','lost')),
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  currency char(3) NOT NULL DEFAULT 'EUR',
  probability integer NOT NULL DEFAULT 0 CHECK (probability BETWEEN 0 AND 100),
  expected_close_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,lead_id) REFERENCES dahka_crm.leads(tenant_id,id),
  UNIQUE (tenant_id,id)
);

CREATE TABLE IF NOT EXISTS dahka_crm.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  lead_id uuid NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('note','call','meeting','email','proposal','stage_change')),
  summary text NOT NULL CHECK (length(trim(summary)) BETWEEN 1 AND 2000),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,lead_id) REFERENCES dahka_crm.leads(tenant_id,id)
);

CREATE TABLE IF NOT EXISTS dahka_crm.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES dahka.tenants(id),
  actor_subject text NOT NULL,
  event_type text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  request_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_leads_pipeline_idx
  ON dahka_crm.leads (tenant_id,stage,created_at DESC);
CREATE INDEX IF NOT EXISTS crm_leads_next_action_idx
  ON dahka_crm.leads (tenant_id,next_action_at)
  WHERE next_action_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS crm_opportunities_pipeline_idx
  ON dahka_crm.opportunities (tenant_id,stage,expected_close_date);
CREATE INDEX IF NOT EXISTS crm_activities_lead_idx
  ON dahka_crm.activities (tenant_id,lead_id,occurred_at DESC);
CREATE INDEX IF NOT EXISTS crm_audit_tenant_idx
  ON dahka_crm.audit_events (tenant_id,created_at DESC);

CREATE OR REPLACE FUNCTION dahka_crm.prevent_audit_mutation()
RETURNS trigger LANGUAGE plpgsql
AS $$ BEGIN RAISE EXCEPTION 'crm audit events are append-only'; END $$;
DROP TRIGGER IF EXISTS crm_audit_immutable ON dahka_crm.audit_events;
CREATE TRIGGER crm_audit_immutable
BEFORE UPDATE OR DELETE ON dahka_crm.audit_events
FOR EACH ROW EXECUTE FUNCTION dahka_crm.prevent_audit_mutation();

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['companies','leads','opportunities','activities','audit_events']
  LOOP
    EXECUTE format('ALTER TABLE dahka_crm.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE dahka_crm.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON dahka_crm.%I', table_name);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON dahka_crm.%I USING (tenant_id = dahka.current_tenant_id()) WITH CHECK (tenant_id = dahka.current_tenant_id())',
      table_name
    );
  END LOOP;
END $$;

COMMENT ON SCHEMA dahka_crm IS 'Tenant-isolated DAHKA CRM; access only through authenticated server handlers.';
COMMENT ON COLUMN dahka_crm.leads.contact_allowed IS 'Always false on import; requires separate reviewed authorization before outreach.';
COMMENT ON TABLE dahka_crm.audit_events IS 'Append-only audit trail for CRM mutations.';

COMMIT;
