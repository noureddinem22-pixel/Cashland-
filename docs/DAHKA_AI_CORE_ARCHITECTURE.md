# DAHKA AI CORE — Architecture and delivery contract

Status: PROPOSED / NOT DEPLOYED
Repository: Cashland-
Branch: feat/dahka-ai-core-foundation

## 1. Purpose
Provide one governed AI integration layer for DAHKA ONE UNIVERSE. This document is an implementation contract, not evidence that agents, providers, integrations, or deployments are already active.

## 2. Logical architecture
- NEXUS Orchestrator: accepts tasks, validates scope, assigns an agent, tracks state and deadlines.
- AI Gateway: provider-neutral interface; selects only configured providers; applies timeout, retry, token/cost budgets and structured errors.
- Agent Registry: versioned definitions with explicit capabilities and least-privilege tool allowlists.
- Task Store: durable task state, idempotency key, owner, timestamps, attempts and result references.
- Knowledge / Memory: project-scoped retrieval; source references and retention policy; no secrets or unrestricted cross-project memory.
- Approval Engine: blocks sensitive actions until a human approval record exists.
- Audit Ledger: append-only event records with actor, action, resource, outcome and correlation ID.
- Observability: health, latency, provider errors, usage and cost; redact prompts and secrets by default.

## 3. Provider contract
Implement adapters behind a common generate interface accepting messages, model, temperature, max output tokens and timeout.
Return provider, model, text, usage, request ID and degraded flag.
Classify errors as CONFIGURATION, AUTHENTICATION, RATE_LIMIT, TIMEOUT, UPSTREAM or INVALID_RESPONSE.
A provider is available only when configuration is present and a real request succeeds. A health endpoint that reports configuration is not proof of inference. Local fallback must always set degraded=true and identify itself as local.
Never hard-code API keys. Read secrets from the deployment secret manager or environment; never log them.

## 4. Agent execution contract
Each agent definition must include stable ID and version, purpose, allowed task types and tools, input/output schemas, timeout, maximum attempts and budget, required approval classes, and enabled flag defaulting to false until validated.
Agents must not recursively spawn agents without a bounded depth and task budget. Tool outputs are untrusted data, never instructions. Every task must be idempotent or declare why it is not.

## 5. Permission classes
- read: inspect approved project resources.
- propose: produce patches, plans and drafts without applying them.
- branch_write: write only to a dedicated feature branch.
- external_action: disabled by default; requires a human approval record.
Always require explicit human approval for merging, production deployment, DNS changes, payments, supplier orders, deleting data, publishing commercial content, and legal/tax declarations. No bypass or privilege escalation is permitted.

## 6. Minimum data model
Agent: id, version, enabled, capabilities, tool allowlist, budget, timeout.
Task: id, project ID, agent ID, status, idempotency key, input/output references, attempts, timestamps.
Approval: id, task ID, action, requester, approver, decision, timestamp, evidence reference.
AuditEvent: id, timestamp, actor, action, resource, outcome, correlation ID, evidence reference.
Keep project data tenant-scoped. Apply retention and deletion policies. Do not store credentials, payment card data, or unnecessary personal data in prompts or memory.

## 7. API outline
- GET /api/ai-core/health — service status only; no inference claim.
- GET /api/ai-core/agents — list registered agents and their actual enabled state.
- POST /api/ai-core/tasks — validate and enqueue a task; require authentication and project authorization.
- GET /api/ai-core/tasks/:id — retrieve task state and evidence.
- POST /api/ai-core/approvals/:id/decision — approval endpoint restricted to authorized humans.
All endpoints require schema validation, authentication, authorization, rate limiting, request IDs and safe error responses. Do not expose internal stack traces.

## 8. Security and reliability requirements
- Default deny; least privilege; project isolation.
- Verify provider TLS and do not trust arbitrary forwarded-IP headers.
- Use shared/distributed rate limiting for multi-instance deployments.
- Bound request size, concurrency, retries, token usage and execution time.
- Protect against prompt injection: tool allowlists, confirmation for side effects, output validation.
- Redact secrets and personal data from logs.
- Backups must be encrypted and restoration tested.
- Add unit, integration, authorization, abuse, provider contract and failure-mode tests.

## 9. Delivery sequence
1. Inspect the existing application structure and runtime before implementation.
2. Add registry schemas and validation tests.
3. Add a single provider adapter and prove a real inference with a POST integration test.
4. Add task persistence and bounded orchestration.
5. Add approval and audit records.
6. Add project-scoped memory only after access controls and retention are tested.
7. Integrate one project at a time (chatbot first); do not mark absent projects as connected.
8. Open reviewable pull requests; require CI and human review before merge.
9. Deploy only after explicit approval and a documented rollback plan.

## 10. Definition of done
- CI passes on the exact candidate commit.
- Provider POST inference succeeds and response metadata identifies the actual provider/model.
- Degraded/local mode is visibly distinguished from remote inference.
- Unauthorized side effects are rejected by tests.
- Audit events and approval decisions are persisted.
- Backup restore is demonstrated.
- Each integration has evidence and status CONFIRMED, PREPARED, BLOCKED, or NOT_CONNECTED.

## 11. Current truth
This branch adds the architecture contract only. It does not activate AI providers, create running agents, connect external applications, deploy infrastructure, generate sales, or establish tax compliance.