# DAHKA AI Core — Runtime setup

## Routes

| Route                    | Method   | Purpose                                                              | Gate                                                                        |
| ------------------------ | -------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `/api/ai-core/health`    | GET      | Reports registry-only or database readiness. Never claims inference. | none                                                                        |
| `/api/ai-core/agents`    | GET      | Returns the versioned registry with real enabled flags.              | none                                                                        |
| `/api/ai-core/inference` | POST     | Guarded Cloudflare Worker adapter.                                   | `AI_CORE_INTERNAL_TOKEN` + `AI_CORE_INFERENCE_ENABLED=true`                 |
| `/api/ai-core/tasks`     | POST/GET | Service-to-service task persistence with tenant membership checks.   | `AI_CORE_INTERNAL_TOKEN` + `AI_CORE_DATABASE_ENABLED=true` + `DATABASE_URL` |

All AI Core routes run on the Node runtime, are `force-dynamic`, and return
`Cache-Control: no-store`.

## Server-side environment

| Variable                    | Purpose                                         | Safe initial value                           |
| --------------------------- | ----------------------------------------------- | -------------------------------------------- |
| `AI_CORE_INTERNAL_TOKEN`    | Private caller authentication                   | Unique high-entropy secret, server-side only |
| `AI_CORE_INFERENCE_ENABLED` | Explicit inference gate                         | `false`                                      |
| `AI_CORE_DATABASE_ENABLED`  | Explicit task database gate                     | `false`                                      |
| `DAHKA_AI_WORKER_URL`       | Isolated Preview Worker base URL                | Required in Preview only                     |
| `DATABASE_URL`              | Preview Postgres connection string              | Preview database branch only                 |
| `DATABASE_SSL`              | `require` (default) or `disable` for local only | `require`                                    |

Never put the token in browser code, Git, logs, a public URL, or a chat message.
Do not reuse a Shopify, GitHub, Cloudflare, or payment credential.

## Environment isolation

- Production is pinned in code to the existing live Worker endpoint.
- Preview and local development require an explicit `DAHKA_AI_WORKER_URL`.
- Preview rejects the live Worker, HTTP URLs, credentialed URLs, and non-`workers.dev` hosts.
- If the dedicated Preview Worker is absent or invalid, inference returns
  `503 PREVIEW_WORKER_NOT_CONFIGURED`; it never falls back to production.

## Task API security contract

- Service-to-service only. Never call these endpoints from browser code.
- The bearer token authenticates the trusted backend caller.
- The caller must set `actorSubject` from its verified identity provider session.
  Do not accept it from browser-controlled input without verifying the session first.
- Every read/write checks an active tenant and active membership in
  `dahka.tenant_memberships`, in the same transaction, after setting the
  transaction-local tenant context.
- Task reads also filter by `tenant_id` in SQL. RLS is the primary control; the
  explicit predicate keeps the query safe if RLS is ever bypassed or not applied.
- The database role used by the app must not be a superuser and must not have
  `BYPASSRLS`. `FORCE ROW LEVEL SECURITY` is enabled, so the table owner is also
  subject to the policies.
- Creation requires `owner`, `admin`, or `operator`. Reads allow any active member.
- Idempotency keys are tenant-scoped. Reusing a key with a different task type or
  payload returns `409 IDEMPOTENCY_KEY_CONFLICT`.
- Errors are stable codes; stack traces are never returned.

## Controlled activation procedure

1. Deploy a dedicated Preview Worker and set its access policy.
2. Configure `DAHKA_AI_WORKER_URL` in Vercel Preview only.
3. Configure `AI_CORE_INTERNAL_TOKEN` in Vercel Preview only.
4. Keep both enable flags `false` while reviewing the Preview build.
5. Apply `db/migrations/0001_ai_core_tenant_runtime.sql` to a dedicated Preview
   database branch only, after backup and review. Do not touch production.
6. Run the full `npm run verify` on the exact Preview commit.
7. Test a real inference from a trusted terminal using the token from a local
   environment variable.
8. Confirm provider, request ID, reply content, and `degraded` flag. A local or
   degraded answer is not proof of remote inference.
9. Keep every registry agent disabled until authentication, provider inference,
   persistent tasks, audit, and approval enforcement each have passing tests.
10. Production activation needs a separate explicit approval and rollback plan.

## Explicit limitations

The adapter is synchronous. It does not provide durable queues, agent scheduling,
persistent audit storage, or approval workflows. The schema may be prepared, but
application-to-database connectivity, queue processing, audit writes, approval
enforcement, and a real remote inference test must each be proven separately.
Do not describe the AI Core as a running multi-agent platform until those pieces
and tests exist.
