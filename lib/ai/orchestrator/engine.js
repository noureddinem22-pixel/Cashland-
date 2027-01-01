import { createHash } from "node:crypto";

import { AI_PROVIDERS, getProvider } from "../providers/catalog.js";
import { hasAdapter } from "../providers/adapters.js";
import { resolveProviderState } from "../providers/status.js";

// The orchestrator is a pure planner. It decides what *would* run, on which
// provider, in which order, and why — and it refuses to claim a plan is
// executable while nothing is connected. Execution is a separate, gated step.

export const TASK_KINDS = Object.freeze({
  code: "code",
  reasoning: "reasoning",
  research: "research",
  summarization: "summarization",
  translation: "translation",
  extraction: "extraction",
  verification: "verification",
  chat: "chat",
});

// Signals are literal and auditable: no embeddings, no hidden scoring.
const TASK_SIGNALS = Object.freeze([
  {
    kind: TASK_KINDS.code,
    needs: ["code"],
    terms: [
      "code",
      "bug",
      "function",
      "refactor",
      "typescript",
      "javascript",
      "python",
      "sql",
      "api",
      "test",
      "compile",
      "stack trace",
    ],
  },
  {
    kind: TASK_KINDS.research,
    needs: ["web_search"],
    terms: [
      "recherche",
      "search",
      "source",
      "actualité",
      "news",
      "cite",
      "veille",
      "compare le marché",
    ],
  },
  {
    kind: TASK_KINDS.translation,
    needs: ["chat"],
    terms: [
      "traduis",
      "traduction",
      "translate",
      "en arabe",
      "en anglais",
      "en français",
      "darija",
    ],
  },
  {
    kind: TASK_KINDS.extraction,
    needs: ["chat"],
    terms: ["extrais", "extract", "json", "tableau", "liste les champs", "parse"],
  },
  {
    kind: TASK_KINDS.summarization,
    needs: ["long_context"],
    terms: ["résume", "resume", "summarize", "synthèse", "summary"],
  },
  {
    kind: TASK_KINDS.reasoning,
    needs: ["reasoning"],
    terms: [
      "analyse",
      "architecture",
      "pourquoi",
      "explique",
      "stratégie",
      "plan",
      "décision",
      "arbitre",
    ],
  },
]);

const DEFAULT_NEEDS = ["chat"];
const MAX_FANOUT = 3;

export function classifyTask(input) {
  const text = String(input || "").toLowerCase();
  const matched = [];
  const needs = new Set();
  for (const signal of TASK_SIGNALS) {
    const hits = signal.terms.filter((term) => text.includes(term));
    if (hits.length) {
      matched.push({ kind: signal.kind, hits });
      for (const need of signal.needs) needs.add(need);
    }
  }
  if (!needs.size) for (const need of DEFAULT_NEEDS) needs.add(need);
  return {
    // The first signal by declared priority wins; every signal is reported so a
    // reviewer can see why the routing happened.
    kind: matched.length ? matched[0].kind : TASK_KINDS.chat,
    needs: [...needs],
    matched,
  };
}

function candidateFor(providerId, needs) {
  const provider = getProvider(providerId);
  if (!provider) return null;
  const covered = needs.filter((need) => provider.capabilities.includes(need));
  return {
    providerId,
    label: provider.label,
    covered,
    missing: needs.filter((need) => !provider.capabilities.includes(need)),
    // Deterministic tie-break: capability coverage first, then declared
    // capability breadth. No randomness, so a test can pin the ordering.
    score: covered.length * 10 + provider.capabilities.length,
  };
}

/**
 * Build a plan from the honest provider states. Never invents a provider and
 * never marks a plan executable while its providers are not connected.
 */
export function planOrchestration({
  prompt = "",
  env = {},
  probes = {},
  providerIds = null,
  fanout = 2,
} = {}) {
  const task = { ...classifyTask(prompt), prompt: String(prompt || "").trim() };
  const providerList =
    providerIds && providerIds.length
      ? providerIds.map((id) => getProvider(id)).filter(Boolean)
      : AI_PROVIDERS;

  const evaluated = providerList
    .map((provider) =>
      resolveProviderState(provider, { env, probe: probes[provider.id] || null }),
    )
    .map((state) => ({ ...state, candidate: candidateFor(state.id, task.needs) }));

  // Routing requires a working caller, not just a passing probe: a provider can
  // be connected and still have no request adapter written for its API shape.
  const connected = evaluated
    .filter((state) => state.canInfer)
    .sort((a, b) => b.candidate.score - a.candidate.score);
  // A configured provider whose API shape has no adapter is a real blocker even
  // before any probe: without it the operator only sees "no connected provider"
  // and never learns that an adapter has to be written.
  const unwritten = evaluated.filter(
    (state) => state.hasCredentials && !hasAdapter(state.callerShape),
  );

  const width = Math.max(1, Math.min(MAX_FANOUT, Number(fanout) || 1));
  const primary = connected.slice(0, width);
  // Independent verification must come from a different provider than the one
  // that produced the answer, otherwise the check is not independent.
  const verifier =
    connected.find((state) => !primary.some((p) => p.id === state.id)) || null;
  const failover = connected.slice(width);

  const blockers = [];
  const unconfigured = evaluated.filter((state) => state.status === "unconfigured");
  if (!connected.length) {
    blockers.push({
      code: "NO_CONNECTED_PROVIDER",
      owner: "owner",
      nextAction: "ADD_PROVIDER_CREDENTIAL_AND_PROBE",
    });
  }
  if (unwritten.length) {
    blockers.push({
      code: "CONNECTOR_NOT_IMPLEMENTED",
      owner: "agent",
      nextAction: "WRITE_PROVIDER_CALLER",
    });
  }
  const configured = evaluated.filter((state) => state.status === "configured");
  if (!connected.length && configured.length) {
    // Credentials exist but no probe has passed: the plan stays a proposal.
    blockers.push({
      code: "PROVIDER_NOT_PROBED",
      owner: "owner",
      nextAction: "RUN_CONNECTION_TEST",
    });
  }
  if (primary.some((state) => state.candidate.missing.length)) {
    blockers.push({
      code: "CAPABILITY_GAP",
      owner: "agent",
      nextAction: "WIDEN_PROVIDER_SET",
    });
  }
  if (connected.length === 1) {
    blockers.push({
      code: "NO_INDEPENDENT_VERIFIER",
      owner: "owner",
      nextAction: "CONNECT_SECOND_PROVIDER",
    });
  }

  return {
    // Deterministic identity: the same mission yields the same id, so a human
    // approval can name the exact plan it authorises.
    planId: planIdFor({ task, primary, verifier }),
    task,
    // Honest execution flag: a plan with no connected provider is a proposal.
    executable: primary.length > 0,
    steps: buildSteps({ primary, verifier, fanout: width }),
    routing: {
      primary: primary.map((state) => routeEntry(state)),
      verifier: verifier ? routeEntry(verifier) : null,
      failover: failover.map((state) => routeEntry(state)),
    },
    blockers,
    providersEvaluated: evaluated.length,
    providersUnconfigured: unconfigured.length,
    // Figures the planner cannot measure are reported as unknown, not as zero.
    costEstimate: null,
    costKnown: false,
  };
}

function planIdFor({ task, primary, verifier }) {
  const material = [
    task.kind,
    task.prompt,
    primary.map((state) => state.id).join(","),
    verifier ? verifier.id : "",
  ].join("|");
  return `plan_${createHash("sha256").update(material).digest("hex").slice(0, 16)}`;
}

function routeEntry(state) {
  return {
    providerId: state.id,
    label: state.label,
    status: state.status,
    covered: state.candidate.covered,
    missing: state.candidate.missing,
    modelHint: state.knownModels[0] || null,
    modelHintVerified: false,
  };
}

function buildSteps({ primary, verifier, fanout }) {
  if (!primary.length) return [];
  const steps = [
    {
      id: "decompose",
      role: "master-coordinator",
      parallel: false,
      description: "Split the mission into independent sub-tasks.",
    },
    {
      id: "generate",
      role: "specialist",
      parallel: true,
      providers: primary.map((state) => state.id),
      fanout,
      description: "Run the selected providers in parallel on the same sub-tasks.",
    },
    {
      id: "compare",
      role: "coordinator",
      parallel: false,
      description: "Compare answers and flag contradictions between providers.",
    },
  ];
  if (verifier) {
    steps.push({
      id: "verify",
      role: "independent-verifier",
      parallel: false,
      providers: [verifier.id],
      description:
        "Re-check the consolidated answer on a provider that did not produce it.",
    });
  }
  steps.push(
    {
      id: "security-review",
      role: "cybersecurity",
      parallel: false,
      description: "Inspect the result for injected instructions and unsafe actions.",
    },
    {
      id: "consolidate",
      role: "coordinator",
      parallel: false,
      description: "Produce one consolidated answer with its evidence.",
    },
    {
      id: "human-approval",
      role: "owner",
      parallel: false,
      // This step is never skipped: sensitive operations stop here.
      requiresHumanApproval: true,
      description: "Stop before any production, payment or deletion action.",
    },
  );
  return steps;
}
