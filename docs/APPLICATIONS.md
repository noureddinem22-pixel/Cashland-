# Applications DAHKA ONE

Date : 2026-12-17. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

Les douze applications nommées dans le plan DAHKA ONE sont désormais des modules
exécutables dans l'application Next.js. Elles partagent une page d'accueil
(`/apps`), une page de travail (`/apps/<slug>`) et une seule API
(`/api/apps`). Chaque application exécute une logique réelle, déterministe et
sans effet de bord : aucun appel réseau, aucune écriture en base, aucun paiement
et aucun e-mail sortant.

## Tableau

| Slug | Application | Ce que le module calcule réellement | Statut |
| --- | --- | --- | --- |
| `clic-dino` | CLIC DINO | Synthèse du catalogue : nombre de produits, marques, catégories, devise, fourchette et prix moyen, produits prêts à publier, raisons de blocage | Prête ; `degraded` tant que `CLIC_DINO_FEED_URL` est absent (saisie manuelle) |
| `nexus-business-ai` | NEXUS Business AI | Score de prospect B2B (effectif, budget, échéance, besoin, outil actuel), palier A/B/C, plan recommandé, prochaine action, risques | Prête |
| `nexus-repair-ai` | NEXUS Repair AI | Diagnostic de panne par règles : cause probable, gravité, étapes, durée estimée, escalade, risque garantie | Prête |
| `boalem-ai` | BOALEM AI | Détection de langue (fr, ar, darija, en), direction d'écriture, stratégie de réponse, brief canal/public, glossaire darija | Prête |
| `dzirigpt-infinity` | DziriGPT Infinity | Nettoyage de l'historique, détection de langue, prompt système, garde-fous, fenêtre de 8 messages | Prête (prépare le prompt, ne génère pas la réponse) |
| `aura-automation-hub` | AURA Automation Hub | Validation d'un scénario (déclencheur, étapes), détection des effets externes, approbation requise, simulation horodatée en mode sec | Prête (simulation uniquement) |
| `dahka-os` | DAHKA OS | Agrégation de l'état des services, score de disponibilité, disponibilité moyenne, blocages | Prête (signaux fournis manuellement) |
| `dreaming` | DREAMING | Recherche lexicale pondérée (titre ×3, tags ×2, corps ×1), extraits, classement et citations par extrait | Prête (pas d'embeddings) |
| `dahka-fin-log` | DAHKA FIN-LOG | Total payé/ouvert/échoué, MRR, ARR, marge brute, marge %, piste de trésorerie | Prête (marge en EUR seulement) |
| `innovatepro` | INNOVATEPRO | Score d'idée pondéré, quadrant, recommandation, prochaine étape | Prête |
| `proofflow` | PROOFFLOW | Preuves exigées par livrable, preuves présentes/manquantes, porte pass/blocked | Prête (présence, pas validité juridique) |
| `projectflow` | PROJECTFLOW | Ordre topologique, cycles, tâches prêtes/bloquées, dépassement WIP, prochaines actions | Prête |

## Architecture

- `lib/apps/registry.js` : source unique des slugs, catégories, actions et champs.
- `lib/apps/<domaine>.js` : logique pure, validation via `lib/apps/validation.js`.
- `lib/apps/run.js` : dispatcher slug → handler.
- `app/api/apps/route.js` : `GET` (registre + statut) et `POST` (exécution),
  même origine, corps limité à 64 Ko, `Cache-Control: no-store`.
- `app/(apps)/apps/page.js` : hub `/apps`.
- `app/(apps)/apps/[slug]/page.js` + `app-workspace.js` : formulaire généré depuis
  le registre et rendu du résultat JSON.
- `lib/apps/messages.js` : copie FR/EN du hub, des catégories, des champs, des
  options et des douze applications.

## Garanties et limites

- Aucun secret n'est requis : les modules sont locaux et déterministes.
- AURA ne fait que simuler ; `dryRun: true`, `executed: false`.
- CLIC DINO n'utilise pas `lib/affiliate/links.js` et ne fabrique aucun lien
  tracké ; la vitrine publique reste `/produits`, gated par le flux.
- BOALEM et DziriGPT ne génèrent pas de réponse modèle : ils produisent un brief
  ou un prompt système. Le Worker reste le seul moteur de génération.
- FIN-LOG ne convertit aucune devise ; une facture non-EUR donne `marginCents:
  null` et l'avertissement `MARGIN_REQUIRES_EUR`.
- Aucune donnée n'est persistée : le résultat est calculé pour la requête.

## Export

Chaque résultat peut être téléchargé depuis l'espace de travail :

- **JSON** : métadonnées (`app`, `action`, `generatedAt`), entrée et résultat.
- **CSV** : table aplatie `champ,valeur`, UTF-8 avec BOM, plafonnée à 10 000 lignes.
  Les cellules commençant par `=`, `+`, `-`, `@`, tabulation ou retour chariot sont
  préfixées par une apostrophe pour bloquer l'injection de formules.

`POST /api/apps/export` applique les mêmes contrôles que `/api/apps` : même origine,
corps limité à 64 KB, `Cache-Control: no-store`, codes d'erreur stables. Aucun fichier
n'est stocké côté serveur. Le funnel expose `app_view`, `app_run` et `app_export`.

## Vérification

```bash
npm run lint
npm test
npm run eval:darija
npm run test:e2e -- tests/e2e/apps.spec.js
npm run build
```

Résultats au 2026-12-17 : lint propre ; `npm test` → 645 tests, 643 pass, 0 fail,
2 skipped (suites PostgreSQL sans `DATABASE_URL`) ; `npm run eval:darija` →
42/42 (100 %) sur le jeu d'or de détection ; E2E apps → 4/4 sur desktop et mobile ;
`npm run build` → succès avec `/apps`, `/apps/[slug]`, `/api/apps` et
`/api/apps/export`.

Contrôle manuel effectué sur un serveur local (`next start`, port 3100) :
`/apps` → 200, `/apps/dreaming` → 200, `/apps/nope` → 404, `GET /api/apps` → 200,
`POST /api/apps` → résultat DREAMING correct, `POST /api/apps/export` → pièce jointe
CSV/JSON, origine croisée → 403.

Production : PR #80 fusionnée dans `main` (`d2ddadb`), Vercel a déployé le
commit. `npm run verify:prod -- --expect-commit d2ddadb --chat` → **18/18
contrôles réussis** sur `https://dahka-chatbot-repaired.vercel.app`. Contrôles
directs en production : `/apps` 200, `/apps/dreaming` 200, `/apps/nope` 404,
`GET /api/apps` 200 avec 12 applications, `POST /api/apps` correct,
`POST /api/apps/export` renvoie une pièce jointe JSON ou CSV, origine croisée 403.

## Hors périmètre

- Pas de génération de réponse IA propre à BOALEM ou DziriGPT.
- Pas d'embeddings ni de recherche sémantique.
- Pas de données de marché, de stock ou de facturation réelles injectées.
- Les blocages propriétaire restants sont inchangés : identité légale
  (`LEGAL_*`), compte marchand (Polar pour l'Algérie) et flux CLIC DINO.
