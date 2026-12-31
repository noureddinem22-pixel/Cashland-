import { getBillingConfig } from "../../../lib/billing/config.js";
import { getWorkerConfig } from "../../../lib/config.js";
import { getLeadsConfig } from "../../../lib/leads.js";
import { getLegalConfig } from "../../../lib/legal/config.js";
import { getMeteringConfig } from "../../../lib/api-products/metering.js";
import { isDatabaseConfigured, resolveDatabaseUrl } from "../../../lib/db/connection.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET() {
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
  const metering = getMeteringConfig();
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
      metering: metering.configured ? "configured" : "degraded",
    },
  };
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

    return Response.json(
      {
        status: healthy ? "ok" : ready ? "degraded" : "unavailable",
        ready,
        service: "dahka-chatbot",
        environment: process.env.VERCEL_ENV || "preview",
        engine: engineConfigured ? "cloudflare-workers-ai" : "unavailable",
        engineConfigured,
        rateLimiterConfigured,
        inference: data.inference || "unknown",
        model: data.model || null,
        version: data.version || null,
        commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
        billing: billingState,
        capabilities,
        subsystems,
      },
      {
        status: ready ? 200 : 503,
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
