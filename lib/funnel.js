// Mesure d'entonnoir respectueuse : compteurs agrégés par jour uniquement.
// Aucun cookie, aucune adresse IP, aucun user-agent, aucune propriété
// d'événement, aucune donnée catalogue n'est stockée. Une ligne = un jour,
// un événement allowlisté, un total.

import { getLeadsDatabaseConfig, getLeadsPool } from "./leads-store.js";

// Étapes du tunnel de revenu, émises par /api/events. Elles vivent dans le même
// stockage agrégé que les vues marketing : un seul compteur, une seule lecture.
export const REVENUE_FUNNEL_EVENTS = Object.freeze(
  new Set([
    "landing_view",
    "pricing_view",
    "order_intent",
    "checkout_started",
    "checkout_success",
    "license_activated",
    "upgrade_nudge_shown",
    "upgrade_clicked",
  ]),
);

const MARKETING_FUNNEL_EVENTS = Object.freeze([

    "guardian_view",
    "guides_view",
    "partenaires_view",
    "checklist_view",
    "checklist_download",
    "services_view",
    "csv_import_started",
    "report_generated",
    "pilot_click",
    "partenaires_click",
    "checklist_click",
    "business_view",
    "business_quote_click",
    "repair_view",
    "repair_quote_click",
    "proofflow_view",
    "proofflow_quote_click",
    "cash_app_click",
    "boalem_view",
    "boalem_quote_click",
    "dzirigpt_view",
    "dzirigpt_quote_click",
    "aura_view",
    "aura_quote_click",
    "finlog_view",
    "finlog_quote_click",
    "finlog_simulation",
    "innovatepro_view",
    "innovatepro_quote_click",
    "projectflow_view",
    "projectflow_quote_click",
    "dreaming_view",
    "dreaming_quote_click",
    "control_tower_view",
    "control_tower_quote_click",
    "universe_view",
    "universe_app_click",
    "entreprises_view",
    "entreprises_quote_click",
    "entreprises_tool_click",
    "badge_view",
    "badge_test_click",
    "badge_copied",
    "badge_downloaded",
    "exchange_view",
    "exchange_merchant_click",
    "exchange_agency_click",
    "exchange_test_click",
    "affiliation_view",
    "affiliation_partner_click",
    "affiliation_test_click",
    "affiliation_disclosure_click",
    "fonds_view",
    "fonds_quote_click",
    "fonds_test_click",
    "fonds_partner_click",
    "dahka_ai_view",
    "dahka_ai_ask",
    "dahka_ai_route_click",
    "dahka_ai_test_click",
    "revenus_view",
    "revenus_recommendation",
    "revenus_test_click",
    "revenus_quote_click",
    "revenus_fonds_click",
    "passport_view",
    "passport_assessment",
    "passport_test_click",
    "passport_quote_click",
    "passport_fonds_click",
    "flux_view",
    "flux_quote_click",
    "flux_test_click",
    "flux_simulator_click",
    "flux_fonds_click",
    "intl_view",
    "intl_quote_click",
    "intl_test_click",
    "intl_flux_click",
    "intl_fonds_click",
    "intl_circle_click",
    "infra_view",
    "infra_quote_click",
    "infra_test_click",
    "infra_flux_click",
    "infra_fonds_click",
    "infra_system_click",
    "gmm_view",
    "gmm_quote_click",
    "gmm_test_click",
    "gmm_flux_click",
    "gmm_product_click",
    "platform_view",
    "platform_quote_click",
    "platform_test_click",
    "platform_tower_click",
    "platform_infra_click",
    "platform_app_click",
    "aura_capital_view",
    "aura_capital_quote_click",
    "aura_capital_flux_click",
    "aura_capital_tower_click",
    "aura_capital_fonds_click",
    "aura_capital_module_click",
    "engine_view",
    "engine_quote_click",
    "engine_test_click",
    "engine_flux_click",
    "engine_tower_click",
    "engine_product_click",
    "impl_view",
    "impl_quote_click",
    "impl_test_click",
    "impl_engine_click",
    "impl_tower_click",
    "impl_system_click",
    "gme_view",
    "gme_quote_click",
    "gme_test_click",
    "gme_engine_click",
    "gme_tower_click",
    "gme_system_click",
    "org_view",
    "org_quote_click",
    "org_test_click",
    "org_tower_click",
    "org_aura_click",
    "org_direction_click",
    "org_platform_click",
    "build_view",
    "build_quote_click",
    "build_test_click",
    "build_tower_click",
    "build_org_click",
    "build_step_click",
    "centre_view",
    "centre_quote_click",
    "centre_test_click",
    "centre_tower_click",
    "centre_aura_click",
    "centre_pillar_click",
    "centre_role_click",
    "centre_project_click",
    "finish_view",
    "finish_quote_click",
    "finish_test_click",
    "finish_tower_click",
    "finish_build_click",
    "finish_domain_click",
    "dev_view",
    "dev_quote_click",
    "dev_test_click",
    "dev_tower_click",
    "dev_finish_click",
    "dev_section_click",
    "dev_project_click",
    "audit_view",
    "audit_quote_click",
    "audit_test_click",
    "audit_tower_click",
    "audit_dev_click",
    "audit_phase_click",
    "schema_view",
    "schema_quote_click",
    "schema_test_click",
    "schema_tower_click",
    "schema_audit_click",
    "schema_branch_click",
    "schema_leaf_click",
    "fulldev_view",
    "fulldev_quote_click",
    "fulldev_test_click",
    "fulldev_tower_click",
    "fulldev_schema_click",
    "fulldev_rule_click",
    "fulldev_project_click",
    "devtech_view",
    "devtech_quote_click",
    "devtech_test_click",
    "devtech_tower_click",
    "devtech_intl_click",
    "devtech_pillar_click",
    "devtech_circle_click",
    "engineering_view",
    "engineering_quote_click",
    "engineering_test_click",
    "engineering_tower_click",
    "engineering_schema_click",
    "engineering_domain_click",
    "structure_view",
    "structure_quote_click",
    "structure_test_click",
    "structure_tower_click",
    "structure_schema_click",
    "structure_folder_click",
    "structure_item_click",
    "template_view",
    "template_quote_click",
    "template_test_click",
    "template_tower_click",
    "template_fulldev_click",
    "template_section_click",
    "template_project_click",
    "ai_commerce_view",
    "ai_commerce_quote_click",
    "ai_commerce_test_click",
    "ai_commerce_ai_click",
    "ai_commerce_intl_click",
    "ai_commerce_system_click",
    "ai_commerce_channel_click",
    "dev_total_view",
    "dev_total_quote_click",
    "dev_total_test_click",
    "dev_total_affiliation_click",
    "dev_total_tower_click",
    "dev_total_app_click",
    "dev_total_disclosure_click",
    "finition_view",
    "finition_quote_click",
    "finition_test_click",
    "finition_tower_click",
    "finition_universe_click",
    "finition_app_click",
    "finition_disclosure_click",
    "revenus_dev_view",
    "revenus_dev_quote_click",
    "revenus_dev_test_click",
    "revenus_dev_flux_click",
    "revenus_dev_intl_click",
    "revenus_dev_channel_click",
    "revenus_dev_disclosure_click",
    "master_mission_view",
    "master_mission_quote_click",
    "master_mission_test_click",
    "master_mission_tower_click",
    "master_mission_universe_click",
    "master_mission_item_click",
    "master_mission_disclosure_click",
    "prompt_maitre_view",
    "prompt_maitre_quote_click",
    "prompt_maitre_test_click",
    "prompt_maitre_tower_click",
    "prompt_maitre_universe_click",
    "prompt_maitre_item_click",
    "prompt_maitre_disclosure_click",
    "revue_experte_view",
    "revue_experte_quote_click",
    "revue_experte_test_click",
    "revue_experte_tower_click",
    "revue_experte_universe_click",
    "revue_experte_item_click",
    "revue_experte_disclosure_click",
    "flux_universe_view",
    "flux_universe_quote_click",
    "flux_universe_test_click",
    "flux_universe_tower_click",
    "flux_universe_universe_click",
    "flux_universe_item_click",
    "flux_universe_disclosure_click",
    "excellence_view",
    "excellence_quote_click",
    "excellence_test_click",
    "excellence_tower_click",
    "excellence_universe_click",
    "excellence_item_click",
    "excellence_disclosure_click",
]);

// Un seul stockage, une seule allowlist : les événements marketing et les étapes
// du tunnel de revenu vivent dans `funnel_daily_counters`.
export const FUNNEL_EVENTS = Object.freeze(
  new Set([...MARKETING_FUNNEL_EVENTS, ...REVENUE_FUNNEL_EVENTS]),
);

export function isFunnelEvent(name) {
  return typeof name === "string" && FUNNEL_EVENTS.has(name);
}

export function isRevenueFunnelEvent(name) {
  return typeof name === "string" && REVENUE_FUNNEL_EVENTS.has(name);
}

export function funnelDayKey(now = new Date()) {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  return date.toISOString().slice(0, 10);
}

const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS funnel_daily_counters (
  day date NOT NULL,
  event text NOT NULL,
  total bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event)
)`;

const INCREMENT_SQL = `INSERT INTO funnel_daily_counters (day, event, total)
VALUES ($1::date, $2, 1)
ON CONFLICT (day, event) DO UPDATE SET total = funnel_daily_counters.total + 1
RETURNING total`;

const SELECT_SQL = `SELECT day::text AS day, event, total
FROM funnel_daily_counters
WHERE day >= (CURRENT_DATE - ($1::int - 1))
ORDER BY day ASC, event ASC`;

let schemaReadyFor = null;

async function ensureSchema(pool) {
  if (schemaReadyFor === pool) return;
  // A role may be allowed to read and write the counters but not to create the
  // table (db/migrations/0011 owns the DDL). A refused CREATE must not hide a
  // readable table, so the read continues and reports its own error if any.
  try {
    await pool.query(CREATE_TABLE_SQL);
  } catch {
    return;
  }
  schemaReadyFor = pool;
}

export function resetFunnelSchemaForTesting() {
  schemaReadyFor = null;
}

function resolvePool(env, pool) {
  if (pool) return pool;
  const config = getLeadsDatabaseConfig(env);
  if (!config.postgresConfigured) return null;
  return getLeadsPool(env);
}

export async function incrementFunnelCounter(
  name,
  { env = process.env, pool = null, now = new Date(), log = console.info } = {},
) {
  if (!isFunnelEvent(name)) return { recorded: false, reason: "invalid_event" };
  const day = funnelDayKey(now);
  const db = resolvePool(env, pool);
  if (!db) {
    // Sans base configurée, on ne prétend rien stocker : une ligne de log
    // structurée agrégeable dans les logs Vercel, sans aucune donnée perso.
    log("[funnel]", JSON.stringify({ event: name, day }));
    return { recorded: false, reason: "not_configured", day, event: name };
  }
  try {
    await ensureSchema(db);
    const result = await db.query(INCREMENT_SQL, [day, name]);
    const total = Number(result?.rows?.[0]?.total ?? 0);
    return { recorded: true, day, event: name, total };
  } catch {
    return { recorded: false, reason: "storage_failed", day, event: name };
  }
}

// Un code SQLSTATE est un diagnostic, pas un secret : 42501 = privilège refusé,
// 42P01 = table absente, 28P01/08006 = connexion impossible. Il est publié à la
// place d'un échec muet qui ne disait pas quoi corriger.
export function funnelErrorCode(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  return /^[0-9A-Z]{5}$/.test(code) ? code : "UNKNOWN";
}

export async function listFunnelCounters({
  env = process.env,
  pool = null,
  days = 30,
} = {}) {
  const db = resolvePool(env, pool);
  if (!db) return { configured: false, rows: [] };
  const window = Math.min(90, Math.max(1, Math.trunc(Number(days) || 30)));
  await ensureSchema(db);
  const result = await db.query(SELECT_SQL, [window]);
  const rows = (result?.rows || [])
    .filter((row) => isFunnelEvent(row.event))
    .map((row) => ({
      day: String(row.day).slice(0, 10),
      event: row.event,
      total: Number(row.total) || 0,
    }));
  return { configured: true, days: window, rows };
}

function rate(numerator, denominator) {
  if (!denominator) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function summarizeFunnel(rows = []) {
  const totals = {};
  for (const event of FUNNEL_EVENTS) totals[event] = 0;
  for (const row of rows) {
    if (isFunnelEvent(row.event)) totals[row.event] += Number(row.total) || 0;
  }
  return {
    totals,
    rates: {
      import_per_guardian_view: rate(totals.csv_import_started, totals.guardian_view),
      report_per_import: rate(totals.report_generated, totals.csv_import_started),
      pilot_click_per_report: rate(totals.pilot_click, totals.report_generated),
      pilot_click_per_guardian_view: rate(totals.pilot_click, totals.guardian_view),
      business_quote_per_view: rate(totals.business_quote_click, totals.business_view),
      repair_quote_per_view: rate(totals.repair_quote_click, totals.repair_view),
      proofflow_quote_per_view: rate(totals.proofflow_quote_click, totals.proofflow_view),
      boalem_quote_per_view: rate(totals.boalem_quote_click, totals.boalem_view),
      dzirigpt_quote_per_view: rate(totals.dzirigpt_quote_click, totals.dzirigpt_view),
      aura_quote_per_view: rate(totals.aura_quote_click, totals.aura_view),
      finlog_quote_per_view: rate(totals.finlog_quote_click, totals.finlog_view),
      finlog_simulation_per_view: rate(totals.finlog_simulation, totals.finlog_view),
      innovatepro_quote_per_view: rate(
        totals.innovatepro_quote_click,
        totals.innovatepro_view,
      ),
      projectflow_quote_per_view: rate(
        totals.projectflow_quote_click,
        totals.projectflow_view,
      ),
      dreaming_quote_per_view: rate(totals.dreaming_quote_click, totals.dreaming_view),
      control_tower_quote_per_view: rate(
        totals.control_tower_quote_click,
        totals.control_tower_view,
      ),
      universe_app_click_per_view: rate(totals.universe_app_click, totals.universe_view),
      entreprises_quote_per_view: rate(
        totals.entreprises_quote_click,
        totals.entreprises_view,
      ),
      entreprises_tool_per_view: rate(
        totals.entreprises_tool_click,
        totals.entreprises_view,
      ),
      badge_test_per_view: rate(totals.badge_test_click, totals.badge_view),
      badge_copied_per_report: rate(totals.badge_copied, totals.report_generated),
      exchange_merchant_per_view: rate(
        totals.exchange_merchant_click,
        totals.exchange_view,
      ),
      exchange_agency_per_view: rate(totals.exchange_agency_click, totals.exchange_view),
      exchange_test_per_view: rate(totals.exchange_test_click, totals.exchange_view),
      affiliation_partner_per_view: rate(
        totals.affiliation_partner_click,
        totals.affiliation_view,
      ),
      affiliation_test_per_view: rate(
        totals.affiliation_test_click,
        totals.affiliation_view,
      ),
      affiliation_disclosure_per_view: rate(
        totals.affiliation_disclosure_click,
        totals.affiliation_view,
      ),
      fonds_quote_per_view: rate(totals.fonds_quote_click, totals.fonds_view),
      fonds_test_per_view: rate(totals.fonds_test_click, totals.fonds_view),
      fonds_partner_per_view: rate(totals.fonds_partner_click, totals.fonds_view),
      dahka_ai_ask_per_view: rate(totals.dahka_ai_ask, totals.dahka_ai_view),
      dahka_ai_route_per_ask: rate(totals.dahka_ai_route_click, totals.dahka_ai_ask),
      dahka_ai_test_per_view: rate(totals.dahka_ai_test_click, totals.dahka_ai_view),
      revenus_recommendation_per_view: rate(
        totals.revenus_recommendation,
        totals.revenus_view,
      ),
      revenus_test_per_view: rate(totals.revenus_test_click, totals.revenus_view),
      revenus_quote_per_view: rate(totals.revenus_quote_click, totals.revenus_view),
      passport_assessment_per_view: rate(
        totals.passport_assessment,
        totals.passport_view,
      ),
      passport_test_per_view: rate(totals.passport_test_click, totals.passport_view),
      passport_quote_per_view: rate(totals.passport_quote_click, totals.passport_view),
      flux_quote_per_view: rate(totals.flux_quote_click, totals.flux_view),
      flux_test_per_view: rate(totals.flux_test_click, totals.flux_view),
      flux_simulator_per_view: rate(totals.flux_simulator_click, totals.flux_view),
      flux_fonds_per_view: rate(totals.flux_fonds_click, totals.flux_view),
      intl_quote_per_view: rate(totals.intl_quote_click, totals.intl_view),
      intl_test_per_view: rate(totals.intl_test_click, totals.intl_view),
      intl_flux_per_view: rate(totals.intl_flux_click, totals.intl_view),
      intl_circle_per_view: rate(totals.intl_circle_click, totals.intl_view),
      infra_quote_per_view: rate(totals.infra_quote_click, totals.infra_view),
      infra_test_per_view: rate(totals.infra_test_click, totals.infra_view),
      infra_system_per_view: rate(totals.infra_system_click, totals.infra_view),
      gmm_quote_per_view: rate(totals.gmm_quote_click, totals.gmm_view),
      gmm_test_per_view: rate(totals.gmm_test_click, totals.gmm_view),
      gmm_flux_per_view: rate(totals.gmm_flux_click, totals.gmm_view),
      gmm_product_per_view: rate(totals.gmm_product_click, totals.gmm_view),
      platform_quote_per_view: rate(totals.platform_quote_click, totals.platform_view),
      platform_test_per_view: rate(totals.platform_test_click, totals.platform_view),
      platform_app_per_view: rate(totals.platform_app_click, totals.platform_view),
      aura_capital_quote_per_view: rate(
        totals.aura_capital_quote_click,
        totals.aura_capital_view,
      ),
      aura_capital_flux_per_view: rate(
        totals.aura_capital_flux_click,
        totals.aura_capital_view,
      ),
      aura_capital_module_per_view: rate(
        totals.aura_capital_module_click,
        totals.aura_capital_view,
      ),
      engine_quote_per_view: rate(totals.engine_quote_click, totals.engine_view),
      engine_test_per_view: rate(totals.engine_test_click, totals.engine_view),
      engine_flux_per_view: rate(totals.engine_flux_click, totals.engine_view),
      engine_product_per_view: rate(totals.engine_product_click, totals.engine_view),
      impl_quote_per_view: rate(totals.impl_quote_click, totals.impl_view),
      impl_test_per_view: rate(totals.impl_test_click, totals.impl_view),
      impl_engine_per_view: rate(totals.impl_engine_click, totals.impl_view),
      impl_system_per_view: rate(totals.impl_system_click, totals.impl_view),
      gme_quote_per_view: rate(totals.gme_quote_click, totals.gme_view),
      gme_test_per_view: rate(totals.gme_test_click, totals.gme_view),
      gme_engine_per_view: rate(totals.gme_engine_click, totals.gme_view),
      gme_system_per_view: rate(totals.gme_system_click, totals.gme_view),
      org_quote_per_view: rate(totals.org_quote_click, totals.org_view),
      org_test_per_view: rate(totals.org_test_click, totals.org_view),
      org_tower_per_view: rate(totals.org_tower_click, totals.org_view),
      org_direction_per_view: rate(totals.org_direction_click, totals.org_view),
      org_platform_per_view: rate(totals.org_platform_click, totals.org_view),
      build_quote_per_view: rate(totals.build_quote_click, totals.build_view),
      build_test_per_view: rate(totals.build_test_click, totals.build_view),
      build_tower_per_view: rate(totals.build_tower_click, totals.build_view),
      build_org_per_view: rate(totals.build_org_click, totals.build_view),
      build_step_per_view: rate(totals.build_step_click, totals.build_view),
      centre_quote_per_view: rate(totals.centre_quote_click, totals.centre_view),
      centre_test_per_view: rate(totals.centre_test_click, totals.centre_view),
      centre_pillar_per_view: rate(totals.centre_pillar_click, totals.centre_view),
      centre_project_per_view: rate(totals.centre_project_click, totals.centre_view),
      finish_quote_per_view: rate(totals.finish_quote_click, totals.finish_view),
      finish_test_per_view: rate(totals.finish_test_click, totals.finish_view),
      finish_tower_per_view: rate(totals.finish_tower_click, totals.finish_view),
      finish_build_per_view: rate(totals.finish_build_click, totals.finish_view),
      finish_domain_per_view: rate(totals.finish_domain_click, totals.finish_view),
      dev_quote_per_view: rate(totals.dev_quote_click, totals.dev_view),
      dev_test_per_view: rate(totals.dev_test_click, totals.dev_view),
      dev_tower_per_view: rate(totals.dev_tower_click, totals.dev_view),
      dev_finish_per_view: rate(totals.dev_finish_click, totals.dev_view),
      dev_section_per_view: rate(totals.dev_section_click, totals.dev_view),
      dev_project_per_view: rate(totals.dev_project_click, totals.dev_view),
    },
  };
}
