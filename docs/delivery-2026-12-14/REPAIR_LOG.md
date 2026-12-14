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

## Non-modifications volontaires

- Aucune modification de `package.json`, `package-lock.json`, du code applicatif,
  des migrations SQL ou des secrets.
- Aucune fusion/fermeture de PR.
- Aucun push, aucun changement DNS, aucun paiement.

## Vérifications après modifications

| Gate | Résultat | Statut |
| --- | --- | --- |
| `npm test` | 248 tests, 246 pass, 0 fail, 2 skipped | **TESTÉ** |
| `npm run build` | succès | **TESTÉ** |
| `npm run lint` | succès | **TESTÉ** |
| `npm run format:check` | succès | **TESTÉ** |
| `npm run scan:secrets` | aucune credential | **TESTÉ** |
| `npm run audit:repo` | 16/16 | **TESTÉ** |
| `npm run check:env` | OK | **TESTÉ** |
| `npm audit --audit-level=high` | 0 vulnérabilité | **TESTÉ** |
| YAML du nouveau workflow | valide | **TESTÉ** |
