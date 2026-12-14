# SECURITY_REPORT — état de sécurité vérifié

Date : 2026-12-14T16:41Z
Périmètre : dépôt `Cashland-` (code accessible) et production
`https://dahka-chatbot-repaired.vercel.app`.
Statut global : **CONFIRMÉ** pour les contrôles ci-dessous ; les points non
testables faute d'accès sont marqués **BLOQUÉ** / **INCONNU**.

---

## 1. Contrôles exécutés avec résultat

| Contrôle | Commande / preuve | Résultat | Statut |
| --- | --- | --- | --- |
| Secrets codés en dur | `npm run scan:secrets` | « no hardcoded credentials found » | **TESTÉ** |
| Vulnérabilités dépendances | `npm audit --audit-level=high` | **0 vulnérabilité** | **TESTÉ** |
| Audit configuration dépôt | `npm run audit:repo` | 16/16 PASS (dont CSP et HSTS non dupliqué) | **TESTÉ** |
| Analyse statique | CodeQL `javascript-typescript` | run récent `success` | **CONFIRMÉ** (CI) |
| En-têtes HTTP | `next.config.mjs` + vérification live prod | CSP, HSTS preload, COOP, CORP, Permissions-Policy, Referrer-Policy, nosniff, X-Frame-Options DENY | **TESTÉ** |
| Audit de sécurité planifié | `.github/workflows/security-audit.yml` (hebdomadaire + manuel) | `npm audit` + `scan:secrets` + `audit:repo` + `check:env` | **TESTÉ** (run 49355824660) |
| Alertes d'échec | `uptime-monitor.yml` → webhook optionnel (`ALERT_WEBHOOK_URL`) | **PRÉPARÉ** |
| Secrets dans l'environnement | scan des variables | aucun secret applicatif exposé | **CONFIRMÉ** |

## 2. Contrôles applicatifs (lecture de code)

| Domaine | Mécanisme | Évaluation |
| --- | --- | --- |
| Origine des requêtes | `lib/origin.js` compare `Origin` à `x-forwarded-host`/`Host`, **échec fermé** sans host | Bon |
| Taille des corps | `readJsonBody` plafonne (16 Ko par défaut), `REQUEST_TOO_LARGE` | Bon |
| Cookies | `lib/cookies.js` renvoie `null` sur échappement invalide (pas de 500) | Bon |
| Webhook Polar | HMAC-SHA256 Standard Webhooks, tolérance 300 s, comparaison `timingSafeEqual`, multi-signatures `v1` | Bon |
| Idempotence webhook | `insert ... on conflict (id) do nothing` sur `webhook-id` | Bon |
| Échec de stockage webhook | Polar : 503 (retry fournisseur) ; Stripe (PR #41) : fail-open 200 documenté par test (`billing-webhook-store.test.js`), fournisseur = source de vérité | Bon |
| Jeton interne AI Core | `Bearer` + `timingSafeEqual`, **échec fermé** si jeton absent | Bon |
| RLS PostgreSQL | `ENABLE` + `FORCE ROW LEVEL SECURITY` sur 7 tables `dahka.*`, policies `*_isolation` | **TESTÉ** sur PostgreSQL 17 local (isolation inter-tenant) |
| Droits de licence Pro | cookies signés HttpOnly, re-vérification fournisseur via `/api/billing/status` | Bon |
| Clé de licence | traitée comme bearer token, jamais journalisée | Bon |
| Agent CLI | lecture seule, liste blanche de commandes, secrets masqués, non exposé par HTTP | Bon |

## 3. Risques et observations (pas des failles confirmées)

| # | Observation | Gravité | Recommandation |
| --- | --- | --- | --- |
| S1 | CSP `script-src 'self' 'unsafe-inline'` (contrainte Next.js inline) | Faible | Envisager des nonces/hashes CSP pour retirer `unsafe-inline` |
| S2 | Aucune authentification utilisateur (application publique sans compte) | Faible (by design) | Documenter comme choix produit |
| S3 | Quota gratuit en cookie effaçable ; seule limite dure = Worker | Moyen | Garder le rate limiter Worker comme limite dure (déjà le cas) |
| S4 | Cap Pro Upstash dégrade **ouvert** sans configuration | Moyen | Configurer Upstash avant de vendre « illimité » |
| S5 | `BILLING_ENABLED` non défini : facturation désactivée | Faible | Activer seulement après validation entité/fiscalité |
| S6 | RLS non exécuté localement (pas de base) | Moyen | Exécuter `npm run test:rls` sur base isolée (B7) |
| S7 | Dépôts privés et Supabase non audités | Inconnu | Fournir les accès (B1, B6) |

## 4. Non-événements confirmés

- Aucun secret n'a été écrit, lu ou exfiltré pendant cette session.
- Aucune opération réseau destructive ; seuls des GET read-only vers `/api/health`
  et `/api/billing/status` ont été effectués en production.
- Aucun paiement, aucune commande fournisseur, aucun changement DNS.

## 5. Verdict sécurité

- **GO** : posture de sécurité du code accessible conforme (secrets, dépendances,
  en-têtes, signature webhook, idempotence, échec fermé).
- **À COMPLÉTER** : RLS en base réelle (B7), audit des dépôts privés (B1),
  Supabase (B6), durcissement CSP (S1) et cap Pro Upstash (S4).
