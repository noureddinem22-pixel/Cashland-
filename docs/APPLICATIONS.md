# Applications DAHKA ONE

Date : 2026-12-17, finition revue le 2026-12-26. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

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
| `nexus-repair-ai` | NEXUS Repair AI | Diagnostic de panne par règles : cause probable, causes secondaires, gravité, étapes, durée estimée, escalade, risque garantie ; fumée/batterie gonflée et dégât des eaux = risque sécurité escaladé | Prête |
| `boalem-ai` | BOALEM AI | Détection de langue (fr, ar, darija, en) et d'intention, direction selon l'écriture réelle, stratégie de réponse, brief canal/public, glossaire darija, brouillon de réponse par gabarit étiqueté `source: template` | Prête (brouillon déterministe, pas de génération modèle) |
| `dzirigpt-infinity` | DziriGPT Infinity | Nettoyage de l'historique, détection de langue et d'écriture (direction selon le script), prompt système, garde-fous, fenêtre de 8 messages, réponse de repli gabarit étiquetée non générée par modèle | Prête (prépare le prompt, ne génère pas la réponse) |
| `aura-automation-hub` | AURA Automation Hub | Validation d'un scénario (déclencheur, étapes), détection des effets externes, approbation requise, simulation horodatée en mode sec ; `executeAutomation` côté serveur uniquement (mode live explicite, approbation, hôtes autorisés, émetteurs injectés) | Prête (API publique en simulation ; exécution réelle non exposée) |
| `dahka-os` | DAHKA OS | Agrégation de l'état des services, score de disponibilité, disponibilité moyenne, blocages, prochaine action ; « operational » exige un parc entièrement sain (disponibilité ≥ 99 % partout, jamais de bloqueur masqué), doublons rejetés | Prête (socle interne, signaux fournis manuellement ; page `/dahka-os` hors index) |
| `dreaming` | DREAMING | Recherche lexicale pondérée (titre ×3, tags ×2, corps ×1), correspondance par mot entier ou préfixe, extraits, classement et citations par extrait | Prête (pas d'embeddings) |
| `dahka-fin-log` | DAHKA FIN-LOG | Total payé/ouvert/échoué, MRR, ARR, marge brute, marge %, combustion nette, piste de trésorerie sur combustion nette (`null` si rentable), taux d'encaissement, alerte piste < 6 mois | Prête (marge et combustion nette en EUR seulement) |
| `innovatepro` | INNOVATEPRO | Score d'idée pondéré sur une vraie échelle 0–100, quadrant, recommandation, prochaine étape ; mode `portfolio` branché sur l'API et l'espace : `rankIdeas` classe un portefeuille d'idées de façon déterministe (score décroissant, puis titre) | Prête |
| `proofflow` | PROOFFLOW | Preuves exigées par livrable, libellés FR acceptés, preuves présentes/manquantes/inconnues, complétude %, porte pass/blocked ; documentation complète dans `docs/PROOFFLOW.md` | Prête (présence, pas validité juridique ; produit Stripe 49 € au catalogue, 0 vente prouvée) |
| `projectflow` | PROJECTFLOW | Ordre topologique, cycles, incohérences (tâche terminée avant sa dépendance), tâches prêtes/bloquées, dépassement WIP, chemin critique du travail restant, prochaines actions ; dépendances invalides rejetées | Prête |

Documentation par application (finition 2026-12-26) : `docs/DREAMING.md`, `docs/DAHKA-OS.md`, `docs/CONTROL-TOWER.md`, `docs/DZIRIGPT.md`, `docs/AURA.md`, `docs/FIN-LOG.md`, `docs/PROJECTFLOW.md`, `docs/PROOFFLOW.md`, `docs/NEXUS-REPAIR.md`. Verrouillages : `tests/finition-groupe-c.test.js`, `tests/finition-code-b.test.js`.

## Architecture

- `lib/apps/registry.js` : source unique des slugs, catégories, actions et champs.
- `lib/apps/<domaine>.js` : logique pure, validation via `lib/apps/validation.js`.
- `lib/apps/run.js` : dispatcher slug → handler.
- `app/api/apps/route.js` : `GET` (registre + statut) et `POST` (exécution),
  même origine, corps limité à 64 Ko, `Cache-Control: no-store`.
- `lib/apps/ai.js` : construction du message du copilote, ancré sur le résultat
  déterministe (aucun chiffre recalculé).
- `app/api/apps/ai/route.js` : `POST` du copilote IA, même origine, corps limité à
  64 Ko, `Cache-Control: no-store`, codes stables (`AI_NOT_CONFIGURED`,
  `INVALID_QUESTION`, `RATE_LIMITED`, `ALL_PROVIDERS_FAILED`).
- `app/(apps)/apps/page.js` : hub `/apps`.
- `app/(apps)/apps/[slug]/page.js` + `app-workspace.js` : formulaire généré depuis
  le registre et rendu du résultat JSON.
- `lib/apps/messages.js` : copie FR/EN du hub, des catégories, des champs, des
  options et des douze applications.

## Garanties et limites

- Aucun secret n'est requis : les modules sont locaux et déterministes.
- AURA simule par défaut ; le handler public retourne `dryRun: true`, `executed: false`. `executeAutomation` (même module) n'est pas branché sur `/api/apps` : il exige `mode: "live"`, une approbation explicite si des effets externes existent, une liste exacte d'hôtes HTTPS autorisés et des émetteurs injectés ; les conditions sont évaluées sur le contexte fourni et tout blocage arrête la suite.
- CLIC DINO n'utilise pas `lib/affiliate/links.js` et ne fabrique aucun lien
  tracké ; la vitrine publique reste `/produits`, gated par le flux.
- BOALEM et DziriGPT ne génèrent pas de réponse modèle : BOALEM produit un brief
  et un brouillon déterministe par gabarit (`source: "template"`,
  `generatedByModel: false`, relecture humaine pour remboursement/plainte/humain
  ou langue incertaine), DziriGPT un prompt système. Le Worker reste le seul
  moteur de génération. La direction suit l'écriture réelle : darija en
  caractères latins = `ltr`, en caractères arabes = `rtl`.
- FIN-LOG ne convertit aucune devise ; une facture non-EUR donne `marginCents:
  null` et l'avertissement `MARGIN_REQUIRES_EUR`.
- Aucune donnée n'est persistée : le résultat est calculé pour la requête.

## Copilote IA (optionnel)

Chaque espace de travail expose un copilote IA qui explique le résultat de
l'application. Il ne remplace pas le moteur : `runApp` calcule d'abord le
résultat déterministe, puis `lib/apps/ai.js` l'envoie au gateway (`lib/ai/gateway.js`)
comme source de vérité, avec la question de l'utilisateur. Le résultat affiché
reste celui du moteur.

- Fournisseur : Google Gemini (même famille de modèles que les démos Astra) via
  son endpoint OpenAI-compatible, avec `AI_GATEWAY_GOOGLE_API_KEY` et
  `AI_GATEWAY_GOOGLE_MODEL` (défaut `gemini-2.5-pro`). Un fournisseur
  OpenAI-compatible générique reste possible. Sans fournisseur configuré, le
  copilote échoue proprement avec `AI_NOT_CONFIGURED` : le résultat déterministe
  reste disponible et le Worker du chat n'est pas utilisé comme repli.
- Le chat public (`/api/chat`) ne passe pas par ce gateway : il reste branché sur
  le Worker, avec sa limite de débit et sa tarification.
- Astra au sens « Gemini Live » (multimodal temps réel en streaming WebSocket)
  n'est pas branché : une route Next.js requête/réponse ne peut pas porter ce
  flux. Le copilote utilise Gemini en mode texte.
- Testé par `tests/apps-ai.test.js`, `tests/apps-ai-route.test.js` et
  `tests/ai-gateway.test.js`.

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

- Pas de génération de réponse IA propre à BOALEM ou DziriGPT : le copilote
  explique le résultat, il ne produit pas le brouillon de l'application.
- Pas d'embeddings ni de recherche sémantique.
- Pas de données de marché, de stock ou de facturation réelles injectées.
- Les blocages propriétaire restants sont inchangés : identité légale
  (`LEGAL_*`), compte marchand (Polar pour l'Algérie) et flux CLIC DINO.

## Conformité de bout en bout (`npm run apps:audit`)

`npm run apps:audit` vérifie, pour chacune des douze applications, les huit couches
nécessaires à un fonctionnement complet : `handler` (moteur câblé dans `lib/apps/run.js`),
`copy` (FR et EN avec `name`/`tagline`/`capability`), `page` (`app/(apps)/apps/[slug]`),
`api` (`/api/apps`, `/api/apps/export`, `/api/apps/ai`), `export`, `test` (au moins un
`tests/apps-*.test.js` qui exerce le slug ou sa fonction de moteur), `doc` (présence dans
ce fichier) et `status` (statut connu). La commande échoue si une couche manque.

Elle est intégrée à `npm run verify`. État actuel : **12/12 applications complètes**.
`tests/apps-audit.test.js` vérifie aussi que l'audit échoue sur un arbre vide, pour
s'assurer que la porte ne passe pas par défaut.
