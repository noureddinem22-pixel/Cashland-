# ARCHITECTURE — Vue système DAHKA

Date : 2026-12-15. Fondé sur le code de `Cashland-` (11 627 lignes `lib/`+`app/`, 18 routes API) et les docs de `-nexus-v4.`.

## 1. Application principale — `Cashland-` (Next.js 15 App Router)

```
Navigateur ──HTTPS──> Vercel (Next.js) ──fetch──> Worker Cloudflare (modèle + rate limit)
                          │
                          ├─ /api/chat        → proxy chat (max 20 msgs, forward 8, 25s upstream)
                          ├─ /api/health      → statut service + commit + config
                          ├─ /api/billing/*   → DAHKA Billing (Stripe | Polar | manuel)
                          ├─ /api/ai-core/*   → AI Core (inférence / tâches, fail-closed)
                          ├─ /api/catalog     → feed produits (Clic Dino / Shopify)
                          ├─ /api/leads       → capture leads (fail-closed)
                          └─ /api/events      → analytics first-party (allowlist)
                          │
                          └─ PostgreSQL (optionnel) : AI Core (schéma dahka), accounts (dahka_billing)
```

Principes :
- Le Worker Cloudflare possède le modèle et le rate-limit dur ; l'app ne fait que proxifier.
- Les routes API sont fines : valider → mapper erreurs en `code` stables → `Cache-Control: no-store`.
- Pas de base de données ni d'auth obligatoire pour le chat public.

## 2. DAHKA Billing (`lib/billing`, `app/api/billing`)

- **Abstraction fournisseur** : `lib/billing/provider.js` dispatche `checkout`, `return`, `status`, `activate`, `portal` vers Stripe ou Polar sans changer les routes.
- **Plans** : `lib/billing/plans.js` (Free, Pro, Business, Enterprise). Les limites viennent du plan, jamais du client.
- **Entitlements** : cookies signés HMAC-SHA256 (`lib/billing/entitlement.js`, `timingSafeEqual`). `/api/billing/status` reste la source de vérité (provider).
- **Licences Pro** : clé `DAHKA-…` signée, liée à l'abonnement ; mode manuel HMAC (`MANUAL_LICENSES`) hors ligne.
- **Webhooks** : `/api/billing/webhooks` (Stripe, HMAC + Upstash `SET NX EX` idempotence) et `/api/billing/webhook` (Polar, Standard Webhooks). Persistance optionnelle `dahka_billing.webhook_events` si `ACCOUNTS_ENABLED=true` + `DATABASE_URL`.
- **Quotas** : `BILLING_ENFORCEMENT=true` → quota gratuit par navigateur + cap Pro serveur via Upstash ; dégradation ouverte si Upstash absent (Worker = limite dure).

## 3. AI Core (`lib/ai-core`, `app/api/ai-core`)

- Sous-système **fail-closed** avec injection de dépendances (handlers testables avec pool/fetch factices).
- Inférence : exige `AI_CORE_INTERNAL_TOKEN` + `AI_CORE_INFERENCE_ENABLED=true`.
- Tâches : exige `AI_CORE_INTERNAL_TOKEN` + `AI_CORE_DATABASE_ENABLED=true` + `DATABASE_URL`.
- Autorisation : `actorSubject` doit venir d'un fournisseur d'identité serveur de confiance ; appartenance revérifiée en PostgreSQL par transaction (`lib/ai-core/auth.js`, comparaison `timingSafeEqual`).
- Worker d'inférence : prod épinglé au Worker live (`lib/ai-core/worker-target.mjs`) ; preview isolé exige `DAHKA_AI_WORKER_URL` (`*.workers.dev`).
- Registre `config/ai-core/agents.json` : tous les agents désactivés, lecture seule, actions sensibles sous `requireHumanApprovalFor`.
- Migrations : `db/migrations/0001_ai_core_tenant_runtime.sql` (RLS, `UNIQUE (tenant_id,id)` requis pour les FK composites).

## 4. Plateforme NEXUS / DAHKA ONE UNIVERSE (`-nexus-v4.`)

- `apps/one-universe-catalogue/` : PWA opérateur statique (catalogue public-safe, desk prospects, service worker).
- `apps/google-genai-worker/` : Worker Cloudflare scaffold (`GET /health`, `POST /v1/chat` auth), `AI_ENABLED=false` par défaut.
- `workers/` : `dahka-auto-repair-engine`, `dahka-monitor`, `dahka-repair-guardian` (sources, sans contrat Wrangler complet).
- `ops/catalog.json` : source déclarée — 6 espaces, 15 enregistrements, **tous `publicRelease: false`**.
- Moteur commercial : `src/`, `schemas/commerce/`, `migrations/` — machine à états de commande, provider-neutral, testée ; **pas de service de paiement prod**.

### Cycle commercial invariant (extrait de l'audit NEXUS)

```
offre catalogue → preuve approuvée → intention checkout → commande en attente
→ événement fournisseur → règlement vérifié → entitlement/licence
→ preuve de livraison → réconciliation payout → revenu net
```

Invariants : montant/devise/fiscalité côté serveur ; événements signés + idempotence ; aucun entitlement ni revenu avant règlement ; credentials test/live séparés ; remboursements/contestations explicites ; revenu net de frais et FX horodaté.

## 5. Frontières de confiance

| Frontière | Contrôle |
| --- | --- |
| Navigateur → API | Vérif origine (`Origin` vs `x-forwarded-host`/`Host`), fail-closed si en-têtes absents |
| API → Worker Cloudflare | Jamais `cf-connecting-ip` (403) ; `x-forwarded-for` vérifié |
| Webhooks provider → app | HMAC/Standard-Webhooks + `timingSafeEqual` + idempotence |
| Client → plan/entitlement | Jamais de plan fourni par le client ; re-dérivé du catalogue |
| Service → AI Core | Jeton interne `timingSafeEqual`, identité serveur, re-check membership SQL |

## 6. Ce qui n'existe pas (à ne pas revendiquer)

- Pas d'API publique, pas de SSO, pas de sièges d'équipe self-service.
- Pas de réponses en anglais (le modèle répond FR/Darija).
- Pas de génération d'images ni de navigation web.
- Pas de service de paiement de production certifié côté NEXUS.
- Pas de multi-tenant cloud complet pour DAHKA OS.
