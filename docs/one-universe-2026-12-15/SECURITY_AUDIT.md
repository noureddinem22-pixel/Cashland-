# SECURITY_AUDIT — Revue OWASP ASVS 5.0

Date : 2026-12-15. Portée : `Cashland-` (code vérifié) + posture déclarée NEXUS.
Méthode : lecture de code, `npm audit`, `scan:secrets`, `audit:repo`, en-têtes prod live.

## 1. Résumé exécutif

- **Secrets** : `npm run scan:secrets` → « no hardcoded credentials found ». Seul `.env.example` est suivi par git (aucun `.env` réel).
- **Dépendances** : `npm audit --audit-level=high` → **0 vulnérabilité**. `postcss` épinglé ≥ 8.5.35.
- **Contrôles cryptographiques** : HMAC-SHA256 + `timingSafeEqual` (Stripe, Polar, entitlements, quotas, AI Core).
- **En-têtes HTTP prod** : CSP stricte, HSTS `preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` — vérifiés en live.
- **Risque principal** : la surface *revenu* (billing) est complète mais **désactivée** ; son activation sans secret/legal serait le point de rupture. Voir BLOCKERS.md.

## 2. Mapping ASVS 5.0 (extrait pertinent)

| Chapitre ASVS | Contrôle attendu | Constat `Cashland-` | Verdict |
| --- | --- | --- | --- |
| V1 Encodage & sanitisation | Pas d'injection, validation entrées | `readJsonBody` plafonne le corps (16 Ko), rejette `REQUEST_TOO_LARGE` ; requêtes SQL paramétrées (pg) | PASS |
| V2 Authentification | — | Pas d'auth utilisateur (produit public sans compte) | N/A (assumé) |
| V3 Session | Cookies signés | Entitlements/cookies HMAC-SHA256 signés, `timingSafeEqual` | PASS |
| V4 Contrôle d'accès | Isolation tenant, autorisation serveur | AI Core : jeton interne `timingSafeEqual`, membership revérifiée en SQL par transaction ; plan jamais fourni par le client | PASS |
| V5 Validation/Logique | Anti-CSRF, origine | POST cross-origin rejeté (`Origin` vs `x-forwarded-host`/`Host`, fail-closed) | PASS |
| V6 Cryptographie | Pas de crypto maison, comparaison sûre | `node:crypto`, `timingSafeEqual` partout ; HMAC webhooks | PASS |
| V7 Erreurs & logs | Pas de fuite, codes stables | Erreurs mappées en `code` stables ; pas de stack exposée | PASS |
| V8 Protection données | TLS, secrets hors code | DB SSL `rejectUnauthorized: true` ; secrets en env seulement | PASS |
| V9 Communication | TLS/HSTS | HSTS `max-age=63072000; preload` (Vercel) ; pas de duplication (audit:repo PASS) | PASS |
| V10 Fichiers | Upload/téléchargement | Pas d'upload ; feed catalogue plafonné 512 Ko / 200 produits, URLs `https` | PASS |
| V11 Logique métier | Intégrité transactions | Webhooks signés + idempotence (`SET NX EX`) ; pas de plan depuis le client | PASS |
| V12 API & webhooks | Signature, replay, CORS | Stripe HMAC + Polar Standard Webhooks ; anti-replay Upstash | PASS |
| V13 Configuration | Fail-closed | Billing/AI Core/leads/catalog fail-closed sans env | PASS |
| V14 Isolation données | RLS / tenant | Migration AI Core RLS ; comptes facturation non exposés via anon key (pas de policy publique) | PASS (code) |

## 3. Contrôles vérifiés dans le code (preuves)

- `lib/billing/webhooks.js` : `createHmac("sha256", secret)` + `timingSafeEqual` (Stripe).
- `lib/billing/polar.js` : lecture `webhook-signature` (Standard Webhooks).
- `lib/billing/entitlement.js` : `sign()` HMAC + vérif `timingSafeEqual`.
- `lib/billing/quota.js` : signature quota + `timingSafeEqual`.
- `lib/ai-core/auth.js` : comparaison de jeton à temps constant.
- `lib/http.js` : `readJsonBody` avec `maxBytes`, `REQUEST_TOO_LARGE` (413).
- `lib/ai-core/db.js` : `ssl: { rejectUnauthorized: true }`.

## 4. Risques ouverts (voir BLOCKERS.md)

| ID | Sévérité | Risque | Mitigation actuelle |
| --- | --- | --- | --- |
| SEC-01 | Moyen | Billing désactivé sans `BILLING_COOKIE_SECRET` ≥ 32 car. → pas de vente possible (sûr) mais activation prématurée risquée | Preflight BLOQUE sans secret |
| SEC-02 | Moyen | Quota Pro dégrade **ouvert** sans Upstash | Worker = limite dure ; à alerter |
| SEC-03 | Faible | `/api/health` expose le hash de commit | Accepté (utile au déploiement) |
| SEC-04 | Faible | Légal non configuré (`LEGAL_*`) → pages 404 | Bloque la vente (prévu) |
| SEC-05 | Info | Aucune base de production auditée (RLS non prouvée en prod) | Migration + tests RLS fournis ; à exécuter sur base isolée |
| SEC-06 | Info | 38 branches distantes non fusionnées (surface de revue) | Aucun PR ouvert ; plan de réconciliation |

## 5. Sauvegarde / restauration

- Aucune sauvegarde de base de production n'est vérifiée (pas de base prod accessible). **À tester avant tout lancement billing** : dump + restore sur base jetable, puis vérifier RLS (cf. gotcha AGENTS.md sur le rôle `dahka_rls_app`).

## 6. Verdict sécurité

- **Code applicatif : conforme** aux contrôles ASVS clés pour son périmètre (chat public, billing inactif, AI Core fail-closed).
- **Pas de fuite de secret** constatée.
- **Sécurité de la monétisation : NON PRÊTE en prod** tant que secret, legal et sauvegarde ne sont pas vérifiés (c'est un choix, pas une faille).
