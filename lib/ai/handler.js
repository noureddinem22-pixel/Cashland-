import { AI_PROVIDERS, getProvider } from "./providers/catalog.js";
import { summarizeProviders } from "./providers/status.js";
import { isProbeable, probeProvider } from "./providers/probe.js";
import { createProviderCaller } from "./providers/caller.js";
import { runOrchestration } from "./orchestrator/execute.js";
import { AGENT_ROLES, allowedProvidersFor } from "./agents/roster.js";
import { planOrchestration } from "./orchestrator/engine.js";
import { emptyMeter, summarizeMeter } from "./metering.js";

// HTTP decisions for the AI Multiverse, kept out of the route files so tests can
// drive real logic with a fake fetch. No handler here performs inference.

const MAX_PROMPT_CHARS = 2000;
// Probing every provider on each run would be slow and rude; only those holding a
// credential can possibly be connected, and they are capped.
const MAX_PROBES_PER_RUN = 3;

/**
 * GET — the honest inventory. Provider probes are NOT run implicitly: a page
 * load must never send credentials to 20 upstreams.
 */
export function buildInventory({
  env = process.env,
  probes = {},
  meter = emptyMeter(),
} = {}) {
  const summary = summarizeProviders({ env, probes });
  const connectedIds = summary.providers
    .filter((provider) => provider.status === "connected")
    .map((provider) => provider.id);

  return {
    fetchedAt: summary.fetchedAt,
    providers: summary.providers,
    counts: summary.counts,
    connectedCount: summary.connectedCount,
    inferableCount: summary.inferableCount,
    agents: AGENT_ROLES.map((role) => {
      const access = allowedProvidersFor(role.id, connectedIds);
      return {
        id: role.id,
        label: role.label,
        needs: role.needs,
        permission: role.permission,
        responsibility: role.responsibility,
        deliverable: role.deliverable,
        providerPolicy: access.policy,
        allowedProviders: access.allowed,
        // An agent with no allowed provider can plan nothing; say so.
        usable: access.allowed.length > 0,
      };
    }),
    usage: summarizeMeter(meter),
    // Still-load-bearing gap: history needs a database this deployment may lack.
    historyPersisted: false,
  };
}

/**
 * POST probe — one real read-only connection test. A provider that cannot be
 * probed is reported, not silently skipped.
 */
export async function handleProbe({ body = {}, env = process.env, fetchImpl } = {}) {
  const providerId = typeof body.provider === "string" ? body.provider.trim() : "";
  const provider = getProvider(providerId);
  if (!provider) {
    return { status: 404, payload: { status: "error", code: "UNKNOWN_PROVIDER" } };
  }
  // The environment matters: a declarable provider is only probeable once the
  // operator declared it, and this check must run with the same env as the probe.
  if (!isProbeable(provider, env)) {
    // Still a real answer: the provider exists but has no testable endpoint.
    const summary = summarizeProviders({ env, probes: {} });
    const state = summary.providers.find((entry) => entry.id === provider.id);
    return {
      status: 200,
      payload: {
        status: "ok",
        provider: provider.id,
        probe: { code: "PROVIDER_NOT_PROBEABLE", ok: false, models: [] },
        state,
      },
    };
  }

  const startedAt = Date.now();
  const probe = await probeProvider(provider, { env, fetchImpl });
  const latencyMs = Date.now() - startedAt;

  const summary = summarizeProviders({ env, probes: { [provider.id]: probe } });
  const state = summary.providers.find((entry) => entry.id === provider.id);

  return {
    status: 200,
    payload: {
      status: "ok",
      provider: provider.id,
      probe: {
        code: probe.code,
        ok: probe.ok === true,
        modelCount: probe.models.length,
        models: probe.models.slice(0, 40),
        checkedAt: probe.checkedAt,
      },
      state,
      // Latency is a measurement of the probe itself, not of an inference call.
      probeLatencyMs: latencyMs,
    },
  };
}

/**
 * POST plan — orchestration planning only. This endpoint never calls a model, so
 * it cannot claim a result. It answers 200 with executable:false while nothing
 * is connected.
 */
export function handlePlan({ body = {}, env = process.env } = {}) {
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return { status: 400, payload: { status: "error", code: "INVALID_PROMPT" } };
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    return { status: 400, payload: { status: "error", code: "INVALID_PROMPT" } };
  }
  const providerIds = Array.isArray(body.providers)
    ? body.providers.filter((id) => typeof id === "string" && getProvider(id))
    : null;
  // Client-supplied probe claims are discarded on purpose: a plan must reflect
  // what the server can prove, not what a caller asserts. Without a server-side
  // probe store, a provider with keys stays `configured` and the plan is a
  // proposal until an operator runs the connection test.
  const plan = planOrchestration({
    prompt,
    env,
    probes: {},
    providerIds,
    fanout: body.fanout,
  });
  return {
    status: 200,
    payload: {
      status: "ok",
      plan,
      // Stated explicitly so no client can render a plan as an answer.
      inferenceExecuted: false,
    },
  };
}

/**
 * POST run — the only endpoint that can execute an inference.
 *
 * It probes server-side first (a client cannot assert a connection), plans from
 * those real probes, refuses to run without an approval bound to the plan id,
 * then delegates to the executor with a real caller. With no credential it
 * answers NOT_EXECUTABLE and calls nothing.
 */
export async function handleRun({
  body = {},
  env = process.env,
  fetchImpl,
  meter = emptyMeter(),
  now = () => Date.now(),
} = {}) {
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > MAX_PROMPT_CHARS) {
    return { status: 400, payload: { status: "error", code: "INVALID_PROMPT" } };
  }

  // Server-side probes only: probes come from this process, never from the body.
  const probes = {};
  const candidates = AI_PROVIDERS.filter(
    (provider) =>
      provider.envKey &&
      String(env[provider.envKey] || "").trim() &&
      isProbeable(provider, env),
  ).slice(0, MAX_PROBES_PER_RUN);
  for (const provider of candidates) {
    probes[provider.id] = await probeProvider(provider, { env, fetchImpl });
  }

  const plan = planOrchestration({ prompt, env, probes, fanout: body.fanout });

  const execution = await runOrchestration({
    plan,
    callProvider: createProviderCaller({ env, fetchImpl }),
    approval: body.approval,
    meter,
    budget: body.budget && typeof body.budget === "object" ? body.budget : null,
    now,
  });

  return {
    status: 200,
    payload: {
      status: "ok",
      plan: {
        planId: plan.planId,
        executable: plan.executable,
        routing: plan.routing,
        blockers: plan.blockers,
      },
      execution: {
        code: execution.code,
        executed: execution.executed,
        reason: execution.reason,
        results: execution.results,
        durationMs: execution.durationMs,
      },
      meter: summarizeMeter(execution.meter),
      probedProviders: Object.keys(probes),
      // A 200 never means "an answer was produced": `execution.executed` does.
      inferenceExecuted: execution.executed === true,
      historyPersisted: false,
    },
  };
}

export function knownProviderIds() {
  return AI_PROVIDERS.map((provider) => provider.id);
}
