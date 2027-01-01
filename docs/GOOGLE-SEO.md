# Signaux Google : ce qui est câblé, ce qui reste propriétaire

Ce document dit ce que le code publie réellement pour Google, et les actions qui
ne peuvent pas être faites depuis le dépôt.

## Ce que le code publie déjà

| Signal                                                                               | Où                                 | Vérifié par                                                  |
| ------------------------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------ |
| `robots.txt` avec `Sitemap:` et `Disallow: /api/`                                    | `app/robots.js`                    | `tests/google-seo-schema-sre.test.js`, `npm run verify:prod` |
| `sitemap.xml` absolu, HTTPS, sans `/api/`                                            | `app/sitemap.js`                   | `npm run seo:audit`                                          |
| `lastmod` uniquement si `SITEMAP_LAST_MODIFIED` est posé                             | `app/sitemap.js`, `vercel.json`    | `npm run seo:audit`                                          |
| Lien vers la page d'argent dans chaque pied de page, dans sa langue                  | `app/pricing-footer-link.js`       | `tests/internal-links.test.js`                               |
| `hreflang` réciproque + `x-default`                                                  | `lib/i18n/translated-routes.js`    | `npm run i18n:audit`                                         |
| `<html lang>` déduit de l'URL                                                        | `proxy.js`, `app/layout.js`        | `tests/i18n-route-locale.test.js`                            |
| `Organization` (nom, url, logo absolu, `sameAs` vérifié)                             | `lib/seo/organization.js`          | `npm run seo:audit`                                          |
| `Product`/`Offer` sur `/pricing`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList` | `lib/marketing/structured-data.js` | `tests/*-page.test.js`                                       |
| `Article` sur les guides FR/EN/ES                                                    | `lib/guides/structured-data.js`    | `tests/seo-google-signals.test.js`                           |
| 404 sans `index`                                                                     | `app/not-found.js`                 | `tests/seo-google-signals.test.js`                           |
| Core Web Vitals réels envoyés à `/api/events`                                        | `app/web-vitals.js`                | `tests/seo-google-signals.test.js`                           |
| Vérification Search Console                                                          | `lib/seo/verification.js`          | `tests/seo-google-signals.test.js`                           |

Aucun avis, aucune note, aucun `aggregateRating` n'est publié : en inventer
déclenche une action manuelle Google et détruit la confiance.

## Ce que le propriétaire doit faire (impossible depuis le dépôt)

1. **Vérifier la propriété** dans Search Console. Deux méthodes :
   - balise HTML : copier la valeur de `content` dans `GOOGLE_SITE_VERIFICATION`
     (Vercel), redéployer ;
   - DNS : un enregistrement `TXT` ne demande aucun code, mais ne laisse pas de
     trace dans le HTML.
2. **Soumettre `https://<domaine>/sitemap.xml`** une fois, puis ne plus y toucher.
   Si `SITE_URL` change, les URL canoniques changent : resoumettre.
3. **Surveiller Page Indexing** : une page « Discovered – currently not indexed »
   depuis plus de trois semaines signale un problème de contenu ou de maillage,
   pas de `robots.txt`.
4. **Core Web Vitals** : lire les événements `web_vitals` (LCP, INP, CLS) du
   funnel quand `ANALYTICS_WEBHOOK_URL` est configuré ; sans ce webhook,
   `ANALYTICS_LOG=true` les imprime dans les logs Vercel.
5. **Rich results** : tester `/pricing`, `/`, `/guides/*`, `/tva`, `/roas`,
   `/marge` dans le validateur. Un `FAQPage` sans FAQ visible est refusé.

## Règles à ne pas casser

- Ne pas remettre de `noindex` global : il tue l'acquisition.
- Ne pas publier un `lastmod` qui change à chaque requête : Google ignore alors
  tout le fichier. La date vit dans `SITEMAP_LAST_MODIFIED` (`vercel.json`) et se
  met à jour quand un déploiement change le contenu.
- Ne jamais écrire `href="/pricing"` dans une page localisée : passer par
  `PricingFooterLink` (`app/pricing-footer-link.js`), sinon la page portugaise
  envoie son lecteur sur la tarification française et son autorité interne au
  mauvais URL. `tests/internal-links.test.js` refuse un pied de page sans lien
  vers la page d'argent.
- Ne pas ajouter `aggregateRating`, `reviewCount` ou une date de publication qui
  n'existe pas dans les données.
- Ne pas dupliquer `SITE_URL` ailleurs que via `lib/site.js`.
- Un 404 doit rester un 404 HTTP et ne jamais être indexable.
