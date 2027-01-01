// The 16 specialisation roles of the AI Multiverse. A role is a contract, not a
// running process: it declares what an agent may read, which providers it may
// use and which actions always stop for a human. Nothing here executes.
//
// `providerPolicy` values:
//   any      — any provider whose capabilities cover the role's needs
//   prefer   — the listed providers first, others still allowed as fallback
//   restrict — only the listed providers, no fallback

export const PERMISSION_LEVEL = Object.freeze({
  read: "read",
  propose: "propose",
  execute: "execute",
});

// Actions that can never run without explicit human approval, per role.
const SENSITIVE = Object.freeze([
  "production_write",
  "payment",
  "deletion",
  "dns",
  "secret_access",
]);

export const AGENT_ROLES = Object.freeze([
  {
    id: "master-coordinator",
    label: "MASTER COORDINATOR",
    needs: ["chat", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Decompose a mission, assign sub-tasks, merge results, own the final report.",
    deliverable: "mission plan + consolidated report",
  },
  {
    id: "architect",
    label: "ARCHITECT AI",
    needs: ["reasoning", "long_context"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility: "Design system structure, module boundaries and technology choices.",
    deliverable: "architecture decision record",
  },
  {
    id: "software-engineer",
    label: "SOFTWARE ENGINEER AI",
    needs: ["code", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Implement logic and algorithms; produce reviewable patches, never merge.",
    deliverable: "patch proposal",
  },
  {
    id: "fullstack-developer",
    label: "FULL STACK DEVELOPER AI",
    needs: ["code"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility: "Wire UI to API and data layers; keep the request path thin.",
    deliverable: "end-to-end change proposal",
  },
  {
    id: "cybersecurity",
    label: "CYBERSECURITY AI",
    needs: ["reasoning", "code"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.read,
    responsibility:
      "Review changes for injection, secret leakage, authz gaps and unsafe execution.",
    deliverable: "risk report with severities",
  },
  {
    id: "qa-tester",
    label: "QA TESTER AI",
    needs: ["code"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.read,
    responsibility:
      "Design and run test cases; report coverage and real failures, never a green claim.",
    deliverable: "test plan + results",
  },
  {
    id: "devops",
    label: "DEVOPS AI",
    needs: ["code", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Pipeline, environment and release readiness; deployment needs human approval.",
    deliverable: "release checklist",
  },
  {
    id: "database",
    label: "DATABASE AI",
    needs: ["code", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Schema design and migration review; no destructive statement without approval.",
    deliverable: "migration proposal",
  },
  {
    id: "business-intelligence",
    label: "BUSINESS INTELLIGENCE AI",
    needs: ["reasoning", "long_context"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.read,
    responsibility: "Turn measured data into indicators; label every assumption.",
    deliverable: "indicator report",
  },
  {
    id: "finance-analyst",
    label: "FINANCE ANALYST AI",
    needs: ["reasoning"],
    providerPolicy: "prefer",
    preferredProviders: ["openai", "anthropic", "google"],
    permission: PERMISSION_LEVEL.read,
    responsibility:
      "Read ledgers and margins in their own currency; never invent a rate or a revenue.",
    deliverable: "financial reading",
  },
  {
    id: "ecommerce",
    label: "E-COMMERCE AI",
    needs: ["chat", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Catalogue, supplier and margin analysis; no order or price change without approval.",
    deliverable: "commerce action list",
  },
  {
    id: "seo-marketing",
    label: "SEO AND MARKETING AI",
    needs: ["chat", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Content and acquisition proposals that stay factual about product capabilities.",
    deliverable: "campaign proposal",
  },
  {
    id: "research",
    label: "RESEARCH AI",
    needs: ["web_search", "long_context"],
    providerPolicy: "restrict",
    // Only providers that actually search the live web may answer as research.
    restrictedTo: ["perplexity", "xai", "openai", "google"],
    permission: PERMISSION_LEVEL.read,
    responsibility: "Gather and cite sources; every claim carries its origin.",
    deliverable: "sourced brief",
  },
  {
    id: "legal-documentation",
    label: "LEGAL DOCUMENTATION AI",
    needs: ["long_context", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Draft and review legal text; always states that a lawyer must validate it.",
    deliverable: "document draft",
  },
  {
    id: "customer-support",
    label: "CUSTOMER SUPPORT AI",
    needs: ["chat"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility: "Answer from documented facts; escalate rather than guess.",
    deliverable: "support reply",
  },
  {
    id: "autonomous-repair",
    label: "AUTONOMOUS REPAIR AI",
    needs: ["code", "reasoning"],
    providerPolicy: "any",
    permission: PERMISSION_LEVEL.propose,
    responsibility:
      "Diagnose and propose bounded fixes; never apply, deploy or delete on its own.",
    deliverable: "repair proposal",
  },
]);

export function getRole(id) {
  return AGENT_ROLES.find((role) => role.id === id) || null;
}

/**
 * Which connected providers may serve this role. Returns `{ allowed, rejected }`
 * where `rejected` explains why a provider was excluded, so the control center
 * can show the reason instead of silently dropping it.
 */
export function allowedProvidersFor(roleId, connectedProviderIds = []) {
  const role = getRole(roleId);
  if (!role)
    return { allowed: [], rejected: [{ providerId: null, reason: "UNKNOWN_ROLE" }] };

  const rejected = [];
  let pool = connectedProviderIds;
  if (role.providerPolicy === "restrict") {
    const restricted = role.restrictedTo || [];
    pool = connectedProviderIds.filter((id) => restricted.includes(id));
    for (const id of connectedProviderIds) {
      if (!restricted.includes(id))
        rejected.push({ providerId: id, reason: "ROLE_RESTRICTS_PROVIDER" });
    }
  } else if (role.providerPolicy === "prefer") {
    const preferred = role.preferredProviders || [];
    pool = [
      ...connectedProviderIds.filter((id) => preferred.includes(id)),
      ...connectedProviderIds.filter((id) => !preferred.includes(id)),
    ];
  }
  return { allowed: pool, rejected, policy: role.providerPolicy };
}

const MUTATING_ACTIONS = Object.freeze([
  "write",
  "execute",
  "deploy",
  "merge",
  "publish",
]);

/**
 * Reading is never gated. Anything that changes state is gated, because no role
 * holds `execute` here: an approval step is the only path to a mutation.
 */
export function requiresHumanApprovalFor(roleId, action = null) {
  const role = getRole(roleId);
  if (!role) return true; // fail closed on an unknown role
  if (action === null) return false; // nothing is being attempted yet
  if (SENSITIVE.includes(action)) return true;
  if (MUTATING_ACTIONS.includes(action)) {
    return role.permission !== PERMISSION_LEVEL.execute;
  }
  return false;
}

export function sensitiveActions() {
  return [...SENSITIVE];
}
