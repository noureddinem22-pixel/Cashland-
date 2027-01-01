// Execution of an orchestration plan.
//
// The planner (engine.js) decides *what* would run. This module runs it — but
// only when three conditions hold, and it reports exactly which one stopped it:
//
//   1. the plan must be executable (at least one provider that can infer),
//   2. every sensitive step needs an explicit human approval token,
//   3. a caller must be injected; nothing is invented here.
//
// It never reaches the network itself: the caller is injected, which is what
// makes every branch testable without a provider key or a token spent.

import { emptyMeter, recordCall } from "../metering.js";
import { requiresHumanApprovalFor } from "../agents/roster.js";

export const EXECUTION_CODES = Object.freeze({
  ok: "EXECUTED",
  notExecutable: "NOT_EXECUTABLE",
  approvalRequired: "APPROVAL_REQUIRED",
  noCaller: "NO_CALLER",
  budgetExceeded: "BUDGET_EXCEEDED",
  providerFailed: "PROVIDER_FAILED",
  noIndependentVerifier: "NO_INDEPENDENT_VERIFIER",
});

const MAX_CONCURRENCY = 3;
const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Run a plan. `callProvider({ providerId, model, messages, signal })` must
 * resolve to `{ text, tokensIn, tokensOut, cost?, currency? }`.
 *
 * Returns a result per attempted step plus the honest summary: `executed` is
 * true only when at least one real call returned text.
 */
export async function runOrchestration({
  plan,
  callProvider,
  approval = null,
  meter = emptyMeter(),
  budget = null,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  concurrency = MAX_CONCURRENCY,
  now = () => Date.now(),
} = {}) {
  const startedAt = now();
  const results = [];

  if (!plan || plan.executable !== true || !plan.routing?.primary?.length) {
    return finish({
      code: EXECUTION_CODES.notExecutable,
      executed: false,
      results,
      meter,
      startedAt,
      now,
      reason: plan?.blockers?.[0]?.code || "NO_CONNECTED_PROVIDER",
    });
  }

  if (typeof callProvider !== "function") {
    return finish({
      code: EXECUTION_CODES.noCaller,
      executed: false,
      results,
      meter,
      startedAt,
      now,
      reason: "CALLER_NOT_CONFIGURED",
    });
  }

  // The approval gate is decided before any call: an unapproved plan must not
  // spend a single token.
  const needsApproval = plan.steps.some((step) => step.requiresHumanApproval);
  if (needsApproval && !isApprovalValid(approval, plan)) {
    return finish({
      code: EXECUTION_CODES.approvalRequired,
      executed: false,
      results,
      meter,
      startedAt,
      now,
      reason: "HUMAN_APPROVAL_MISSING",
    });
  }

  if (budget && !withinBudget(budget, meter)) {
    return finish({
      code: EXECUTION_CODES.budgetExceeded,
      executed: false,
      results,
      meter,
      startedAt,
      now,
      reason: "SPEND_LIMIT_REACHED",
    });
  }

  const generate = plan.steps.find((step) => step.id === "generate");
  const routed = (
    generate?.providers || plan.routing.primary.map((route) => route.providerId)
  ).slice(0, MAX_CONCURRENCY);

  const messages = [{ role: "user", content: plan.task.prompt }];
  const produced = await runBounded(
    routed,
    Math.max(1, Math.min(concurrency, MAX_CONCURRENCY)),
    async (providerId) => {
      const callStarted = now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const answer = await callProvider({
          providerId,
          model: modelFor(plan, providerId),
          messages,
          signal: controller.signal,
        });
        const latencyMs = now() - callStarted;
        const text = typeof answer?.text === "string" ? answer.text.trim() : "";
        if (!text) {
          recordCall(meter, { providerId, ok: false, latencyMs });
          return {
            step: "generate",
            providerId,
            ok: false,
            code: EXECUTION_CODES.providerFailed,
            latencyMs,
          };
        }
        recordCall(meter, {
          providerId,
          ok: true,
          latencyMs,
          tokensIn: answer.tokensIn,
          tokensOut: answer.tokensOut,
          cost: answer.cost ?? null,
          currency: answer.currency ?? null,
        });
        return {
          step: "generate",
          providerId,
          ok: true,
          code: EXECUTION_CODES.ok,
          text,
          latencyMs,
        };
      } catch (error) {
        const latencyMs = now() - callStarted;
        recordCall(meter, { providerId, ok: false, latencyMs });
        return {
          step: "generate",
          providerId,
          ok: false,
          code: error?.code || EXECUTION_CODES.providerFailed,
          latencyMs,
        };
      } finally {
        clearTimeout(timer);
      }
    },
  );
  results.push(...produced);

  const answered = results.filter((result) => result.ok);

  // Comparison is only meaningful with two independent answers.
  if (answered.length > 1) {
    results.push({
      step: "compare",
      ok: true,
      code: EXECUTION_CODES.ok,
      agreed:
        answered.length > 1 && new Set(answered.map((r) => r.text.trim())).size === 1,
      answers: answered.length,
    });
  }

  // The verifier must be a provider that did not produce an answer, otherwise
  // "independent verification" is a fiction.
  if (plan.routing.verifier) {
    const producerIds = new Set(answered.map((result) => result.providerId));
    if (producerIds.has(plan.routing.verifier.providerId)) {
      results.push({
        step: "verify",
        ok: false,
        code: EXECUTION_CODES.noIndependentVerifier,
        providerId: plan.routing.verifier.providerId,
      });
    } else {
      results.push({
        step: "verify",
        ok: true,
        code: EXECUTION_CODES.ok,
        providerId: plan.routing.verifier.providerId,
        note: "verifier_routed",
      });
    }
  }

  const code = answered.length ? EXECUTION_CODES.ok : EXECUTION_CODES.providerFailed;
  return finish({
    code,
    executed: answered.length > 0,
    results,
    meter,
    startedAt,
    now,
    reason: answered.length ? null : "NO_PROVIDER_ANSWERED",
  });
}

function finish({ code, executed, results, meter, startedAt, now, reason }) {
  return {
    code,
    executed,
    reason,
    results,
    // The caller records the meter; returning it keeps the report self-contained.
    meter,
    durationMs: Math.max(0, now() - startedAt),
  };
}

function modelFor(plan, providerId) {
  const route = plan.routing.primary.find((entry) => entry.providerId === providerId);
  return route?.modelHint || null;
}

/**
 * An approval is valid only when it names this plan and the operator supplied
 * it explicitly. A bare `true` is refused: an approval must be auditable.
 */
export function isApprovalValid(approval, plan) {
  if (!approval || typeof approval !== "object") return false;
  if (approval.approved !== true) return false;
  if (typeof approval.by !== "string" || !approval.by.trim()) return false;
  if (typeof approval.planId !== "string" || !approval.planId) return false;
  return approval.planId === plan.planId;
}

/**
 * Per-currency budget check. Amounts in different currencies are never
 * compared, so a budget must be expressed in the currencies it covers.
 */
export function withinBudget(budget, meter) {
  if (!budget || typeof budget !== "object") return true;
  for (const [currency, limit] of Object.entries(budget)) {
    const spent = totalSpend(meter, currency);
    if (Number.isFinite(limit) && spent > limit) return false;
  }
  return true;
}

export function totalSpend(meter, currency) {
  let total = 0;
  for (const currencies of Object.values(meter?.spend || {})) {
    if (currencies && typeof currencies[currency] === "number")
      total += currencies[currency];
  }
  return total;
}

async function runBounded(items, limit, worker) {
  const output = [];
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      output[index] = await worker(items[index]);
    }
  });
  await Promise.all(runners);
  return output;
}

export function requiresApproval(plan) {
  return Boolean(plan?.steps?.some((step) => step.requiresHumanApproval));
}

export function humanApprovalRequiredFor(roleId, action) {
  return requiresHumanApprovalFor(roleId, action);
}
