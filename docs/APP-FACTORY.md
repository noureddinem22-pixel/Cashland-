# Application factory

Comment construire une application DAHKA complète, de bout en bout, sans réinventer
les mêmes couches à chaque fois. Le contrat décrit ici est celui déjà appliqué par
`MARGE NETTE`, `TVA CLAIRE` et `ROAS CLAIRE` ; `npm run tools:audit` vérifie qu'un
outil respecte chaque point.

## Le contrat en dix points

Une application publique est un vertical complet, pas une page isolée :

1. **Registre** — une entrée dans `lib/tools/registry.js` : `slug`, `path`, `name`,
   `category`, `module`, `api`, `docs`, `copy`. C'est la source unique du hub, du
   sitemap et de l'audit.
2. **Moteur pur** — `lib/<module>/engine.js` : normalisation des entrées, calcul
   déterministe en unité mineure entière, codes d'erreur stables, drapeaux
   explicites, export CSV si l'outil produit un tableau. Aucun accès réseau, aucune
   lecture d'horloge, aucun `Math.random()`.
3. **Copie** — `lib/<module>/copy.js` : `fr`, `en`, `ar`, `dz`, structure identique
   imposée par les tests, aucune promesse non tenue (pas de résultat garanti, pas
   d'API qui n'existe pas).
4. **Route API** — `app/api/<api>/route.js` : `GET` de documentation, `POST` de
   calcul, same-origin, corps plafonné à 64 KiB, `Cache-Control: no-store`, erreurs
   mappées sur des codes stables.
5. **Client** — `app/<slug>/<name>-client.js` : recalcul local à chaque frappe,
   `aria-invalid`, erreurs sous le champ, résultat principal en `aria-live`,
   copie de résumé, export CSV, aucun `fetch`.
6. **Page** — `app/<slug>/page.js` : metadata, canonical, `robots: index`, JSON-LD
   (`WebPage`, `SoftwareApplication` gratuite, `FAQPage`, `BreadcrumbList`), FAQ
   visible identique au JSON-LD, tracker de page, liens de retour.
7. **Découverte** — chemin ajouté à `app/robots.js` et `app/sitemap.js`, carte dans
   le hub `/outils` via `listTools`, lien croisé avec les outils voisins.
8. **Tests** — `tests/<module>-engine.test.js` (formules, bornes, codes d'erreur,
   CSV), `tests/<module>-route.test.js` (200/400/403/413), `tests/<module>-page.test.js`
   (copie, JSON-LD, sitemap, robots, page), parcours dans `tests/e2e/tools.spec.js`.
9. **Docs** — `docs/<DOC>.md` : formules, API, limites écrites, tests. Plus une
   entrée dans `AGENTS.md` et le README.
10. **Audit** — `npm run tools:audit` doit afficher `N/N outils conformes`.

## Commandes

```bash
npm test                     # unitaires + pages + routes
npm run tools:audit          # conformité de chaque outil
npm run tools:audit -- --json
npx playwright test tests/e2e/tools.spec.js
npm run lint && npm run build
npm run verify               # format, lint, secrets, audit repo, env, tests, build
npm run verify:prod -- --expect-commit <sha> --chat
```

L'audit échoue sur : page absente, client absent, API absente, moteur ou copie
absents, tests moteur ou page absents, doc absente, chemin hors sitemap, hors
robots, hors E2E, hub qui n'utilise plus le registre.

## Ajouter une application, pas à pas

1. Choisir un problème mesurable et un calcul déterministe. Si l'outil a besoin
   d'un LLM, d'un accès réseau ou d'une base, il ne va pas dans `/outils`.
2. Créer `lib/<module>/engine.js` et écrire les tests moteur **avant** l'interface.
3. Créer `lib/<module>/copy.js` avec les quatre locales en même temps.
4. Créer `app/api/<api>/route.js` en copiant le contrat des routes existantes.
5. Créer le client, puis la page avec JSON-LD et FAQ.
6. Ajouter l'entrée de registre, puis sitemap et robots.
7. Compléter le hub (aucun code à changer si le registre est utilisé) et vérifier
   la carte en FR, EN et AR.
8. Lancer `npm run tools:audit`, `npm test`, `npx playwright test tests/e2e/tools.spec.js`,
   `npm run lint`, `npm run build`.
9. Écrire `docs/<DOC>.md` avec les limites, puis mettre à jour `AGENTS.md` et le README.

## Ce qui distingue un outil « complet » d'une démo

- **Honnêteté** : un ROAS peut être bon et une campagne perdante ; l'outil le dit.
  Aucune note, aucun avis, aucun chiffre de trafic inventé dans le JSON-LD.
- **Exactitude** : unité mineure entière, arrondis documentés, ventilation par taux
  de TVA, différence ligne/total explicitée.
- **Robustesse** : entrées invalides renvoyées champ par champ, aucune exception
  serveur sur une saisie utilisateur, CSV protégé contre l'injection de formules.
- **Accessibilité** : labels associés, erreurs annoncées, focus visible, cibles
  tactiles correctes sur Pixel 5.
- **Multilingue** : FR, EN, AR et darija (rendue en arabe), parité de clés testée.
- **Traçabilité** : `app_view`, `app_run`, `app_export` avec des propriétés limitées
  (`app`, `category`, `format`, `status`), jamais de texte libre ni d'e-mail.

## État des applications

### Outils publics (`/outils`)

| Outil | Chemin | État | Prochaine étape |
| --- | --- | --- | --- |
| MARGE NETTE | `/marge` | complet | retours utilisateurs, cas multi-produits |
| TVA CLAIRE | `/tva` | complet | taux d'autres pays si la demande est prouvée |
| ROAS CLAIRE | `/roas` | complet | comparaison de scénarios de budget |
| NEXUS BUSINESS AI | `/nexus-business-ai` | complet (promu depuis DAHKA ONE) | calibrage du barème sur les signatures réelles |
| NEXUS REPAIR AI | `/nexus-repair-ai` | complet (promu depuis DAHKA ONE, finition 2026-12-26) | déploiement production à prouver, retours ateliers |

### Applications DAHKA ONE (`/apps`)

Les douze applications internes partagent un registre (`lib/apps/registry.js`) et un
handler pur (`lib/apps/run.js`) exposés par `app/api/apps/route.js`. Elles sont
déterministes et sans effet de bord. Elles n'ont pas encore, individuellement, le
vertical complet décrit ci-dessus : page marketing dédiée, API documentée, JSON-LD,
E2E et doc.

| Application | Catégorie | Ce qu'elle fait réellement | Manque pour être « complète » |
| --- | --- | --- | --- |
| CLIC DINO | commerce | lit un flux produits fourni, ne construit aucun lien tracké | `CLIC_DINO_FEED_URL` (statut `degraded` sans flux) |
| NEXUS BUSINESS AI | business | qualifie une demande entrante par règles fixes | **promu** : page publique, API, JSON-LD, E2E, doc |
| NEXUS REPAIR AI | support | triage de ticket selon des règles | page dédiée, E2E |
| BOALEM AI | language | détecte la langue et prépare un brief, ne génère pas de réponse | cadrage produit avant toute promesse |
| DZIRIGPT INFINITY | language | prépare un prompt darija, ne génère pas de réponse | cadrage produit |
| AURA AUTOMATION HUB | automation | planifie un enchaînement, `dryRun: true` | exécution réelle hors périmètre actuel |
| DAHKA OS | operations | tableau de bord opérationnel déterministe | page dédiée, doc |
| DREAMING | search | recherche BM25 avec citations | UI dédiée, E2E |
| DAHKA FIN-LOG | finance | calcule une marge en EUR uniquement | multi-devises si le besoin est prouvé |
| INNOVATEPRO | innovation | structure une idée en plan | page dédiée, doc |
| PROOFFLOW | proof | rassemble des preuves de réalisation | page dédiée, doc |
| PROJECTFLOW | project | planifie des tâches et dépendances | page dédiée, doc |

NEXUS BUSINESS AI est la première application DAHKA ONE promue en vertical public :
elle reste disponible dans `/apps` (contrat historique) et devient un outil gratuit
complet dans `/outils`, avec un seul moteur (`lib/nexus/engine.js`) et deux
présentations. C'est le modèle à suivre pour les autres.

Ordre recommandé : d'abord les outils publics (audience, SEO, aucun risque de
promesse), puis les applications DAHKA ONE qui ont une valeur client démontrable
(DREAMING après NEXUS), et seulement ensuite celles qui touchent à l'exécution
(AURA, BOALEM, DZIRIGPT) après validation produit.

## Règles à ne pas casser

- Jamais de lien tracké construit hors de `lib/affiliate/links.js`.
- Jamais de note ou d'avis inventé dans le JSON-LD.
- Jamais de « illimité » sans plafond configuré.
- Jamais de collecte d'e-mail dans un outil de calcul.
- Jamais un outil qui appelle un LLM ou une base : ces applications vivent dans
  DAHKA ONE, pas dans `/outils`.
- Une application promue garde un seul moteur : le contrat historique (`/apps`) et
  le contrat public (`/outils`) partagent le calcul, jamais une copie.
