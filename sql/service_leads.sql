-- Idempotent DDL for DAHKA / BOALEM AI service_leads persistence (PostgreSQL / Supabase)
-- Safe to run multiple times in Supabase SQL Editor or psql before/with REST fallback.

CREATE TABLE IF NOT EXISTS public.service_leads (
  id BIGSERIAL PRIMARY KEY,
  reference VARCHAR(32) NOT NULL UNIQUE,
  source VARCHAR(32) NOT NULL,
  plan VARCHAR(20) NOT NULL,
  offer VARCHAR(24) NOT NULL DEFAULT '',
  interval VARCHAR(20) NOT NULL DEFAULT '',
  currency VARCHAR(8) NOT NULL DEFAULT 'eur',
  country VARCHAR(8) NOT NULL DEFAULT '',
  locale VARCHAR(8) NOT NULL DEFAULT 'fr',
  timeline VARCHAR(20) NOT NULL DEFAULT '',
  mode VARCHAR(24) NOT NULL DEFAULT '',
  name VARCHAR(80) NOT NULL,
  company VARCHAR(120) NOT NULL DEFAULT '',
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  team_size VARCHAR(20) NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  forwarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_leads_created_at
  ON public.service_leads (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_leads_status
  ON public.service_leads (status);

-- Keep public/anon PostgREST access closed by default; service_role bypasses RLS.
ALTER TABLE public.service_leads ENABLE ROW LEVEL SECURITY;
