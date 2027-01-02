import { getBillingConfig } from "../../../lib/billing/config.js";
import { getWorkerConfig } from "../../../lib/config.js";
import { getLeadsConfig } from "../../../lib/leads.js";
import { getLegalConfig } from "../../../lib/legal/config.js";
import { getCounterBackends } from "../../../lib/kv/counters.js";
import { isDatabaseConfigured, resolveDatabaseUrl } from "../../../lib/db/connection.js";
import { probeDatabase } from "../../../lib/health/database.js";
import { getAppInferenceProbe } from "../../../lib/health/inference.js";
import { getLeadsPool } from "../../../lib/leads-store.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(request) {
  const worker = getWorkerConfig();
  const billing = getBillingConfig();
  const leads = getLeadsConfig();
  const legal = getLegalConfig();
  const billingState = {
    manualLicenses: billing.manualLicenses,
    manualReady: billing.manualReady,
    enforcement: billing.enforcement,
  };
  // New subsystems answer the same question as the rest of this route: what can
  // actually run here, right now. They are reported, never assumed.
  // The meter counts in Redis when provisioned, in PostgreSQL otherwise. Both are
  // real: reporting "degraded" on a deployment that has a database would hide a
  // working cap, and reporting "configured" without naming the backend would hide
  // which one is in the request path.
  const counters = getCounterBackends();
  const meteringBackend = counters.redis.configured
    ? "redis"
    : counters.postgres.configured
      ? "postgres"
      : "none";
  const accountStore = isDatabaseConfigured();
  const databaseSource = resolveDatabaseUrl().source;
  const subsystems = {
    identity: {
      storeConfigured: accountStore,
      apiKeys: accountStore,
      source: databaseSource,
    },
    apiProducts: {
      enabled: accountStore,
      metering: meteringBackend === "none" ? "degraded" : "configured",
      meteringBackend,
    },
  };
  // Opt-in only: `?db=1` proves the database answers a real query. The default
  // stays cheap so a health probe never becomes a database load generator.
  const requestUrl = new URL(request?.url ?? "https://localhost/api/health");
  const wantsDatabaseProbe = requestUrl.searchParams.get("db") === "1";
  const wantsInferenceProbe = requestUrl.searchParams.get("engine") === "1";
  if (wantsDatabaseProbe) {
    subsystems.database = await probeDatabase({ getPool: getLeadsPool });
    // Combined answer: a configured backend that does not answer enforces
    // nothing. The default response stays cheap; this one is asked for.
    if (meteringBackend === "postgres") {
      subsystems.apiProducts.meteringReachable = subsystems.database.reachable === true;
    }
  }
  const capabilities = {
    leadsWebhookConfigured: Boolean(leads.webhookConfigured),
    leadsDatabaseConfigured: Boolean(leads.databaseConfigured),
    legalConfigured: Boolean(legal.configured),
    billingEnabled: Boolean(billing.enabled),
  };
  if (worker.missingPreviewWorker) {
    return Response.json(
      {
        status: "unavailable",
        ready: false,
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: "unconfigured",
        engineConfigured: false,
        rateLimiterConfigured: false,
        inference: "not_configured",
        model: null,
        version: null,
        commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
        code: "PREVIEW_WORKER_NOT_CONFIGURED",
        capabilities,
        subsystems,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(worker.url + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => ({}));
    const engineConfigured = data.aiBinding === "configured";
    const rateLimiterConfigured = data.chatLimiter === "configured";
    const reachable = response.ok && data.status === "ok";
    const ready = reachable && engineConfigured;
    const healthy = ready && rateLimiterConfigured;

    // Opt-in only, like `?db=1`: a real `/api/chat` round-trip proves a model
    // answers, which the Worker's own `aiBinding` declaration cannot.
    let inferenceProbe = null;
    if (wantsInferenceProbe) {
      inferenceProbe = await getAppInferenceProbe(requestUrl.origin)();
      subsystems.inference = inferenceProbe;
    }
    const inferenceMeasured = inferenceProbe ? inferenceProbe.ok : null;
    const measuredReady = ready && inferenceMeasured !== false;
    const measuredHealthy = healthy && inferenceMeasured !== false;

    return Response.json(
      {
        // A measured failure is `degraded`, never `unavailable`: the service
        // still answers in reduced mode, only the model is missing.
        status:
          inferenceMeasured === false
            ? "degraded"
            : measuredHealthy
              ? "ok"
              : measuredReady
                ? "degraded"
                : "unavailable",
        ready: measuredReady,
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: engineConfigured ? "cloudflare-workers-ai" : "unavailable",
        engineConfigured,
        rateLimiterConfigured,
        inference: inferenceMeasured === null
          ? data.inference || "unknown"
          : inferenceMeasured
            ? "verified"
            : "degraded",
        model: data.model || null,
        version: data.version || null,
        commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
        billing: billingState,
        capabilities,
        subsystems,
      },
      {
        status: measuredReady ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json(
      {
        status: "unavailable",
        ready: false,
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: "unreachable",
        engineConfigured: false,
        rateLimiterConfigured: false,
        inference: "unreachable",
        model: null,
        version: null,
        commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
        capabilities,
        subsystems,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
