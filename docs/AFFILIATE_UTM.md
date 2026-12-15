# Affiliation, liens suivis et UTM

Ce document fixe les conventions de suivi pour les canaux DAHKA (boutique Clic Dino,
TikTok). Il ne déclare aucun partenariat actif : voir
`app/transparence-affiliation/page.js`, qui explique comment les liens actifs sont
signalés sur `/produits`.

## 1. Paramètres UTM

Tous les liens sortants portent les paramètres suivants, dans cet ordre :

| Paramètre      | Valeur                                         | Exemple        |
| -------------- | ---------------------------------------------- | -------------- |
| `utm_source`   | canal d’origine                                | `tiktok`       |
| `utm_medium`   | type de support                                | `social`       |
| `utm_campaign` | campagne datée, en minuscules, sans espace     | `noel-2026`    |
| `utm_content`  | emplacement ou variante                        | `bio`          |
| `utm_term`     | mot-clé ou audience (facultatif)               | `fr-18-34`     |

Règles :

- minuscules, ASCII, séparateur `-` ; pas d’accent, pas d’espace ;
- une campagne = une valeur `utm_campaign` stable, jamais réutilisée pour un autre
  contenu ;
- les paramètres sont posés par `lib/affiliate/links.js`, pas à la main dans les
  templates.

Valeurs de référence :

| Canal          | `utm_source` | `utm_medium` |
| -------------- | ------------ | ------------ |
| TikTok bio     | `tiktok`     | `social`     |
| TikTok vidéo   | `tiktok`     | `video`      |
| Boutique       | `clic-dino`  | `store`      |
| Application IA | `dahka`      | `affiliate`  |

## 2. Construction des liens

`buildUtmUrl(baseUrl, { source, medium, campaign, content, term }, { allowedHosts })`

- refuse tout ce qui n’est pas `https:` ;
- refuse les URL contenant des identifiants (`user:pass@`) ;
- refuse un hôte absent de `AFFILIATE_ALLOWED_HOSTS` quand la liste est fournie ;
- écrase une valeur UTM existante au lieu d’en ajouter une seconde ;
- tronque chaque valeur à 120 caractères et supprime les caractères de contrôle ;
- renvoie `null` en cas de refus : l’appelant ne doit jamais afficher un lien non
  validé.

`AFFILIATE_ALLOWED_HOSTS` accepte une liste séparée par des virgules. Les
sous-domaines de l’hôte listé sont autorisés ; les domaines sosies
(`clicdino.com.exemple.test`) ne le sont pas.

## 3. Catalogue produit

`lib/catalog/feed.js` lit `CLIC_DINO_FEED_URL` côté serveur et expose
`/api/catalog` (`Cache-Control: no-store`).

- sans `CLIC_DINO_FEED_URL`, la route répond `{"configured":false,"products":[]}`
  sans aucun appel réseau ;
- le feed doit être en `https:`, peser au plus 512 Kio et répondre en JSON ;
- les charges Shopify `/products.json` sont normalisées (`handle`, variantes,
  image, `body_html`) ; `CLIC_DINO_FEED_CURRENCY` est alors obligatoire car
  Shopify n'expose pas la devise dans ce flux ;
- chaque produit est validé : `id`, `title`, `url` https, `price` ≥ 0,
  `currency` ISO 4217 ; les champs texte sont tronqués ;
- 200 produits maximum, identifiants dédupliqués ;
- `affiliateUrl` reste `null` tant qu’aucun hôte autorisé n’est configuré ;
- toute erreur est mappée sur un code stable (`CATALOG_UNAVAILABLE`,
  `CATALOG_INVALID_JSON`, `CATALOG_TOO_LARGE`, `CATALOG_FEED_INVALID`,
  `CATALOG_HOST_NOT_ALLOWED`, `CATALOG_INVALID_SHAPE`) sans fuite de détail.

## 4. Disclosure

Tout lien affilié doit être accompagné d’une mention visible et d’un accès à
`/transparence-affiliation`. La page est publique (pas conditionnée par `LEGAL_*`)
parce qu’une disclosure doit rester accessible même avant la mise en place de
l’identité légale.

Avant d’activer un lien réel :

1. renseigner `CLIC_DINO_FEED_URL` et `AFFILIATE_ALLOWED_HOSTS` ;
2. vérifier que la page de transparence décrit le programme réellement utilisé ;
3. faire relire la mention par un juriste ;
4. tester le lien en navigation privée et vérifier le paramétrage côté partenaire.

## 5. Ce qui n’existe pas encore

- aucun identifiant de programme d’affiliation ni commission négociée ;
- aucune intégration API TikTok ;
- aucun feed produit Clic Dino exploitable : la boutique
  `dahka-shop-store-2.myshopify.com` répond `HTTP 402 Unavailable Shop` au
  2026-12-15 et doit être réactivée.

Ne pas annoncer de revenus, de commissions ou de partenariats tant que ces
éléments ne sont pas fournis et testés.
