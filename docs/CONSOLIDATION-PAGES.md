# Consolidation des pages « rapport » (2027-01-01)

## Décision

Vingt-six pages françaises, plus leurs traductions espagnole et portugaise
(78 URL), racontaient le même état de l'écosystème : journal de développement,
plan de rapport, revue de fin d'année, schéma d'architecture, « prompt maître ».
Aucune n'était alimentée par un moteur, aucune ne pouvait prendre un paiement, et
toutes annonçaient « revenus prouvés : 0,00 € » dans trois langues.

C'est exactement ce que Google traite comme du contenu redondant : 78 URL sur 173
au sitemap, pour un seul et même propos. Elles sont retirées et redirigées vers
la page d'état réellement calculée.

| Retirées | Redirigent vers |
| --- | --- |
| 26 pages FR | `/flux-financier` |
| 26 pages ES | `/es/flujo-financiero` |
| 26 pages PT | `/pt/fluxo-financeiro` |

Le sitemap passe de 173 à 95 URL. Chaque URL retirée répond `308` (permanent,
équivalent d'un 301 pour les moteurs) vers la page de sa langue.

## Une seule table

`lib/seo/retired-pages.js` porte la décision : `RETIRED_PAGES` (source, cible,
locale, rapport d'origine), `RETIRED_PATHS`, `RETIRED_PAGE_TARGETS` et
`retiredRedirects()`.

- `next.config.mjs` en dérive les redirections : aucune n'est écrite à la main.
- `app/sitemap.js` ne publie plus ces URL ; `app/robots.js` ne les autorise plus.
- `lib/i18n/translated-routes.js` ne déclare plus ces grappes hreflang.

## Ce qui a été supprimé, pas seulement masqué

- 78 dossiers de page (`app/<slug>`, `app/es/<slug>`, `app/pt/<slug>`).
- 26 modules de copie (`lib/<rapport>.js`) qui ne servaient qu'à ces pages.
- 26 tests qui vérifiaient cette copie.

`tests/seo-retired-pages.test.js` refuse une table incohérente : cible inexistante,
doublon, page retirée qui existe encore sur le disque, ou page monétisable ajoutée
par erreur à la liste. `tests/seo.test.js` vérifie qu'aucune URL retirée n'est
réannoncée au sitemap.

## Liens internes

Les pages survivantes qui pointaient vers une URL retirée (`/aura-capital`,
`/moteur-revenus-global`, `/revenus-international`, `lib/global-revenue-engine.js`)
pointent maintenant vers `/flux-financier`. Un crawl local du sitemap complet
(95 URL) confirme : 0 page non-200, 0 lien interne vers une URL retirée, 0 URL
retirée au sitemap ou dans robots.txt, 78/78 redirections correctes.

## Ajouter ou retirer une entrée

Ajouter une entrée dans `RETIRED_PAGES` retire l'URL du sitemap et de robots.txt,
mais ne supprime pas le fichier : les deux gestes vont ensemble, sinon la page
revient au prochain déploiement. Retirer une entrée ne ressuscite rien : le
dossier de page doit revenir aussi.

Ne jamais retirer une page qui peut prendre un paiement (`/pricing`,
`/services`, `/outils`, `/apps`, `/flux-financier`, `/nexus-control-tower`) : le
test le refuse.
