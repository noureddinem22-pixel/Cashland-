# Agent de développement local

Ce module ajoute un agent CLI **local, en lecture seule**, capable d'inspecter le
dépôt, de citer des fichiers et de proposer des patchs. Il n'est **pas** exposé par
l'application Next.js et ne peut pas modifier le code source.

## Pourquoi ces limites

Un agent qui exécute des commandes ou écrit dans le code depuis une route HTTP
publique serait une faille d'exécution de code à distance. Le module est donc :

- utilisable uniquement en ligne de commande ;
- limité à des outils de lecture et à des propositions de patchs ;
- protégé par une liste blanche de commandes ;
- désactivé tant qu'aucune clé LLM n'est configurée.

## Architecture

| Fichier                    | Rôle                                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `lib/agent/guardrails.js`  | Chemins autorisés, liste blanche de commandes, réduction des secrets, limites de taille.          |
| `lib/agent/memory.js`      | Mémoire bornée : nombre de messages et nombre de caractères.                                      |
| `lib/agent/tools.js`       | Outils `list_files`, `read_file`, `search_text`, `project_summary`, `propose_patch`, `run_check`. |
| `lib/agent/llm.js`         | Client OpenAI-compatible, timeout, erreurs stables, aucune clé dans les messages.                 |
| `lib/agent/planner.js`     | Boucle plan/outil/réponse, JSON strict, nombre d'étapes maximal.                                  |
| `lib/agent/repair-loop.js` | Boucle de réparation bornée : 3 essais, chemins protégés, scan secrets, aucun déploiement.        |
| `lib/agent/index.js`       | Façade `createAgent()`.                                                                           |
| `scripts/agent.mjs`        | CLI `npm run agent`.                                                                              |
| `scripts/repair.mjs`       | CLI `npm run repair` : diagnostics en liste blanche et plan de réparation borné.                  |

## Outils

| Outil             | Accès                           | Limite                                    |
| ----------------- | ------------------------------- | ----------------------------------------- |
| `list_files`      | Lecture                         | 200 entrées, profondeur 3.                |
| `read_file`       | Lecture                         | 64 Ko, fichiers texte uniquement.         |
| `search_text`     | Lecture                         | 50 résultats, 256 Ko par fichier.         |
| `project_summary` | Lecture                         | package.json, dossiers, tests, workflows. |
| `propose_patch`   | Écriture dans `.agent-sandbox/` | 200 Ko, jamais dans le code source.       |
| `run_check`       | Exécution locale                | Liste blanche, 120 s, sortie 20 Ko.       |

Les chemins `.git`, `node_modules`, `.next`, `coverage`, `.vercel`, `.env` et
`.agent-sandbox` sont bloqués en lecture. `.env.example` reste lisible.

## Utilisation

```bash
export AGENT_LLM_BASE_URL="https://api.openai.com/v1"
export AGENT_LLM_API_KEY="..."
export AGENT_LLM_MODEL="gpt-4o-mini"

npm run agent -- --goal "Explique le flux de facturation et propose un test manquant"
npm run agent -- --goal "Vérifie que le README décrit les scripts" --checks
npm run agent -- --goal "Propose un correctif pour lib/http.js" --json
```

`--checks` active `run_check`. Sans cette option, l'outil est refusé.

## Réparation bornée

`npm run repair` exécute les diagnostics en liste blanche (tests, lint, secrets,
audit repo, env, build) et imprime un plan de réparation borné. `--json` produit une
sortie stable pour un pipeline.

`runRepairLoop()` dans `lib/agent/repair-loop.js` applique la politique : trois
tentatives maximum, refus des chemins protégés (`lib/billing/pricing.js`,
`lib/billing/plans.js`, `db/migrations/`, `vercel.json`, `.env`, workflows de
déploiement), rejet des propositions contenant un secret avant tout test, et aucun
déploiement automatique. Voir `docs/SELF-HEALING-RUNBOOK.md`.

## Sécurité

- Aucune clé n'est écrite dans le dépôt ; tout passe par l'environnement.
- Les secrets détectés dans les fichiers ou les sorties sont remplacés par
  `[REDACTED:<type>]`.
- Les commandes enfants reçoivent un environnement filtré : les variables
  contenant `KEY`, `TOKEN`, `SECRET`, `PASSWORD`, `COOKIE` ou `AUTH` sont retirées.
- `run_check` utilise `execFile` avec `shell: false` et une liste blanche exacte.
- Les patchs sont écrits dans `.agent-sandbox/proposals/<horodatage>/` et ne sont
  jamais appliqués automatiquement.

## Tests

```bash
node --test tests/agent-*.test.js
```

Les tests couvrent les traversées de répertoire, les fichiers sensibles, la
rédaction des secrets, la mémoire, les outils et la boucle de l'agent.

## Étendre l'agent

1. Ajouter une définition dans `definitions` de `lib/agent/tools.js`.
2. Ajouter un handler qui valide ses arguments et reste dans le root.
3. Ne jamais ajouter d'écriture hors `.agent-sandbox/` ni de commande hors liste
   blanche.
4. Ajouter un test dans `tests/agent-tools.test.js`.

## Limites connues

- Le fournisseur doit exposer une API `/chat/completions` compatible OpenAI.
- L'agent ne modifie pas le code : il produit des propositions à relire.
- Aucun accès navigateur, réseau arbitraire ou base de données.
