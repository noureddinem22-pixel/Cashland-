# Branch triage vs `origin/main`

Generated: 2026-12-15T17:45:07.513Z
Base: `origin/main`

Verdicts:
- **SUPERSEDED**: no file exists only on the branch and no unique patch remains. Safe to close *after* review.
- **REVIEW**: carries branch-only files or unique commits. Needs a human decision.

| Branch | Ahead | Unique commits | Branch-only files | Tip | Verdict |
| --- | ---: | ---: | ---: | --- | --- |
| `chore/ci-hardening-20261213` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `chore/production-deploy-workflow-20261213` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `ci/full-suite-postgres` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `dependabot/npm_and_yarn/globals-17.15.0` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `docs/automation-validation` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `docs/business-alignment` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `docs/evidence-final-2026-12-14` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `docs/final-proofs-2026-12-14` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `docs/final-state-20261213` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `feat/ai-core-clean-20261213` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `feat/organigramme-tb` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `feat/pwa-installable` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `fix/ai-core-rls-postgres` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `fix/chatbot-health-worker-host-20261204` | 1 | 0 | 0 | 2026-12-04 | SUPERSEDED |
| `fix/free-tier-5-per-day` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `fix/pricing-lang` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `fix/production-smoke-environment-20261213` | 1 | 0 | 0 | 2026-12-13 | SUPERSEDED |
| `ops/backup-and-daily-report` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `ops/evidence-and-security-audit` | 1 | 0 | 0 | 2026-12-14 | SUPERSEDED |
| `dependabot/github_actions/actions/checkout-7` | 1 | 1 | 0 | 2026-12-13 | REVIEW |
| `dependabot/npm_and_yarn/eslint/js-10.0.1` | 1 | 1 | 0 | 2026-12-13 | REVIEW |
| `feat/ai-core-preview-worker-isolation-20261212` | 24 | 24 | 3 | 2026-12-12 | REVIEW |
| `feat/dahka-ai-core-foundation` | 19 | 19 | 3 | 2026-12-10 | REVIEW |
| `feat/dev-toolkit-agent-20261213` | 6 | 6 | 0 | 2026-12-13 | REVIEW |
| `feat/international-monetization-20261213` | 9 | 7 | 0 | 2026-12-14 | REVIEW |
| `fix/ai-core-preview-worker-isolation-20261212` | 23 | 23 | 3 | 2026-12-12 | REVIEW |
| `fix/ai-core-tenant-authorization-20261213` | 30 | 30 | 3 | 2026-12-13 | REVIEW |
| `fix/billing-fail-closed-mainline-20261212` | 2 | 2 | 0 | 2026-12-12 | REVIEW |
| `fix/billing-status-fail-closed-20261212` | 2 | 2 | 0 | 2026-12-12 | REVIEW |
| `fix/chat-503-clean` | 4 | 4 | 8 | 2026-12-08 | REVIEW |
| `fix/chat-health-contract-ci` | 10 | 10 | 9 | 2026-12-10 | REVIEW |
| `fix/chat-worker-client-ip-forwarding-20261212` | 2 | 2 | 0 | 2026-12-12 | REVIEW |
| `fix/chatbot-preview-worker-isolation-20261210` | 8 | 8 | 3 | 2026-12-12 | REVIEW |
| `fix/dahka-chatbot-utf8-build` | 8 | 8 | 0 | 2026-12-02 | REVIEW |
| `release/2026-12-13` | 4 | 4 | 0 | 2026-12-13 | REVIEW |
| `repair/chat-api-resilience-2026-12-12` | 11 | 11 | 0 | 2026-12-12 | REVIEW |
| `repair/delivery-2026-12-14` | 2 | 2 | 0 | 2026-12-14 | REVIEW |
| `revenue-engine-2026-12-15` | 6 | 6 | 0 | 2026-12-15 | REVIEW |

Summary: 38 branches — 19 SUPERSEDED, 19 REVIEW.

## Branch-only files needing review
- `feat/ai-core-preview-worker-isolation-20261212`: .github/workflows/ai-core-ci.yml, test/ai-core-inference.test.js, test/ai-core-registry.test.js
- `feat/dahka-ai-core-foundation`: .github/workflows/ai-core-ci.yml, test/ai-core-inference.test.js, test/ai-core-registry.test.js
- `fix/ai-core-preview-worker-isolation-20261212`: .github/workflows/ai-core-ci.yml, test/ai-core-inference.test.js, test/ai-core-registry.test.js
- `fix/ai-core-tenant-authorization-20261213`: .github/workflows/ai-core-ci.yml, test/ai-core-inference.test.js, test/ai-core-registry.test.js
- `fix/chat-503-clean`: lib/ai-provider.mjs, lib/chat-history.mjs, lib/local-assistant.mjs, lib/rate-limit.mjs, tests/ai-provider.test.mjs, tests/chat-health-route.test.mjs, tests/local-assistant.test.mjs, tests/upstream.test.mjs
- `fix/chat-health-contract-ci`: .github/workflows/dahka-chatbot-ci.yml, lib/ai-provider.mjs, lib/chat-history.mjs, lib/local-assistant.mjs, lib/rate-limit.mjs, tests/ai-provider.test.mjs, tests/chat-health-route.test.mjs, tests/local-assistant.test.mjs, tests/upstream.test.mjs
- `fix/chatbot-preview-worker-isolation-20261210`: .github/workflows/chatbot-preview-isolation.yml, lib/worker-target.mjs, test/worker-target.test.mjs

Nothing is closed automatically. Closing a branch is a destructive action that requires owner approval.
