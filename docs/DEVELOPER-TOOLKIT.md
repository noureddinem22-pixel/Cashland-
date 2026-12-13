# Boîte à outils développeur

Le dépôt dispose maintenant d'un socle reproductible : lint, format, couverture,
audit de secrets, audit de dépôt, validation d'environnement, tests navigateur,
agent local, CI et Dependabot.

## Scripts

| Script                  | Commande        | Rôle                                                      |
| ----------------------- | --------------- | --------------------------------------------------------- |
| `npm run dev`           | `next dev`      | Développement local.                                      |
| `npm run build`         | `next build`    | Build de production.                                      |
| `npm start`             | `next start`    | Sert le build.                                            |
| `npm test`              | `node --test`   | Tests unitaires et d'intégration.                         |
| `npm run test:coverage` | Node coverage   | Tests avec seuils de couverture.                          |
| `npm run test:e2e`      | Playwright      | Tests navigateur desktop et mobile avec routes mockées.   |
| `npm run lint`          | ESLint          | Règles JS, JSX et hooks React.                            |
| `npm run format`        | Prettier        | Formate les nouveaux modules.                             |
| `npm run format:check`  | Prettier        | Vérifie le format sans écrire.                            |
| `npm run scan:secrets`  | Script local    | Détecte les secrets en dur.                               |
| `npm run audit:repo`    | Script local    | Vérifie lockfile, CI, en-têtes, docs.                     |
| `npm run check:env`     | Script local    | Valide Stripe, Worker et agent sans afficher les valeurs. |
| `npm run smoke`         | Script local    | Vérifie `/api/health` et, avec `--chat`, un vrai échange. |
| `npm run agent`         | CLI             | Agent local en lecture seule. Voir `docs/AGENT.md`.       |
| `npm run verify`        | Chaîne complète | Format, lint, secrets, audit, env, tests, build.          |
| `npm run check`         | Tests + build   | Raccourci historique.                                     |

## Portes de qualité

`npm run verify` exécute, dans l'ordre :

1. `format:check` sur les modules ajoutés ;
2. `lint` sur tout le dépôt ;
3. `scan:secrets` ;
4. `audit:repo` ;
5. `check:env` ;
6. `npm test` ;
7. `npm run build`.

La CI `Chat API tests` exécute les mêmes portes, puis le smoke réel du Worker sur
`main`. La CI `E2E` installe Chromium et lance les tests sur Desktop Chrome et Pixel 5.

## Tests navigateur

`tests/e2e/chat.spec.js` intercepte `/api/health`, `/api/billing/status` et
`/api/chat`. Les tests vérifient l'envoi d'un message, l'affichage de la réponse et
l'absence de débordement horizontal, sans appeler le Worker réel. Les deux projets
Playwright sont Desktop Chrome et Pixel 5.

```bash
npm run build
npx playwright install chromium
npm run test:e2e
```

## Sécurité

- `scan:secrets` couvre Stripe, GitHub, AWS, Slack, Google, OpenAI, les clés
  privées et les URL de base de données.
- `audit:repo` refuse les fichiers générés suivis par Git et vérifie la CSP.
- CodeQL analyse le JavaScript à chaque PR et chaque semaine.
- Dependabot propose les mises à jour npm et GitHub Actions.
- HSTS reste fourni par Vercel ; le dépôt ne le duplique pas dans `next.config.mjs`.

## Agent local

L'agent est documenté dans `docs/AGENT.md`. Il ne modifie jamais le code source et
n'est pas exposé par l'application. Les propositions sont écrites dans
`.agent-sandbox/proposals/`, ignoré par Git.

## Triage des PR

`docs/PR-TRIAGE-2026-12-13.md` recense les PR ouvertes, leur état, leur
recouvrement avec `main` et la décision recommandée. Aucune PR n'est fermée ou
fusionnée automatiquement.

## Dépannage

| Symptôme              | Cause probable                        | Action                                                              |
| --------------------- | ------------------------------------- | ------------------------------------------------------------------- |
| `format:check` échoue | Nouveau fichier non formaté           | `npm run format`                                                    |
| `lint` échoue         | Variable inutilisée ou règle hooks    | Corriger le code, pas la règle.                                     |
| `scan:secrets` échoue | Secret réel ou faux positif           | Retirer le secret ; sinon ajouter `secret-scan:allow` sur la ligne. |
| `audit:repo` échoue   | Fichier généré suivi ou doc manquante | Corriger le suivi Git ou ajouter la doc.                            |
| `check:env` échoue    | Variable Stripe/agent manquante       | Compléter l'environnement, sans committer les valeurs.              |
| E2E échoue            | Build absent ou port occupé           | `npm run build`, libérer le port 3100.                              |
