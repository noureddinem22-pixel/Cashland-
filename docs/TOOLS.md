# Outils gratuits — hub `/outils`

Date : 2026-12-26. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

Le hub `/outils` regroupe les outils gratuits, locaux et sans inscription :
MARGE NETTE (`/marge`), TVA CLAIRE (`/tva`), ROAS CLAIRE (`/roas`),
NEXUS BUSINESS AI (`/nexus-business-ai`), qui qualifie un prospect B2B sur 100,
et NEXUS REPAIR AI (`/nexus-repair-ai`), qui trie les pannes d'appareil par
règles (triage, pas réparation automatique).

## Rôle du hub

- Une seule page d'entrée pour la suite d'outils, indexable et liée depuis
  `/services` ainsi que depuis chaque calculateur.
- Un `ItemList` JSON-LD décrit les cinq applications (gratuites, sans note
  inventée) en plus de `WebPage` et `BreadcrumbList`.
- Les textes FR / EN / AR / DZ vivent dans `lib/tools/copy.js` ; le registre
  `lib/tools/registry.js` est la source unique des noms, chemins et catégories.

## Structure

| Fichier                     | Rôle                                                                    |
| --------------------------- | ----------------------------------------------------------------------- |
| `lib/tools/registry.js`     | `TOOL_DEFINITIONS`, `listTools(locale)`, `getTool(slug, locale)`.        |
| `lib/tools/copy.js`         | Textes du hub (4 locales, cartes, confidentialité, avertissement).       |
| `app/outils/page.js`        | Page serveur : métadonnées, JSON-LD, cartes, notes.                      |
| `app/globals.css`           | Styles `.tools-grid`, `.tool-card`, `.tool-notes`, primitives `.vt-*`.    |
| `scripts/tools-audit.mjs`   | Audit de conformité de chaque outil (`npm run tools:audit`).             |
| `tests/tools.test.js`       | Unicité du registre, parité i18n, JSON-LD, sitemap/robots, liens croisés. |
| `tests/tools-audit.test.js` | L'audit passe sur le dépôt et signale chaque pièce manquante.             |

## Ajouter un outil

1. Lire `docs/APP-FACTORY.md` : c'est le contrat complet (moteur, API, copie,
   page, JSON-LD, sitemap, tests, doc).
2. Créer le moteur et ses tests, puis l'API, le client et la page
   (`docs/MARGE-NETTE.md`, `docs/TVA.md`, `docs/ROAS.md`, `docs/NEXUS-BUSINESS.md`
   servent de modèles).
3. Ajouter une entrée dans `TOOL_DEFINITIONS` avec `slug`, `path`, `name`,
   `category`, `module`, `api`, `docs` et le chargeur de copie.
4. Ajouter le chemin dans `app/sitemap.js` et `app/robots.js`, puis un parcours
   dans `tests/e2e/tools.spec.js`.
5. Lancer `npm run tools:audit` puis `npm test` : le premier vérifie que chaque
   pièce existe pour chaque outil, le second l'unicité et la parité de copie.

## Conventions

- Noms de marque en majuscules (`MARGE NETTE`, `TVA CLAIRE`, `ROAS CLAIRE`,
  `NEXUS BUSINESS AI`), sous-titres localisés issus de la copie de chaque outil.
- Catégories du hub : commerce, facturation, marketing, vente. Un outil non
  calculatoire (qualification) reste un outil gratuit, local et déterministe.
- Un outil qui appellerait un LLM, une base ou un service externe ne va pas dans
  `/outils` : il reste dans DAHKA ONE.
- Aucune donnée utilisateur dans le hub : il ne collecte rien et ne fait aucun
  appel externe. Les calculateurs restent 100 % navigateur.
- L'avertissement du hub est explicite : aide au calcul, pas de conseil
  comptable, fiscal ou publicitaire, pas de logiciel de facturation conforme.
- Le registre ne contient aucune note, aucun avis et aucun chiffre d'audience.
