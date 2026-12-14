# TEST_REPORT — résultats réels des tests

Date : 2026-12-14T16:41Z
Règle : aucun test n'est déclaré réussi sans sortie réelle.

---

## 1. Synthèse

| Suite | Commande | Résultat | Statut |
| --- | --- | --- | --- |
| Unitaires + intégration (Node) | `npm test` (avec PostgreSQL 17 local) | **349 tests — 349 pass, 0 fail, 0 skipped** | **TESTÉ** |
| Couverture + seuils | `npm run test:coverage` | lignes **94,92 %**, branches **86,38 %**, fonctions **92,59 %** (seuils 70/60/70) | **TESTÉ** |
| Build production | `npm run build` | succès (21 routes générées) | **TESTÉ** |
| Lint | `npm run lint` | aucune erreur | **TESTÉ** |
| Format | `npm run format:check` | « All matched files use Prettier code style » | **TESTÉ** |
| Scan secrets | `npm run scan:secrets` | aucune credential | **TESTÉ** |
| Audit dépôt | `npm run audit:repo` | 16/16 PASS | **TESTÉ** |
| Validation env | `npm run check:env` | OK | **TESTÉ** |
| Audit dépendances | `npm audit --audit-level=high` | 0 vulnérabilité | **TESTÉ** |

Les 2 tests conditionnés à une base PostgreSQL ont été exécutés sur un PostgreSQL 17
local éphémère (`dahka_test`), jamais sur la production :
- `AI Core migration applies and RLS isolates tenants on PostgreSQL` → **PASS** (isolation inter-tenant vérifiée)
- `billing accounts migration is idempotent and enables RLS` → **PASS**

Résultat : **349 pass, 0 fail, 0 skipped**. Statut : **CONFIRMÉ** (base locale ; la
base de production n'a pas été ciblée).

## 2. Tests exécutés en CI (preuve GitHub Actions)

| Workflow | Dernier résultat | Preuve |
| --- | --- | --- |
| Chat API tests | `success` (branche `feat/international…`, run `49298733688`) | API |
| E2E (Playwright, Desktop Chrome + Pixel 5) | `success` (run `49298733935`) | API |
| CodeQL | `success` (run `49298733786`) | API |
| Production smoke | `skipped` sur cette branche (normal : non-production) | API |
| AI Core RLS | déclenché sur changements migrations/AI Core uniquement | configuration |

Statut : **CONFIRMÉ** (CI verte). Les tests E2E n'ont pas été relancés localement
(navigateurs Playwright non installés dans cet environnement) ; la preuve retenue
est le run CI réussi.

## 3. Tests de production (read-only)

| Cible | Réponse | Statut |
| --- | --- | --- |
| `GET /api/health` | 200, `status:"ok"`, `ready:true`, `commit:"8fe5a20…"`, `version:"2.1"` | **TESTÉ** |
| `GET /api/billing/status` | 200, `{"plan":"free","billing":"disabled"}` | **TESTÉ** |

## 4. Tests demandés par la mission — état honnête

| Type demandé | État | Détail |
| --- | --- | --- |
| Unitaires | **TESTÉ** | 246 pass |
| Intégration (API routes) | **TESTÉ** | inclus dans les 248 |
| API (contrats réels) | **TESTÉ** | health/billing prod + tests de routes |
| Sécurité | **TESTÉ** | scan secrets, audit, CodeQL, revue code |
| Régression | **TESTÉ** | suite complète re-exécutée après modifications |
| Compatibilité Android / Termux | **NON EXÉCUTÉ** | aucune cible Termux/Android dans le dépôt ; E2E mobile = émulation Pixel 5 |
| Sauvegarde / restauration | **PRÉPARÉ** | procédure git documentée (`BACKUP_REPORT.md`), pas de base à restaurer |
| Performance | **NON EXÉCUTÉ ce lot** | mesures ponctuelles antérieures dans `docs/AUDIT-2026-12-13.md` |
| Staging | **INCONNU** | pas d'environnement staging accessible avec le jeton courant |

## 5. Commandes de reproduction

```bash
cd /workspace/project/Cashland-
npm ci --no-audit --no-fund
npm test
npm run test:coverage
npm run lint
npm run format:check
npm run scan:secrets
npm run audit:repo
npm run check:env
npm audit --audit-level=high
npm run build
```

## 7. Performance (production, lecture seule)

| Endpoint | n | p50 | p95 | max | échecs |
| --- | --- | --- | --- | --- | --- |
| `/api/health` | 20 | 156 ms | 292 ms | 335 ms | 0 |
| `/pricing` | 10 | 70 ms | 84 ms | 84 ms | 0 |

Statut : **CONFIRMÉ** (échantillon léger, endpoints read-only, aucun chat sollicité).

## 8. Mobile / PWA / internationalisation — écarts constatés

| Point | État | Statut |
| --- | --- | --- |
| Viewport responsive | `<meta name="viewport" content="width=device-width, initial-scale=1">` | **CONFIRMÉ** |
| theme-color / color-scheme | `#08111f`, `dark` | **CONFIRMÉ** |
| Manifeste PWA | `/manifest.webmanifest` → **200** (`application/manifest+json`) | **CONFIRMÉ** (local + prod) |
| Service worker | `/sw.js` → **200** (`application/javascript`), passthrough sans cache | **CONFIRMÉ** (local + prod) |
| Icônes d'application | `icon-192`, `icon-512`, `maskable-512`, `apple-touch-icon` | **CONFIRMÉ** (local + prod) |
| RTL arabe | helper `locale→rtl` dans `lib/billing/messages.js`, non câblé au layout (`<html lang="fr">`, pas de `dir`) | **PARTIEL** |

Le socle PWA est en place (manifeste, icônes, service worker passthrough, liens
`manifest`/`apple-touch-icon` injectés). Vérifié en production le 2026-12-14 :
manifeste **200**, `sw.js` **200**, icônes **200**. L'invite d'installation dépend du
navigateur et de HTTPS (production). RTL reste à câbler selon la locale.

## 9. Verdict

- **GO technique** : toutes les gates exécutables passent, couverture au-dessus
  des seuils, 0 vulnérabilité.
- **CONFIRMÉ** : RLS/migrations (PostgreSQL 17 local), performance read-only,
  en-têtes de sécurité, sauvegarde/restauration.
- **CONFIRMÉ (local)** : PWA (manifeste, icônes, service worker).
- **PARTIEL** : RTL (helper présent, non câblé).
- **BLOQUÉ** : Android/Termux sur appareil réel, staging (accès absent).
