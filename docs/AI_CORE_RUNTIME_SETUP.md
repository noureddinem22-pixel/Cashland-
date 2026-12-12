# DAHKA AI Core — Runtime setup

## Current runtime routes

- `GET /api/ai-core/health`: reports registry-only readiness, not provider inference.
- `GET /api/ai-core/agents`: returns the versioned registry and actual enabled flags.
- `POST /api/ai-core/inference`: guarded Cloudflare Worker adapter. It requires both an internal bearer token and an explicit enable flag.

## Required server-side environment

| Variable | Purpose | Safe initial value |
|---|---|---|
| `AI_CORE_INTERNAL_TOKEN` | Private caller authentication | Generate a unique high-entropy secret; store only in Vercel server-side Environment Variables |
| `AI_CORE_INFERENCE_ENABLED` | Explicit inference gate | `false` until the preview has been reviewed |
| `DAHKA_AI_WORKER_URL` | Dedicated Preview Worker base URL | Required in Preview; use an isolated HTTPS `workers.dev` endpoint, never the live Worker |

Never put the token in browser code, Git, logs, a public URL, or a chat message. Do not reuse a Shopify, GitHub, Cloudflare, or payment credential.

## Environment isolation

- Production is pinned in code to the existing live Worker endpoint.
- Preview and local development require an explicit `DAHKA_AI_WORKER_URL`.
- Preview rejects the live Worker endpoint, HTTP URLs, and non-`workers.dev` hosts.
- If the dedicated Preview Worker is absent or invalid, inference returns HTTP 503 `PREVIEW_WORKER_NOT_CONFIGURED`; it never falls back to production.
- The Preview Worker itself must be separately deployed and protected before enabling Preview inference.

## Controlled activation procedure

1. Configure a dedicated Preview Worker and an access policy appropriate for preproduction.
2. Configure `DAHKA_AI_WORKER_URL` in Vercel Preview only; do not enable or change Production.
3. Configure the token in Vercel Preview environment only; do not enable Production.
4. Keep `AI_CORE_INFERENCE_ENABLED=false` while reviewing the Preview build.
5. After the Preview build is READY, run the integration test from a trusted terminal using the bearer token stored locally in an environment variable. Do not paste the token into chat.
6. Confirm the returned provider, request ID, response content, and `degraded` flag. A local/degraded answer is not proof of remote inference.
7. Keep the 14 registry agents disabled until authentication, provider inference, persistent task storage, audit, and approval enforcement have separate passing tests.
8. Production activation requires a separate explicit approval and rollback plan.

## Example request

```bash
curl -i --max-time 35 -X POST "$PREVIEW_URL/api/ai-core/inference" \
  -H "Authorization: Bearer $AI_CORE_INTERNAL_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{"messages":[{"role":"user","content":"Réponds uniquement : TEST IA OK"}]}'
```

Expected safe behavior before configuration:
- Missing token: HTTP 503 `AI_CORE_AUTH_NOT_CONFIGURED`.
- Invalid token: HTTP 401 `UNAUTHORIZED`.
- Inference flag false: HTTP 403 `AI_CORE_INFERENCE_DISABLED`.
- Dedicated Preview Worker missing or invalid: HTTP 503 `PREVIEW_WORKER_NOT_CONFIGURED`.

## PostgreSQL Preview schema

A versioned migration is stored at `db/migrations/0001_ai_core_tenant_runtime.sql`.

The migration is intended for the isolated Neon Preview branch only. It creates the `dahka` schema with tenants, tenant memberships, projects, tasks, approvals, agent runs, append-only audit events, and a migration ledger. Tenant-scoped tables have PostgreSQL Row Level Security enabled and forced.

The Vercel Preview environment must use a restricted database role scoped to the `dahka` schema. Production variables and the Neon primary branch must remain unchanged during Preview validation.

Every application transaction must set `SET LOCAL dahka.tenant_id` from a tenant membership verified server-side; never trust a tenant ID supplied by the browser or an untrusted caller. The current service-token-only task routes still require a dedicated tenant authorization review before multi-tenant production use.

## Explicit limitations

This adapter is synchronous and does not provide durable task queues, agent scheduling, persistent audit storage, or approval workflows. The Preview database schema may be prepared, but application-to-database connectivity, queue processing, audit writes, approval enforcement, and a real remote inference test must each be proven separately. Do not represent the AI Core as a running multi-agent platform until those pieces and tests are complete.


## Engineering review

Preview isolation is enforced in the AI Core inference route by a dedicated fail-closed worker resolver and automated unit tests. Do not remove this guard or add a live-provider fallback to Preview.
