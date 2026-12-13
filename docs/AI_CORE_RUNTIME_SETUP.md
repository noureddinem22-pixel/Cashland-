# DAHKA AI Core — Runtime setup

## Current runtime routes

- `GET /api/ai-core/health`: reports registry-only readiness, not provider inference.
- `GET /api/ai-core/agents`: returns the versioned registry and actual enabled flags.
- `POST /api/ai-core/inference`: guarded Cloudflare Worker adapter. It requires both an internal bearer token and an explicit enable flag.
- `POST /api/ai-core/tasks` and `GET /api/ai-core/tasks`: internal service-to-service task persistence endpoints. Both require an active tenant membership for the supplied actor.

## Required server-side environment

| Variable | Purpose | Safe initial value |
|---|---|---|
| `AI_CORE_INTERNAL_TOKEN` | Private caller authentication | Generate a unique high-entropy secret; store only in Vercel server-side Environment Variables |
| `AI_CORE_INFERENCE_ENABLED` | Explicit inference gate | `false` until the preview has been reviewed |
| `AI_CORE_DATABASE_ENABLED` | Explicit task database gate | `false` until the Preview database has been migrated and verified |
| `DAHKA_AI_WORKER_URL` | Dedicated Preview Worker base URL | Required in Preview; use an isolated HTTPS `workers.dev` endpoint, never the live Worker |

Never put the token in browser code, Git, logs, a public URL, or a chat message. Do not reuse a Shopify, GitHub, Cloudflare, or payment credential.

## Environment isolation

- Production is pinned in code to the existing live Worker endpoint.
- Preview and local development require an explicit `DAHKA_AI_WORKER_URL`.
- Preview rejects the live Worker endpoint, HTTP URLs, and non-`workers.dev` hosts.
- If the dedicated Preview Worker is absent or invalid, inference returns HTTP 503 `PREVIEW_WORKER_NOT_CONFIGURED`; it never falls back to production.
- The Preview Worker itself must be separately deployed and protected before enabling Preview inference.

## Task API security contract

- These endpoints are service-to-service only. Never call them directly from browser code.
- The bearer token authenticates the trusted backend caller; keep it only in server-side secret storage.
- The caller must set `actorSubject` from its verified identity provider session. Do not accept this value from browser-controlled request fields without independently verifying the session first.
- Every task read/write checks an active tenant and active membership in `dahka.tenant_memberships` within the same transaction and after setting the transaction-local tenant context.
- Task creation requires owner, admin, or operator membership. Read access allows any active member.
- Idempotency keys are scoped to a tenant. Reusing a key with a different task type or payload returns HTTP 409.

## Controlled activation procedure

1. Configure a dedicated Preview Worker and an access policy appropriate for preproduction.
2. Configure `DAHKA_AI_WORKER_URL` in Vercel Preview only; do not enable or change Production.
3. Configure the token in Vercel Preview environment only; do not enable Production.
4. Keep `AI_CORE_INFERENCE_ENABLED=false` and `AI_CORE_DATABASE_ENABLED=false` while reviewing the Preview build.
5. Apply the migration only to a dedicated Preview database branch after backup and review. Do not alter the Neon primary/production branch.
6. Run unit and integration tests on the exact Preview commit.
7. Test a real inference from a trusted terminal using the bearer token stored locally in an environment variable. Do not paste the token into chat.
8. Confirm the returned provider, request ID, response content, and `degraded` flag. A local/degraded answer is not proof of remote inference.
9. Keep all registry agents disabled until authentication, provider inference, persistent task storage, audit, and approval enforcement have separate passing tests.
10. Production activation requires a separate explicit approval and rollback plan.

## Example inference request

```bash
curl -i --max-time 35 -X POST "$PREVIEW_URL/api/ai-core/inference" \
  -H "Authorization: Bearer $AI_CORE_INTERNAL_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{"messages":[{"role":"user","content":"Réponds uniquement : TEST IA OK"}]}'
```

## PostgreSQL Preview schema

A versioned migration is stored at `db/migrations/0001_ai_core_tenant_runtime.sql`.

The migration is intended for the isolated Neon Preview branch only. It creates the `dahka` schema with tenants, tenant memberships, projects, tasks, approvals, agent runs, append-only audit events, and a migration ledger. Tenant-scoped tables have PostgreSQL Row Level Security enabled and forced.

The Vercel Preview environment must use a restricted database role scoped to the `dahka` schema. Production variables and the Neon primary branch must remain unchanged during Preview validation.

Every application transaction must set `dahka.tenant_id` from a tenant membership verified server-side. The service-token-only routes now independently check membership and active tenant state; the actor subject must originate from a trusted backend identity provider.

## Explicit limitations

This adapter is synchronous and does not provide durable task queues, agent scheduling, persistent audit storage, or approval workflows. The Preview database schema may be prepared, but application-to-database connectivity, queue processing, audit writes, approval enforcement, and a real remote inference test must each be proven separately. Do not represent the AI Core as a running multi-agent platform until those pieces and tests are complete.
