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
| `DAHKA_AI_WORKER_URL` | Optional HTTPS Worker base URL | Omit to use the configured default Worker |

Never put the token in browser code, Git, logs, a public URL, or a chat message. Do not reuse a Shopify, GitHub, Cloudflare, or payment credential.

## Controlled activation procedure

1. Configure the token in Vercel Preview environment only; do not enable Production.
2. Keep `AI_CORE_INFERENCE_ENABLED=false` while reviewing the Preview build.
3. After the Preview build is READY, run the integration test from a trusted terminal using the bearer token stored locally in an environment variable. Do not paste the token into chat.
4. Confirm the returned provider, request ID, response content, and `degraded` flag. A local/degraded answer is not proof of remote inference.
5. Keep the 14 registry agents disabled until authentication, provider inference, persistent task storage, audit, and approval enforcement have separate passing tests.
6. Production activation requires a separate explicit approval and rollback plan.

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

## Explicit limitations

This adapter is synchronous and does not provide durable task queues, agent scheduling, persistent audit storage, or approval workflows. Those require a separately selected and configured database and access model. Do not represent the AI Core as a running multi-agent platform until those pieces and a real remote inference test are proven.
