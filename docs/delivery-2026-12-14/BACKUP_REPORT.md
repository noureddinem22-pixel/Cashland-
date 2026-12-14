# BACKUP_REPORT — sauvegarde et restauration

Date : 2026-12-14T16:41Z
Règle : aucune donnée existante n'est écrasée ; aucune opération destructive.

---

## 1. Ce qui existe et sert de sauvegarde

| Actif | Sauvegarde | Statut |
| --- | --- | --- |
| Code source | Historique git complet + remote GitHub `noureddinem22-pixel/Cashland-` | **CONFIRMÉ** |
| Branches de travail | 30+ branches distantes conservées | **CONFIRMÉ** |
| Configuration CI/CD | `.github/workflows/*` versionnés | **CONFIRMÉ** |
| Migrations SQL | `db/migrations/*.sql` versionnées | **CONFIRMÉ** |
| Secrets | Gérés par GitHub/Vercel, **non** sauvegardés ici (par conception) | **CONFIRMÉ** |

## 2. Ce qui n'existe pas / n'est pas sauvegardé

| Actif | État | Statut |
| --- | --- | --- |
| Base de données de production | Aucune base applicative en production | **CONFIRMÉ** |
| Base AI Core / facturation | Provisionnée localement pour les tests (RLS + migration) | **CONFIRMÉ** (local) |
| Données Supabase | Accès refusé (401) | **INCONNU** |
| Sauvegardes automatiques planifiées | Workflow `db-backup.yml` (quotidien, activé si `DATABASE_URL`, artefact 14 j) | **TESTÉ** (skip) / PRÉPARÉ (actif) |

## 3. Procédures de sauvegarde (3.1 recommandée ; 3.2–3.3 validées en local)

### 3.1 Snapshot git avant toute modification
```bash
cd /workspace/project/Cashland-
git tag -a "backup-$(date -u +%Y%m%dT%H%MZ)" -m "Snapshot avant intervention"
git push origin --tags        # uniquement si le propriétaire l'autorise
```

### 3.2 Sauvegarde base (le jour où une base existe)
```bash
pg_dump --no-owner --format=custom "$DATABASE_URL" > "dahka-$(date -u +%Y%m%d).dump"
```

### 3.3 Test de restauration (base **isolée**, jamais la production)
```bash
createdb dahka_restore_test
pg_restore --no-owner --dbname dahka_restore_test "dahka-YYYYMMDD.dump"
npm run test:rls   # avec DATABASE_URL pointant sur dahka_restore_test
```

## 4. Test de restauration réellement exécuté (PostgreSQL 17 local)

Sur la base locale éphémère `dahka_test` (migration `0001` appliquée) :

```bash
pg_dump -h 127.0.0.1 -U postgres -Fc -f /tmp/dahka_backup.dump dahka_test
createdb dahka_restore_test
pg_restore -h 127.0.0.1 -U postgres -d dahka_restore_test /tmp/dahka_backup.dump
```

Résultats : dump **29 Ko**, `pg_restore` **OK**, **8/8** tables `dahka.*`
restaurées (`agent_runs`, `approvals`, `audit_events`, `projects`,
`schema_migrations`, `tasks`, `tenant_memberships`, `tenants`).
Statut : **CONFIRMÉ** (base locale isolée ; production jamais ciblée).

## 5. État des sauvegardes pendant cette session

- Sauvegarde/restauration PostgreSQL testée sur base locale isolée (**CONFIRMÉ**).
- Aucune donnée supprimée ni écrasée ; la base de production n'a pas été ciblée.
- Le code est sauvegardé par git + GitHub à chaque commit poussé.

## 6. Verdict

- **CONFIRMÉ** : le code est sauvegardé par git + GitHub.
- **CONFIRMÉ** : la sauvegarde/restauration PostgreSQL fonctionne (test local réel).
- **PRÉPARÉ** : sauvegarde automatique planifiée (`db-backup.yml`), activée dès que
  le secret `DATABASE_URL` est fourni par le propriétaire. Le chemin « non configuré »
  est **TESTÉ** (run 49361701873, notice explicite, aucun échec).
