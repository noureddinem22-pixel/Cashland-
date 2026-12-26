# Outils gratuits — hub `/outils`

Date : 2026-12-26. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

Le hub `/outils` regroupe les calculateurs gratuits, locaux et sans inscription :
MARGE NETTE (`/marge`) et TVA CLAIRE (`/tva`).

## Rôle du hub

- Une seule page d'entrée pour la suite d'outils, indexable et liée depuis
  `/services` ainsi que depuis chaque calculateur.
- Un `ItemList` JSON-LD décrit les deux applications (gratuites, sans note
  inventée) en plus de `WebPage` et `BreadcrumbList`.
- Les textes FR / EN / AR / DZ vivent dans `lib/tools/copy.js` ; le registre
  `lib/tools/registry.js` est la source unique des noms, chemins et catégories.

## Structure

| Fichier                     | Rôle                                                                    |
| --------------------------- | ----------------------------------------------------------------------- |
| `lib/tools/registry.js`     | `TOOL_DEFINITIONS`, `listTools(locale)`, `getTool(slug, locale)`.        |
| `lib/tools/copy.js`         | Textes du hub (4 locales, cartes, confidentialité, avertissement).       |
| `app/outils/page.js`        | Page serveur : métadonnées, JSON-LD, cartes, notes.                      |
| `app/globals.css`           | Styles `.tools-grid`, `.tool-card`, `.tool-notes`.                        |
| `tests/tools.test.js`       | Unicité du registre, parité i18n, JSON-LD, sitemap/robots, liens croisés. |

## Ajouter un outil

1. Créer la page, l'API, la copie et les tests de l'outil (voir
   `docs/MARGE-NETTE.md` et `docs/TVA.md` comme modèles).
2. Ajouter une entrée dans `TOOL_DEFINITIONS` avec `slug`, `path`, `name`,
   `category` et le chargeur de copie.
3. Ajouter le chemin dans `app/sitemap.js` et `app/robots.js`.
4. Lancer `npm test` : `tests/tools.test.js` vérifie l'unicité, la parité de
   copie et la présence des liens.

## Conventions

- Noms de marque en majuscules (`MARGE NETTE`, `TVA CLAIRE`), sous-titres
  localisés issus de la copie de chaque outil.
- Aucune donnée utilisateur dans le hub : il ne collecte rien et ne fait aucun
  appel externe. Les calculateurs restent 100 % navigateur.
- L'avertissement du hub est explicite : aide au calcul, pas de conseil
  comptable ou fiscal, pas de logiciel de facturation conforme.
