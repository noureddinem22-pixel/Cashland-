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
| Base AI Core / facturation | Non provisionnée (tests RLS sautés) | **BLOQUÉ** (B7) |
| Données Supabase | Accès refusé (401) | **INCONNU** |
| Sauvegardes automatiques planifiées | Aucun workflow de sauvegarde | **ABSENT** |

## 3. Procédure de sauvegarde recommandée (préparée, non exécutée)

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

## 4. État des sauvegardes pendant cette session

- Aucune sauvegarde de base n'a été créée (pas de base, pas de `DATABASE_URL`).
- Aucune donnée n'a été supprimée ni écrasée.
- Les modifications de cette session sont **locales et non commitées** ; l'état
  d'origine est intact dans `git` (`git status` reflète uniquement les fichiers
  ajoutés/modifiés listés dans `REPAIR_LOG.md`).

## 5. Verdict

- **CONFIRMÉ** : le code est sauvegardé par git + GitHub.
- **BLOQUÉ** : la sauvegarde/restauration de base ne peut pas être testée sans
  base (B7).
- **PRÉPARÉ** : procédures 3.1–3.3 prêtes à exécuter dès qu'une base existe.
