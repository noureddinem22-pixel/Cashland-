# Runbook d'auto-réparation borné

Ce runbook décrit la boucle de diagnostic et de correction du dépôt. Elle est
**bornée**, **fail-closed** et **sans déploiement automatique** : le meilleur
résultat possible est une proposition de patch en attente d'une décision humaine.

## Boucle

```mermaid
flowchart TD
    A["Application en production"] --> B["Diagnostic automatique<br/>npm run repair"]
    B --> C{"Anomalie détectée ?"}
    C -->|Non| Z["Clôture, journal"]
    C -->|Oui| D["Qualifier l'erreur<br/>logs, commit déployé, smoke"]
    D --> E["Rechercher les solutions<br/>lecture seule, fichiers cités"]
    E --> F["Créer une branche + commit de sauvegarde"]
    F --> G["Proposer le correctif<br/>.agent-sandbox/proposals/"]
    G --> S["Scan secrets + audit<br/>avant tout test"]
    S -->|Secret ou CVE| E
    S -->|OK| H["Appliquer sur la branche"]
    H --> I["Tests automatiques<br/>npm run check + E2E"]
    I --> J{"Tests réussis ?"}
    J -->|Non| N{"Tentatives < 3 ?"}
    J -->|Oui| K["Audit sécurité<br/>scan:secrets, audit:repo, diff"]
    K --> L{"Validation technique ?"}
    L -->|Non| N
    L -->|Oui| M["Ouvrir une PR<br/>périmètre et justification"]
    N -->|Oui| E
    N -->|Non| X["Escalade humaine<br/>arrêt de la boucle"]
    M --> O["Revue humaine<br/>décision du propriétaire"]
    O -->|Refus| E
    O -->|Approbation| P["Déploiement manuel<br/>vercel-deploy.yml"]
    P --> Q["Vérification post-déploiement<br/>verify:prod --expect-commit"]
    Q -->|Échec| R["Rollback<br/>promotion du déploiement précédent"]
    R --> X
    Q -->|Succès| Z
```

## Étapes et commandes

| Étape | Commande | Ce que l'étape garantit |
| --- | --- | --- |
| Diagnostic | `npm run repair` | Tests, lint, scan secrets, audit repo, env et build, dans une liste blanche exacte |
| Rapport machine | `npm run repair -- --json` | Sortie stable pour un pipeline |
| Recherche | `npm run agent -- --goal "..."` | Lecture seule, fichiers cités, aucun accès réseau |
| Proposition | outil `propose_patch` | Écrit sous `.agent-sandbox/proposals/<horodatage>/`, jamais dans le code |
| Application | `git switch -c fix/<sujet>` puis édition | Le patch n'est jamais appliqué automatiquement |
| Tests | `npm run check` | Tests + build, donc type-check |
| Audit sécurité | `npm run scan:secrets`, `npm run audit:repo`, `npm run lint` | Aucun secret, aucune dépendance interdite |
| Revue | PR avec périmètre et justification | Décision du propriétaire, jamais de merge automatique |
| Déploiement | `vercel-deploy.yml` (manuel) | Déploiement sur décision humaine |
| Vérification | `npm run verify:prod -- --expect-commit <sha> --chat` | Santé, commit déployé, en-têtes, robots, tarification, chat |
| Rollback | promotion du déploiement Vercel précédent ou `npx vercel rollback` | Retour arrière sans migration de base |

## Garde-fous

- **Budget d'essais** : 3 tentatives (`DEFAULT_MAX_ATTEMPTS`), puis escalade. Aucune
  boucle infinie, aucune oscillation silencieuse.
- **Chemins protégés** : la boucle refuse de proposer un patch sur
  `lib/billing/pricing.js`, `lib/billing/plans.js`, les modules d'entitlement,
  `lib/accounts/`, `db/migrations/`, `lib/ai-core/worker-target.mjs`, `vercel.json`,
  les workflows de déploiement et tout fichier `.env`. Une modification y change des
  montants facturés, l'isolation des locataires ou la surface déployée : elle exige
  une décision humaine explicite.
- **Secrets avant tests** : un contenu de patch qui déclenche la détection de secrets
  est rejeté avant toute exécution de test, pas après.
- **Pas de déploiement** : `runRepairLoop` ne renvoie jamais `deployed`. Son meilleur
  état est `ready_for_review`, avec `requiresHumanApproval: true`.
- **Chemins** : les propositions doivent rester relatives au dépôt ; les chemins
  absolus et les traversées `..` sont rejetés.

## API

```js
import { runRepairLoop } from "../lib/agent/repair-loop.js";

const result = await runRepairLoop({
  diagnose: async ({ attempt }) => failingCheckOrNull(attempt),
  propose: async ({ attempt, failure }) => ({ path, content, reason }),
  verify: async ({ proposal }) => ({ passed, details }),
  securityAudit: async ({ proposal }) => ({ passed, findings }),
  maxAttempts: 3,
});
// result.status: "healthy" | "ready_for_review" | "escalated"
```

## Limites assumées

- La boucle ne corrige pas seule : elle qualifie, propose et vérifie. L'application du
  patch et le déploiement restent des gestes humains.
- Les secrets, les identités légales et les comptes prestataires ne sont jamais générés
  par l'agent : `npm run license:keygen` reste une action propriétaire, hors dépôt.
- Les tests unitaires simulent `fetch` ; seul `production-smoke.yml` atteste le
  comportement réel du Worker après déploiement.
