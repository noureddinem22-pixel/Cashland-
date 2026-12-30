# International — langues, hreflang et SEO multi-marchés

Ce document décrit ce que le code fait réellement pour servir un visiteur hors de
France. Il ne remplace pas `docs/MONETIZATION_ROLLOUT.md` (paiement par devise) ni
`docs/MONETIZATION_INTERNATIONAL.md` (entité, TVA, merchant of record).

## Deux notions de langue, volontairement séparées

| Notion | Source | Valeurs | Ce qu'elle pilote |
| --- | --- | --- | --- |
| Locale d'interface | `lib/i18n/locales.js` | `fr`, `en`, `ar`, `dz` | Catalogue UI (`lib/i18n/messages.js`), cookie `dahka_locale`, sélecteur de langue |
| Locale de contenu | `lib/i18n/translated-routes.js` | `fr`, `en`, `es`, `pt` | Langue réellement écrite dans la page, `<html lang>`, hreflang |

Une locale de contenu sans catalogue UI (`es`, `pt`) est servie par des pages qui
portent leur propre copie (`lib/commerce-guardian/copy.js`, `lib/global-master-engineering.js`,
etc.). Le layout racine ne traduit que le lien d'évitement (`lib/i18n/chrome.js`) :
c'est la seule chaîne qu'il rend lui-même pour ces routes.

Ne pas ajouter `es` ou `pt` à `SUPPORTED_LOCALES` avant d'avoir traduit les 224 clés
de `lib/i18n/messages.js` : le sélecteur proposerait sinon une interface française
étiquetée espagnole.

## Une seule table de routes traduites

`TRANSLATED_ROUTES` dans `lib/i18n/translated-routes.js` liste chaque page FR avec
ses équivalents ES/PT (et EN quand il existe). Elle alimente :

- `app/sitemap.js` — hreflang du sitemap, avec `x-default` toujours égal au FR ;
- `proxy.js` — locale de contenu de l'URL courante ;
- `npm run i18n:audit` — les clusters attendus.

Ajouter une traduction = ajouter une ligne dans la table. `tests/i18n-translated-routes.test.js`
échoue si une page `app/es/*` ou `app/pt/*` existe sans ligne correspondante, si une
page déclarée manque sur le disque, ou si un chemin apparaît dans deux clusters.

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

Par défaut, le chat répond en français ou en darija algérienne, quelle que soit
l'interface : `LOCALE_HINTS` dans `lib/chat-modes.js` le dit explicitement et les
pages marketing ne promettent rien d'autre.

`CHAT_MULTILINGUAL_REPLIES=true` ajoute une directive `[Langue de réponse]` à la
requête envoyée au Worker, qui répond alors dans la langue de l'interface
(`en`, `ar`) tout en basculant en darija si le visiteur écrit en darija. Le mode
métier conserve sa consigne, sans l'ancien rappel « réponses en français ».
Le drapeau est lu par `isChatMultilingual()` et validé par
`tests/chat-multilingual.test.js`.

Avant d'annoncer une langue de réponse dans la copie, il faut une évaluation de
qualité par langue. `npm run eval:darija` ne mesure que la détection de langue.

## Ce qui reste hors code

- Un prix fournisseur par devise : `npm run pricing:coverage` puis
  `npm run stripe:setup` / `npm run polar:setup` (voir `docs/MONETIZATION-ROLLOUT.md`).
- L'identité légale : `LEGAL_*` (0/6 bloque `billing:preflight` et les leads).
- La traduction de l'interface en `es`/`pt` et au-delà : 224 clés par locale, et
  le passage à un segment `[locale]` devient rentable à partir de la cinquième
  langue de contenu.
