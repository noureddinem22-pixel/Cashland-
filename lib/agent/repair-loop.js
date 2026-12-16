import { AgentGuardrailError, redactSecrets } from "./guardrails.js";

export const DEFAULT_MAX_ATTEMPTS = 3;

// Paths whose change alters money, tenant isolation or the deployed surface.
// The loop refuses to propose a patch there and escalates instead of retrying.
const PROTECTED_PATHS = [
  {
    pattern: /^lib\/billing\/pricing\.js$/,
    reason: "the price book drives real provider charges",
  },
  {
    pattern: /^lib\/billing\/plans\.js$/,
    reason: "plan limits and entitlements are a commercial contract",
  },
  {
    pattern: /^lib\/billing\/entitlement[^/]*\.js$/,
    reason: "entitlement signing decides who gets paid access",
  },
  {
    pattern: /^lib\/accounts\//,
    reason: "billing projection and ledger writes",
  },
  {
    pattern: /^db\/migrations\//,
    reason: "schema, invoice ledger and RLS tenant isolation",
  },
  {
    pattern: /^lib\/ai-core\/worker-target\.mjs$/,
    reason: "pins the production inference target",
  },
  {
    pattern: /^vercel\.json$/,
    reason: "non-secret launch configuration",
  },
  {
    pattern:
      /^\.github\/workflows\/(?:vercel-deploy|deploy-retry|production-smoke)\.yml$/,
    reason: "deployment and post-deploy smoke pipeline",
  },
  {
    pattern: /(?:^|\/)\.env/,
    reason: "environment and secret files",
  },
];

export function assertProposablePath(target) {
  const normalized = String(target ?? "")
    .replace(/\\/g, "/")
    .replace(/^\.\//, "");

  if (!normalized || normalized.startsWith("/") || normalized.split("/").includes("..")) {
    throw new AgentGuardrailError(
      "PROPOSAL_PATH_INVALID",
      `Proposal path must be relative to the repository root: ${target}`,
    );
  }

  for (const rule of PROTECTED_PATHS) {
    if (rule.pattern.test(normalized)) {
      throw new AgentGuardrailError(
        "PROTECTED_PATH",
        `Automatic repair is refused for ${normalized}: ${rule.reason}.`,
      );
    }
  }

  return normalized;
}

export function containsSecret(text) {
  if (typeof text !== "string" || text.length === 0) return false;
  return redactSecrets(text) !== text;
}

function isProposal(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.path === "string" &&
    typeof value.content === "string"
  );
}

/**
 * Bounded repair loop. Every side effect is injected so the logic stays testable
 * and so the loop can never deploy: the best outcome is a proposal awaiting a
 * human decision.
 */
export async function runRepairLoop({
  diagnose,
  propose,
  verify,
  securityAudit,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  onEvent = () => {},
} = {}) {
  for (const [name, fn] of Object.entries({ diagnose, propose, verify, securityAudit })) {
    if (typeof fn !== "function") {
      throw new TypeError(`${name} must be a function`);
    }
  }
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new TypeError("maxAttempts must be a positive integer");
  }

  const trace = [];
  const record = (event) => {
    trace.push(event);
    onEvent(event);
  };

  const failure = await diagnose({ attempt: 0 });
  if (!failure) {
    record({ type: "healthy" });
    return { status: "healthy", attempts: 0, trace };
  }

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    record({ type: "attempt", attempt, failure });

    const proposal = await propose({ attempt, failure });
    if (!isProposal(proposal)) {
      record({ type: "no_proposal", attempt });
      return { status: "escalated", reason: "NO_PROPOSAL", attempts: attempt, trace };
    }

    let target;
    try {
      target = assertProposablePath(proposal.path);
    } catch (error) {
      if (error instanceof AgentGuardrailError) {
        record({
          type: "protected_path",
          attempt,
          path: proposal.path,
          code: error.code,
        });
        return {
          status: "escalated",
          reason: error.code,
          detail: error.message,
          attempts: attempt,
          trace,
        };
      }
      throw error;
    }

    if (containsSecret(proposal.content)) {
      record({ type: "secret_detected", attempt, path: target });
      continue;
    }

    const verification = await verify({
      attempt,
      proposal: { ...proposal, path: target },
    });
    if (!verification?.passed) {
      record({ type: "verify_failed", attempt, details: verification?.details ?? null });
      continue;
    }

    const audit = await securityAudit({
      attempt,
      proposal: { ...proposal, path: target },
    });
    if (!audit?.passed) {
      record({ type: "audit_failed", attempt, findings: audit?.findings ?? [] });
      continue;
    }

    record({ type: "ready_for_review", attempt, path: target });
    return {
      status: "ready_for_review",
      attempts: attempt,
      proposal: { ...proposal, path: target },
      trace,
      requiresHumanApproval: true,
    };
  }

  record({ type: "escalated", reason: "MAX_ATTEMPTS", attempts: maxAttempts });
  return { status: "escalated", reason: "MAX_ATTEMPTS", attempts: maxAttempts, trace };
}
