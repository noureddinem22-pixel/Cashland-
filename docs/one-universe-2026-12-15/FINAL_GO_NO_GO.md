# FINAL_GO_NO_GO — Décision finale par application

Date : 2026-12-15 (UTC). Fondé uniquement sur des preuves reproductibles.

## Synthèse

| Application | Périmètre | Décision | Justification |
| --- | --- | --- | --- |
| **Chatbot DAHKA** (`Cashland-`) | Chat + pages publiques (déjà en prod) | **GO** | 480 tests 0 fail, build 40 routes, lint/secrets/audit verts, prod live à `ece557e`, en-têtes sécurité OK |
| **DAHKA Billing** (`Cashland-`) | Vente en ligne | **NO-GO** | Preflight BLOCKED (secret, legal, email) ; sandbox bout-en-bout + sauvegarde non prouvés |
| **DAHKA Billing — mode manuel** | Vente de licences hors ligne | **NO-GO (proche)** | Besoin secret ≥32 + `LEGAL_*` + email de vente |
| **AI Core** (`Cashland-`) | Inférence/tâches | **NO-GO** | Gates non configurés ; migration/inférence/audit non prouvés sur base |
| **NEXUS / DAHKA ONE UNIVERSE** (`-nexus-v4.`) | Plateforme complète | **NO-GO** | Foundation ; aucun `publicRelease:true` ; Workers sans contrat deploy |
| **Dépôts doublons/incomplets** | — | **NO-GO** | Vides ou templates ; aucune action (pas de suppression) |

## Preuves clés (rappel)

- `npm ci` → 0 vulnérabilité ; `npm audit --audit-level=high` → 0.
- `npm test` → 478/480 pass, 0 fail, 2 skip (DB).
- `npm run build` → succès, 0 warning.
- `npm run scan:secrets` → clean ; `audit:repo` → 16/16.
- `GET /api/health` prod → `200`, `commit=ece557e…` (= HEAD), `rateLimiterConfigured=true`.
- En-têtes prod → CSP, HSTS preload, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy.
- `billing:preflight` → **BLOCKED** (voulu).

## Conditions de passage à GO (billing)

1. `BILLING_COOKIE_SECRET` ≥ 32 + 6 `LEGAL_*` + `BILLING_SALES_EMAIL`.
2. `stripe:setup --apply` (test mode) + `billing:preflight --check-provider` OK.
3. Démonstration sandbox bout-en-bout (checkout→webhook→entitlement→delivery→refund).
4. Sauvegarde/restauration + RLS validées sur base jetable.
5. Décision TVA/pays fiscal documentée.

## Conditions de passage à GO (NEXUS)

1. Contrats build/deploy Workers.
2. `ops/catalog.json` rafraîchi depuis preuves provider.
3. Adaptateur lecture seule NEXUS + test navigateur Access.
4. Checkout sandbox démontré (test data only).

## Déclaration

Aucun revenu, client, paiement ou déploiement n'est affirmé au-delà de ce qui est prouvé ci-dessus. La production actuelle reste celle déjà déployée (`ece557e`) ; cette session n'a rien déployé ni fusionné.
