# REPAIR_PLAN — plan de réparation

Date : 2026-12-14T16:41Z
Principe : changement minimal, preuve à chaque étape, aucune opération destructive.

---

## 1. Réparations réalisées (dans ce lot)

| # | Objet | Type | Statut |
| --- | --- | --- | --- |
| R1 | Corriger la dérive de version dans `AGENTS.md` (Next 15.5.29 → 16.5.1) | Documentation | **CONFIRMÉ** (édité) |
| R2 | Corriger l'état de release dans `docs/DEPLOYMENT.md` (production `8fe5a20`, Next 16.5.1, rate limit expliqué) | Documentation | **CONFIRMÉ** (édité) |
| R3 | Ajouter une surveillance de disponibilité `.github/workflows/uptime-monitor.yml` | Automatisation | **PRÉPARÉ** (fichier écrit, actif après push) |

## 2. Réparations hors code (actions propriétaire)

| # | Objet | Blocage | Statut |
| --- | --- | --- | --- |
| P1 | Configurer `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | B3 | **BLOQUÉ** |
| P2 | Déconnecter `dahka-commerce-guardian-pilot` (cause du rate limit) | B4 | **BLOQUÉ** |
| P3 | Configurer `VERCEL_DEPLOY_HOOK_URL` (repli de déploiement) | B5 | **BLOQUÉ** |
| P4 | Fournir un jeton GitHub scope `repo` pour auditer les dépôts privés | B1/B2 | **BLOQUÉ** |
| P5 | Fournir un `SUPABASE_ACCESS_TOKEN` valide | B6 | **BLOQUÉ** |
| P6 | Fournir une base PostgreSQL isolée pour les tests RLS | B7 | **BLOQUÉ** |
| P7 | Compte marchand + clés Sandbox pour activer la facturation | B8 | **BLOQUÉ** |
| P8 | Fournir les accès Shopify/Base44/Railway/Neon | B9 | **INCONNU** |

## 3. Réparations conditionnées à l'accès au code

| # | Objet | Condition | Statut |
| --- | --- | --- | --- |
| C1 | Auditer/réparer `-nexus-v4.` et les 9 dépôts privés | Accès B1 | **BLOQUÉ** |
| C2 | Finaliser les 12 applications de la Phase 4 | Code source disponible | **BLOQUÉ / INCONNU** |
| C3 | Fusionner la PR #41 (facturation internationale) | Validation explicite du propriétaire | **PRÉPARÉ** |

## 4. Ordre recommandé

1. P1 + P2 + P3 (débloque CI/CD et supprime la cause du rate limit).
2. P4 (débloque l'audit des dépôts privés et donc C1/C2).
3. P6 (débloque les tests RLS, dernière gate non exécutée).
4. Revue + fusion de #41 (C3) après décision propriétaire.
5. P7 (facturation) seulement après validation entité/fiscalité.

## 5. Non-objectifs explicites

- Aucune suppression de dépôt, aucune réécriture d'historique.
- Aucun changement DNS.
- Aucun paiement réel, aucune commande fournisseur.
- Aucune fusion de PR sans validation.
- Aucune revendication de production « opérationnelle » au-delà de ce que
  `/api/health` prouve.
