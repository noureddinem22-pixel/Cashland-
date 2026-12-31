# Audit SEO hors ligne — signaux Google vérifiés par la CI

Date : 2026-12-31. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

`npm run seo:audit` vérifie, sans serveur, les signaux que Google lit pour
explorer, indexer et afficher le site. `npm run i18n:audit -- --base <url>` reste
le crawl *live* (`<html lang>`, canonical, hreflang réciproque) : les deux sont
complémentaires, l'un tourne dans `npm run verify`, l'autre contre un build ou la
production.

- Moteur : `lib/seo/audit.js` (pur : on lui passe les données, il renvoie des
  problèmes typés)
- Assemblage : `lib/seo/report.js` (lit `app/`, appelle les audits)
- CLI : `scripts/seo-audit.mjs` (`--json`, `--root`, `--base`)
- Tests : `tests/seo-audit.test.js`

## Contrôles

| Contrôle       | Code                                           | Ce que Google attend                                                                   |
| -------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `sitemap`      | `SITEMAP_MISSING_PAGE`                         | chaque `<loc>` répond 200 : le chemin correspond à un `page.js` (groupes de routes et segments `[slug]` résolus) |
| `sitemap`      | `SITEMAP_API_INCLUDED`                         | aucune route `/api/` dans le sitemap                                                    |
| `sitemap`      | `SITEMAP_NOT_HTTPS`, `SITEMAP_FOREIGN_ORIGIN`  | URL absolues, `https`, même origine que `SITE_URL`                                      |
| `sitemap`      | `SITEMAP_DUPLICATE_URL`                        | pas de doublon                                                                          |
| `sitemap`      | `SITEMAP_INVALID_PRIORITY`, `…_CHANGE_FREQUENCY` | `priority` dans [0,1], `changefreq` dans l'énumération du protocole                     |
| `sitemap`      | `SITEMAP_MISSING_X_DEFAULT`, `…_RELATIVE_HREFLANG` | un cluster multilingue déclare `x-default` et des alternates absolus                |
| `lastmod`      | `SITEMAP_UNSTABLE_LAST_MODIFIED`               | `lastmod` identique entre deux builds : un horodatage pris à l'horloge est ignoré par Google |
| `lastmod`      | `SITEMAP_INCONSISTENT_LAST_MODIFIED`, `…_FUTURE_LAST_MODIFIED` | une seule date, jamais dans le futur                                    |
| `robots`       | `ROBOTS_API_ALLOWED`, `ROBOTS_BAD_SITEMAP`     | `/api/` exclu, `Sitemap:` absolu et de la même origine                                  |
| `jsonld`       | `JSONLD_INVALID_JSON`, `…_MISSING_CONTEXT`, `…_RELATIVE_URL`, `…_FAKE_RATING` | JSON valide, `@context` schema.org, URL absolues, aucune note ou avis inventé |
| `indexability` | `SITEMAP_NOINDEX_CONFLICT`                     | une page `robots: { index: false }` n'est jamais annoncée dans le sitemap                |
| `organisation` | `ORG_NODE_MISSING`, `ORG_FIELD_MISSING`        | un nœud `Organization` avec `name`, `url`, `logo`                                        |
| `organisation` | `ORG_LOGO_RELATIVE`, `ORG_URL_RELATIVE`, `ORG_SAME_AS_INVALID`, `ORG_ADDRESS_INCOMPLETE` | logo et URL absolus en https, `sameAs` en https, `address` complète   |
| `social`       | `OG_IMAGE_MISSING`, `OG_CARD_SMALL`            | image de partage servie et carte `summary_large_image`                                   |

## Décisions

- **`lastmod` n'est pas inventé.** Le sitemap ne publie une date que si
  `SITEMAP_LAST_MODIFIED` est défini (ISO 8601) ; sinon il n'y a pas de
  `<lastmod>`. Un `new Date()` par requête annonçait que tout le site avait
  changé à chaque crawl, ce que Google finit par ignorer. Renseigner la variable
  au déploiement qui publie réellement du contenu.
- **Image de partage unique.** `app/opengraph-image.js` rend un PNG 1200 × 630
  une fois au build (`○ /opengraph-image`) et Next l'attache à toutes les
  routes ; le layout racine et les pages déclarent `summary_large_image`.
- **Organisation vérifiable.** `lib/seo/organization.js` ajoute le `logo`
  (`/icon.png`, 512 px) et un `contactPoint` uniquement si `LEGAL_CONTACT_EMAIL`
  ou `BILLING_SALES_EMAIL` est un vrai e-mail : aucune adresse n'est inventée.
- **Entité `Organization` complète, jamais inventée.** `buildOrganizationNode`
  publie `name`, `alternateName`, `description`, `knowsLanguage`, `url`, `logo`
  et, quand ils sont configurés, `contactPoint` (`LEGAL_CONTACT_EMAIL` /
  `BILLING_SALES_EMAIL`), `sameAs` (`SEO_SAME_AS`, https uniquement) et
  l'identité légale (`LEGAL_ENTITY_NAME`, `LEGAL_ENTITY_ADDRESS`, `LEGAL_VAT`,
  `LEGAL_SIRET`) — cette dernière seulement si `getLegalConfig().configured`
  est vrai, car une identité à moitié publiée est pire que rien.
- **Ce que cet audit ne fait pas.** Il ne mesure ni les Core Web Vitals, ni le
  rendu, ni la qualité rédactionnelle, et il ne remplace pas la Search Console.
  Le crawl live reste `npm run i18n:audit`.

## Utilisation

```bash
npm run seo:audit                 # rapport lisible, sortie 1 si un contrôle échoue
npm run seo:audit -- --json       # rapport machine
npm run seo:audit -- --base https://dahka-chatbot-repaired.vercel.app
```

Le script est branché dans `npm run verify`, entre `check:env` et `test`.
