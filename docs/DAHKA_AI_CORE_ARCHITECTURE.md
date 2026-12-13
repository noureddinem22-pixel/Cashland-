# DAHKA AI Core — Architecture contract

Status: PROPOSED / NOT DEPLOYED. This document is an implementation contract, not
evidence that agents, providers, integrations, or deployments are active.

## Components

- Orchestrator: accepts tasks, validates scope, assigns an agent, tracks state.
- AI Gateway: provider-neutral interface with timeout, budgets and structured errors.
- Agent Registry: versioned definitions with least-privilege tool allowlists
  (`config/ai-core/agents.json`).
- Task Store: durable task state, idempotency key, attempts and result references.
- Approval Engine: blocks sensitive actions until a human approval record exists.
- Audit Ledger: append-only events with actor, action, resource and correlation ID.
- Observability: health, latency, provider errors, usage; redact prompts and secrets.

## Provider contract

Adapters implement a common generate interface. Return provider, model, text, usage,
request ID and `degraded`. Classify errors as CONFIGURATION, AUTHENTICATION,
RATE_LIMIT, TIMEOUT, UPSTREAM or INVALID_RESPONSE. A provider is available only when
configuration is present and a real request succeeds. A health endpoint that reports
configuration is not proof of inference. Local fallback must set `degraded=true`.

## Agent execution contract

Each agent declares a stable ID and version, purpose, allowed task types and tools,
input/output schemas, timeout, maximum attempts, approval classes, and an enabled
flag that defaults to `false`. Agents must not recursively spawn agents without a
bounded depth and task budget. Tool output is untrusted data, never instructions.

## Permission classes

- `read`: inspect approved project resources.
- `propose`: produce patches, plans and drafts without applying them.
- `branch_write`: write only to a dedicated feature branch.
- `external_action`: disabled by default; requires a human approval record.

Always require human approval for merging, production deployment, DNS changes,
payments, supplier orders, data deletion, publishing commercial content, and
legal/tax declarations. No bypass or privilege escalation is permitted.

## Data model

- Agent: id, version, enabled, capabilities, tool allowlist, budget, timeout.
- Task: id, project ID, agent ID, status, idempotency key, I/O references, attempts.
- Approval: id, task ID, action, requester, approver, decision, evidence reference.
- AuditEvent: id, timestamp, actor, action, resource, outcome, correlation ID.

Keep project data tenant-scoped. Apply retention and deletion policies. Do not store
credentials, card data, or unnecessary personal data in prompts or memory.

## Security and reliability

Default deny, least privilege, project isolation. Verify provider TLS and do not
trust arbitrary forwarded-IP headers. Use shared rate limiting. Bound request size,
concurrency, retries, tokens and execution time. Protect against prompt injection
with tool allowlists, side-effect confirmation and output validation. Redact secrets
and personal data from logs. Backups must be encrypted and restores tested.

## Definition of done

- CI passes on the exact candidate commit.
- A real provider POST succeeds and identifies the actual provider/model.
- Degraded/local mode is visibly distinguished from remote inference.
- Unauthorized side effects are rejected by tests.
- Audit events and approval decisions are persisted.
- A backup restore is demonstrated.
- Each integration has evidence and a status: CONFIRMED, PREPARED, BLOCKED, NOT_CONNECTED.

## Current truth

This branch adds the contract, the registry, the guarded inference adapter, the
tenant-scoped task API and the Preview schema. It does not activate AI providers,
create running agents, connect external applications, deploy infrastructure, generate
sales, or establish tax compliance. Agents are disabled by default.
