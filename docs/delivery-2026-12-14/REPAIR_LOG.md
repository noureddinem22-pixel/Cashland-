# REPAIR_LOG — journal des modifications

Date : 2026-12-14T16:41Z
Base : `main` = `df2dc339cf3138fd60646e73fe7de851bce07cda`
Branche : `repair/delivery-2026-12-14`, poussée sur `origin`, **PR #48** ouverte.
Aucune fusion effectuée.

---

## M1 — `AGENTS.md` : version Next corrigée

**Avant**
```
nested under Next 15.5.29. Keep `npm audit --audit-level=high` green.
```
**Après**
```
nested under Next 16.5.1. Keep `npm audit --audit-level=high` green.
```
Motif : `package.json` déclare `"next": "16.5.1"` et la production tourne Next 16.
Statut : **CONFIRMÉ** (édition appliquée). Impact : documentation uniquement.

## M2 — `docs/DEPLOYMENT.md` : état de release réactualisé

Section « Current release state (2026-12-13) » remplacée par
« Current release state (2026-12-14) » :

- `main` : `df2dc33` (docs-only au-dessus de `8fe5a20`).
- Production : `8fe5a20`, **Next.js 16.5.1**, confirmé par `/api/health`.
- Statut Vercel sur `df2dc33` : `failure` (rate limit) — seul le commit docs est
  en attente, le code est déjà déployé.
- Cible de rollback clarifiée.

Statut : **CONFIRMÉ** (édition appliquée). Impact : documentation uniquement.

## M3 — `.github/workflows/uptime-monitor.yml` : nouvelle surveillance

Nouveau workflow :
- déclenchement `schedule` toutes les 30 min + `workflow_dispatch` ;
- vérifie `/api/health` (`status:"ok"`, `ready:true`) ;
- vérifie `/api/billing/status` (plan connu) ;
- test de chat **uniquement** sur `workflow_dispatch` (préserve le quota Worker) ;
- `permissions: contents: read`, `concurrency` anti-chevauchement, timeouts courts.

Validation : YAML parsé sans erreur (`yaml.safe_load`). `npm run audit:repo` reste
16/16. Le workflow n'est actif qu'après push sur GitHub (Actions planifiées).
Statut : **PRÉPARÉ**.

## Non-modifications volontaires (lot initial)

- Aucune modification de `package.json`, `package-lock.json`, du code applicatif,
  des migrations SQL ou des secrets dans le lot initial.
- Aucun changement DNS, aucun paiement, aucune commande fournisseur.

## M4 — Tests RLS exécutés sur PostgreSQL 17 local (CONFIRMÉ)

Installation d'un PostgreSQL 17 local éphémère (apt), base `dahka_test`, jamais la
production. Résultats :
- `npm run test:rls` → **PASS** (isolation inter-tenant).
- `tests/integration/accounts-migration.test.js` → **PASS** (idempotence + RLS).
- `npm test` complet → **349 pass, 0 fail, 0 skipped**.
Statut : **CONFIRMÉ**.

## M5 — PR #48 et PR #41 livrées (CONFIRMÉ)

- **#48** fusionnée (squash `4cb4673`), CI verte, production redéployée.
- **#41** vérifiée indépendamment (349/349, lint/build/format/audit, CodeQL/e2e/
  Vercel verts), puis fusionnée (squash `a4cd229`). Un correctif de fiabilité a été
  testé puis reverté : le test `billing-webhook-store.test.js` documente le fail-open
  volontaire (200 en cas de panne DB).
- Production sur `a4cd229` : `/api/health` 200, `/api/billing/status` `free/disabled`,
  `/pricing` 200. Uptime monitor `49347129550` → **success**.
Statut : **CONFIRMÉ**.

## M6 — Sauvegarde, en-têtes, performance, audit de sécurité (CONFIRMÉ)

- Dump/restauration PostgreSQL 17 local : **8/8 tables**, `pg_restore` OK — **CONFIRMÉ**.
- En-têtes production vérifiés en live : CSP, HSTS `preload`, COOP/CORP,
  Permissions-Policy, Referrer-Policy, `nosniff`, `X-Frame-Options: DENY` — **CONFIRMÉ**.
- Performance read-only : `/api/health` p95 **292 ms** (n=20), `/pricing` p95
  **84 ms** (n=10), **0 échec** — **CONFIRMÉ**.
- PWA : `/manifest.webmanifest` 404, aucun service worker, aucune icône — **ABSENT**.
- RTL : helper `locale→rtl` présent, non câblé au layout — **PARTIEL**.
- Ajout `.github/workflows/security-audit.yml` (hebdomadaire + manuel) — **PRÉPARÉ**.

## M7 — PWA installable (CONFIRMÉ en local)

- `app/manifest.js` (nom, `display: standalone`, thème `#08111f`), icônes
  `icon-192/512`, `maskable-512`, `apple-touch-icon` générées (Pillow).
- Service worker `public/sw.js` passthrough (aucun cache → pas de contenu obsolète),
  enregistré en production via `app/pwa-register.js`.
- Vérifié en build local : `manifest.webmanifest` 200, `sw.js` 200
  (`application/javascript`), icônes 200, liens injectés dans `<head>`.
Statut : **CONFIRMÉ** (local) ; production vérifiée après déploiement.

## M8 — Preuves finales de production (CONFIRMÉ)

- Audit de sécurité planifié : `security-audit.yml` déclenché manuellement, run
  **49355824660** → **success** (`npm audit`, `scan:secrets`, `audit:repo`, `check:env`).
- Smoke production : workflow `Production smoke` sur `main` → **success**
  (aller-retour chat réel avec le Worker).
- PWA en production : `manifest.webmanifest` **200** (`application/manifest+json`),
  `sw.js` **200** (`application/javascript`), icônes **200**.
- Aucune PR ni issue ouverte ; tous les workflows récents sont verts.
Statut : **CONFIRMÉ**.

## M9 — Sauvegarde et rapport automatiques (PRÉPARÉ)

- `db-backup.yml` : `pg_dump -Fc` quotidien vers artefact 14 j ; s'active dès que
  `DATABASE_URL` existe, sinon succès avec notice (pas d'échec bruyant).
- `daily-report.yml` : collecte health/billing/pricing quotidien, résumé de job +
  artefact ; échoue si health non OK ou pricing ≠ 200.
- `uptime-monitor.yml` : alerte webhook optionnelle sur échec (`ALERT_WEBHOOK_URL`).
Statut : **TESTÉ** (daily-report run 49361695535 ; db-backup run 49361701873 en mode
non configuré) ; chemin configuré et alerte webhook **PRÉPARÉS** (secrets requis).

## Vérifications après modifications

| Gate | Résultat | Statut |
| --- | --- | --- |
| `npm test` (avec PostgreSQL 17) | 349 tests, 349 pass, 0 fail, 0 skipped | **TESTÉ** |
| `npm run build` | succès | **TESTÉ** |
| `npm run lint` | succès | **TESTÉ** |
| `npm run format:check` | succès | **TESTÉ** |
| `npm run scan:secrets` | aucune credential | **TESTÉ** |
| `npm run audit:repo` | 16/16 | **TESTÉ** |
| `npm run check:env` | OK | **TESTÉ** |
| `npm audit --audit-level=high` | 0 vulnérabilité | **TESTÉ** |
| YAML du nouveau workflow | valide | **TESTÉ** |
