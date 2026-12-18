# OpenCode — DAHKA engineering integration

## Purpose

OpenCode is an optional local coding agent for engineering work in this repository. It complements the existing `npm run agent` and `npm run repair` tools; it does not replace them or become a public application endpoint.

The existing repository agent remains CLI-only, read-only by default and bounded. OpenCode is an additional developer interface with its own permission controls.

## Scope of this pilot

- Repository: `noureddinem22-pixel/Cashland-`.
- Default agent: built-in `plan`.
- Project configuration: `opencode.jsonc`.
- Specialized agents: `.opencode/agents/`.
- Existing project policy: `AGENTS.md` remains authoritative and unchanged.
- No production deployment, merge, payment, DNS change, database migration or secret update is part of this integration.

## Install and authenticate

1. Install OpenCode using the official instructions: https://opencode.ai/docs/
2. Verify the binary with `opencode --version`.
3. Start OpenCode from the repository root.
4. Run `/connect` and authenticate with a provider supported by OpenCode.
5. Keep provider credentials in OpenCode's local credential store or approved secret manager. Never place them in this repository, a GitHub issue, or Vercel environment variables unless a separate application feature explicitly requires them.

OpenCode is not an LLM provider. A model/provider connection is required before agent tasks can run.

## Safe workflow

1. Start in `plan` and request a read-only inventory.
2. Use `dahka-auditor` for evidence-based repository review.
3. Use `dahka-security` for read-only security review.
4. Use `dahka-repair` to prepare a minimal patch plan.
5. Review the proposed diff and approve edits explicitly.
6. Run the existing checks: `npm ci`, `npm run verify`, and the relevant targeted tests.
7. Keep changes on a feature branch. Request human review before any merge.
8. Production deployment remains a separate owner-approved operation using the documented deployment workflow and post-deployment smoke checks.

## Guardrails

- Reads inside the repository are allowed; edits and shell commands ask first.
- Access outside the workspace is denied.
- Git push, destructive Git reset/clean, recursive deletion, Vercel deploy, Wrangler deploy and live Stripe/Polar setup commands are hard-denied by project policy.
- The agents must not read or print secret values.
- No agent may claim a test, runtime, payment, revenue or deployment succeeded without current evidence.
- Do not expose OpenCode as a public HTTP route or give it production credentials.
- Do not add OpenCode provider keys to Vercel: local OpenCode authentication is separate from the application's server-side AI gateway.

## Android / Termux

This repository's OpenCode configuration is committed as a project-level pilot, but installation and runtime compatibility on Android Termux have not been verified. Do not assume the desktop/Linux installer works unchanged on this phone. Validate the official platform support first; a controlled Linux development host is the fallback.

## Deployment and cost control

This pilot is a Git branch only and does not change production. A push to this branch automatically queued a Vercel Preview deployment; that queued deployment was canceled before completion to preserve the project's limited deployment quota. Branch pushes can therefore trigger previews even without opening a pull request. Avoid repeated or speculative pushes. Open a reviewed PR only after local validation and confirmation that preview deployment capacity is available.

## Evidence status

- Configuration and agent definitions: prepared on this feature branch.
- OpenCode binary installation: not verified.
- Provider authentication: not configured or verified.
- Agent execution: not tested.
- GitHub CI: not run for this branch.
- Vercel Preview: automatically queued by the branch push, then canceled while queued. Production deployment: not triggered.
