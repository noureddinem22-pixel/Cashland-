# International — langues, hreflang et SEO multi-marchés

Ce document décrit ce que le code fait réellement pour servir un visiteur hors de
France. Il ne remplace pas `docs/MONETIZATION_ROLLOUT.md` (paiement par devise) ni
`docs/MONETIZATION_INTERNATIONAL.md` (entité, TVA, merchant of record).

## Deux notions de langue, volontairement séparées

| Notion             | Source                          | Valeurs                            | Ce qu'elle pilote                                                                 |
| ------------------ | ------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| Locale d'interface | `lib/i18n/locales.js`           | `fr`, `en`, `es`, `pt`, `ar`, `dz` | Catalogue UI (`lib/i18n/messages.js`), cookie `dahka_locale`, sélecteur de langue |
| Locale de contenu  | `lib/i18n/translated-routes.js` | `fr`, `en`, `es`, `pt`, `ar`       | Langue réellement écrite dans la page, `<html lang>`, hreflang                    |

`es` et `pt` rejoignent l'interface comme `ar` et `dz` : `mergeMessages(fr, ...)` sur
un socle traduit (`lib/i18n/messages-es.js`, `lib/i18n/messages-pt.js`) qui couvre
l'ossature — hero, chat, modes métier, formulaire, erreurs, pied de page, catalogue,
services, page introuvable. Ce qui n'est pas traduit retombe sur le français : les
articles marketing restent donc français dans une interface espagnole, et
`hero.notice` l'annonce explicitement. Deux règles en découlent : aucune chaîne
`es`/`pt` ne promet des réponses en espagnol ou en portugais, et l'avis ne
disparaît pas.

Le reste du contenu a sa propre copie par langue (`lib/commerce-guardian/copy.js`,
`lib/services/copy-es-pt.js`, etc.). Pour une nouvelle locale d'interface, traduire
l'ossature — pas les articles.

Les pages légales n'existent qu'en `fr`, `en`, `ar` et `dz` : `legalHtmlLang`
(`lib/legal/locale.js`) renvoie `fr` pour toute autre locale, sinon un texte
juridique français serait annoncé `lang="es"` à un lecteur d'écran.

## Une seule table de routes traduites

`TRANSLATED_ROUTES` dans `lib/i18n/translated-routes.js` liste chaque page FR avec
ses équivalents ES/PT (et EN/AR quand ils existent). Elle alimente :

- `app/sitemap.js` — hreflang du sitemap, avec `x-default` toujours égal au FR ;
- `proxy.js` — locale de contenu de l'URL courante ;
- `npm run i18n:audit` — les clusters attendus.

Ajouter une traduction = ajouter une ligne dans la table. `tests/i18n-translated-routes.test.js`
échoue si une page `app/es/*`, `app/pt/*`, `app/en/*` ou `app/ar/*` existe sans ligne
correspondante, si une page déclarée manque sur le disque, ou si un chemin apparaît
dans deux clusters.

Un cluster n'a pas besoin d'être complet. La page d'argent, elle, couvre désormais
toutes les langues qui ont une copie de tarification : `fr`, `en`, `es`, `pt`, `ar`
(`/pricing`, `/en/pricing`, `/es/precios`, `/pt/precos`, `/ar/tarifs`).
`localizedPath(path, locale)` renvoie toujours une URL servie et retombe sur le FR
plutôt que d'annoncer une traduction absente.

## La page d'argent a enfin des URL indexables

La tarification arabe existait uniquement via le cookie `dahka_locale=ar` : Google
ne l'a jamais vue, et la vague 3 (Golfe, ARPU le plus élevé) n'avait aucune page à
indexer. `/ar/tarifs` et `/en/pricing` sont désormais dans le sitemap, avec un
canonical auto-référent et un hreflang réciproque avec `/pricing`. La locale forcée
prime sur le cookie, donc `PricingLocaleSwitcher` navigue vers l'URL sœur au lieu de
réécrire un cookie sans effet, et les pages localisées **doivent** transmettre
`props` à `PricingPage` : forcer la langue en perdant `searchParams` publiait le
prix EUR en JSON-LD sur la page arabe.

`/es/precios` et `/pt/precos` suivent la même règle pour les deux langues qui
avaient 40 pages de contenu (`/es/*`, `/pt/*`) mais aucune page d'argent : elles
renvoyaient vers la tarification française. La copie vient de
`lib/billing/messages.js` (`es`, `pt`), le cluster de `TRANSLATED_ROUTES`, et le
sitemap, robots.txt et hreflang suivent automatiquement. `es` et `pt` restent des
locales de contenu : le sélecteur de la page d'argent navigue vers l'URL sœur et
n'écrit pas `dahka_locale`, qui ne pilote que `fr/en/ar/dz`. Les CTA de
`/es/organizacion-total` et `/pt/organizacao-total` passent par `localizedPath`,
donc un lecteur hispanophone ou lusophone reste dans sa langue jusqu'au paiement.

Les prestations B2B suivent la même règle : `/es/servicios` et `/pt/servicos`
vendent les mêmes offres (`SERVICE_OFFERS`) dans la langue du marché, avec le
formulaire de devis traduit, un `ProfessionalService` JSON-LD qui pointe sa propre
URL, et le lien vers `/es/precios` / `/pt/precos` en en-tête et en pied de page.
Ce sont les pages à plus fort panier : un devis accepté vaut des mois
d'abonnement. `tests/services-localized.test.js` et `tests/e2e/services.spec.js`
les verrouillent.

Tous les pieds de page du site pointent désormais vers la page d'argent **de leur
langue** via `app/pricing-footer-link.js` (`lib/i18n/money-page.js` pour les URL et
les libellés). Avant, 149 pages sur 162 ne pointaient pas du tout vers `/pricing` :
la seule page capable d'encaisser ne recevait presque aucune autorité interne, et
un lecteur espagnol arrivé par un guide n'avait aucun chemin vers `/es/precios`.
`tests/internal-links.test.js` verrouille la règle.

## `<html lang>` vient de l'URL, pas du cookie

Le layout racine ne connaît pas l'URL. `proxy.js` résout la locale de contenu du
chemin et la transmet via l'en-tête `x-dahka-path-locale` ; `app/layout.js` la relit,
la valide contre `CONTENT_LOCALES`, et rend `<html lang>` et `dir` en conséquence.
La locale du cookie ne sert qu'aux locales d'interface.

Conséquence : **aucune page traduite ne doit être `force-static`**. Une page
prérendue au build lit un en-tête absent et publie `lang="fr"` sur du contenu
espagnol ou portugais. `tests/i18n-route-locale.test.js` interdit `force-static`
sous `app/en`, `app/es` et `app/pt`.

## Vérifier avant de déployer

```bash
npm run build && PORT=3100 npm start &
npm run i18n:audit -- --base http://localhost:3100
```

L'audit parcourt le sitemap et vérifie quatre choses par URL : statut HTTP,
`<html lang>` attendu, canonical auto-référente, hreflang réciproque complet dans
la page et dans `sitemap.xml`. Il sort en erreur au premier écart, et accepte
`--json` pour un rapport machine. Il peut aussi cibler la production :

```bash
npm run i18n:audit -- --base https://dahka-chatbot-repaired.vercel.app
```

## Réponses du chat dans la langue du visiteur

Sans le drapeau, le chat répond en français ou en darija algérienne, quelle que
soit l'interface : `LOCALE_HINTS` dans `lib/chat-modes.js` le dit explicitement et
les pages marketing ne promettent rien d'autre.

`CHAT_MULTILINGUAL_REPLIES=true` (actif dans `vercel.json`) ajoute une directive
`[Langue de réponse]` :

```
Réponds dans la langue du dernier message du visiteur ; à défaut, en <langue>.
Si le visiteur écrit en darija algérienne, réponds en darija algérienne
(jamais marocaine). N'invente aucun chiffre, prix ni délai.
```

La règle de priorité est volontairement « miroir » : la langue du message gagne,
la locale n'est qu'un défaut. C'est la seule règle qui couvre un hispanophone qui
écrit depuis une page française — cas qu'aucune locale ne peut représenter,
puisque le cookie d'interface ne connaît que `fr/en/ar/dz`.

La locale transmise est résolue par `resolveReplyLocale()` dans
`lib/i18n/reply-locales.js` :

1. la langue de la page (`x-dahka-path-locale`, posée par `proxy.js`) si elle
   n'est pas `fr` : un visiteur sur `/es` ou `/pt` a demandé ce contenu ;
2. sinon la locale d'interface brute du corps de requête (`body.locale`) ;
3. sinon `fr`.

Attention : la locale d'interface passe par `normalizeLocale()` qui ramène `es` et
`pt` à `fr`. Le route lit donc `body.locale` **brut** pour `resolveReplyLocale` et
n'utilise la valeur normalisée que pour le reste.

### Mesurer avant de promettre

`npm run eval:replies` envoie un jeu de questions réelles par langue et mesure la
langue de la réponse avec `identifyReplyLanguage()` (`lib/ai/eval/reply-language.js`,
déterministe, sans dépendance).

```bash
npm run eval:replies -- --target worker                       # le modèle seul
npm run eval:replies -- --base <url> --target app             # la route déployée
npm run eval:replies -- --control --json                      # comparaison + rapport machine
```

`--target app` teste la route `/api/chat` de bout en bout (directive incluse) ;
`--target worker` teste le message tel que l'application le transmettrait.
`--control` rejoue les mêmes cas sans directive pour montrer le gain.
Le script échoue sous `--min` (0.8 par défaut).

Le mesureur est lui-même mesuré : `REPLY_LANGUAGE_GOLD_SET` (20 réponses écrites
à la main, fr/en/es/pt/ar/dz) doit être classé à 95 % avant que son verdict sur le
modèle vaille quelque chose (`tests/reply-language-eval.test.js`).

Les marqueurs darija sont comparés sur des **mots entiers**. Une comparaison par
sous-chaîne a déjà classé toutes les réponses espagnoles en darija pendant la mise
au point : ne pas y revenir.

Mesure du 2026-12-30, 12 cas, `--target app` sur le build de production : 12/12
(fr 2/2, en 2/2, es 2/2, pt 2/2, ar 1/1, darija 3/3). Sans directive, 11/12 : le
seul écart était « darija demandée depuis une page portugaise », où le modèle
répondait en français. C'est un échantillon, pas une garantie : relancer après
chaque changement de prompt ou de modèle. `production-smoke.yml` le fait après
chaque déploiement réussi (`--min 0.7`, seuil tolérant au bruit d'un LLM).

Une réponse peut être **mixte** (espagnol + phrase de conclusion en darija) :
`identifyReplyLanguage()` renvoie alors `mixed: true` avec la langue dominante.
Le rapport le montre au lieu de le cacher.

## Ce qui reste hors code

- Un prix fournisseur par devise : `npm run pricing:coverage` puis
  `npm run stripe:setup` / `npm run polar:setup` (voir `docs/MONETIZATION-ROLLOUT.md`).
- L'identité légale : `LEGAL_*` (0/6 bloque `billing:preflight` et les leads).
- La traduction de l'interface en `es`/`pt` et au-delà : 224 clés par locale, et
  le passage à un segment `[locale]` devient rentable à partir de la cinquième
  langue de contenu.

## Mode réduit (aucun modèle disponible)

Quand le Worker et la passerelle sont indisponibles, `POST /api/chat` ne renvoie
plus un 503 nu : `lib/ai/degraded-engine.js` détecte l'intention dans les six
langues servies (fr, en, es, pt, ar, dz) et répond avec des faits vérifiés —
plafonds réels lus dans `lib/billing/config.js`, étapes de commande et
d'activation, outils, applications, services, confidentialité, CGV, affiliation,
contact. La réponse annonce le mode réduit dans la langue du visiteur.

Contrat : aucun appel réseau, aucun quota consommé, `degraded: true` et
`X-Engine-Fallback: degraded-rules`. `verify:prod --chat` échoue sur
`degraded: true` : le visiteur garde une réponse utile, l'exploitant garde un
signal rouge. Un mode réduit n'est pas une preuve que le modèle répond.
