// Guides SEO FR de DAHKA Commerce Guardian.
// Contenu honnête : aucune statistique inventée, exemples présentés comme des
// situations types, prix limités à l'offre prouvée (diagnostic gratuit,
// pilote 149 €). L'outil détecte et conseille ; il ne modifie jamais la
// boutique et l'analyse CSV se fait dans le navigateur du marchand.

export const GUIDES_INDEX = Object.freeze({
  title: "Guides qualité de catalogue e-commerce",
  metaTitle: "Guides qualité de catalogue e-commerce | DAHKA Commerce Guardian",
  metaDescription:
    "Erreurs de catalogue, SKU en double, fiches produits incomplètes : des guides concrets pour vérifier la qualité de votre catalogue Shopify ou PME, avec un test gratuit sans accès boutique.",
  lead: "Des guides concrets sur les erreurs silencieuses des catalogues e-commerce — et comment les vérifier gratuitement, sans donner accès à votre boutique.",
});

export const GUIDE_ARTICLES = Object.freeze([
  Object.freeze({
    slug: "erreurs-catalogue-e-commerce",
    eyebrow: "Guide Commerce Guardian",
    title:
      "Erreurs de catalogue e-commerce : les 7 qui passent inaperçues (et comment les vérifier)",
    metaTitle: "Erreurs de catalogue e-commerce : les 7 qui passent inaperçues",
    metaDescription:
      "SKU en double, ruptures visibles, fiches sans photo… Les erreurs de catalogue les plus fréquentes sur Shopify et PME, et un test gratuit pour vérifier le vôtre en quelques minutes, sans accès à votre boutique.",
    keywords: [
      "erreurs catalogue e-commerce",
      "qualité catalogue Shopify",
      "audit catalogue",
      "fiches produits incomplètes",
    ],
    lead: "Un catalogue e-commerce ne se dégrade pas d'un coup. Il accumule de petites erreurs, import après import, saison après saison : un produit dupliqué lors d'une mise à jour, une fiche créée vite sans photo, un stock tombé à zéro mais toujours affiché en vente. Aucune de ces erreurs ne déclenche d'alerte dans Shopify ou PrestaShop. Elles se voient dans les commandes annulées, les questions au support et les paniers abandonnés — sans jamais dire leur nom.",
    ctaLabel: "Tester mon catalogue gratuitement",
    sections: [
      {
        heading: "Les 7 erreurs qui passent inaperçues",
        list: [
          {
            title: "Le SKU en double.",
            body: "Deux produits partagent la même référence : la préparation de commande hésite, le stock se décale, l'inventaire devient faux.",
          },
          {
            title: "Le SKU manquant.",
            body: "Sans référence, impossible de suivre le produit dans les exports, les flux marketplaces ou la comptabilité.",
          },
          {
            title: "La rupture toujours visible.",
            body: "Stock à zéro, produit toujours achetable : le client commande, vous annulez, il ne revient pas toujours.",
          },
          {
            title: "La fiche sans photo.",
            body: "Un produit sans image dans une grille de résultats, c'est un produit invisible.",
          },
          {
            title: "La description vide ou copiée.",
            body: "Rien à lire, rien à indexer, aucune raison de choisir votre fiche plutôt qu'une autre.",
          },
          {
            title: "Le prix incohérent.",
            body: "Prix barré inférieur au prix de vente, prix à zéro, écart anormal entre variantes : le client doute, ou profite de l'erreur.",
          },
          {
            title: "Le titre en double ou trop court.",
            body: "Deux fiches avec le même titre se concurrencent dans votre propre boutique et dans les moteurs de recherche.",
          },
        ],
      },
      {
        heading: "Pourquoi personne ne les voit",
        paragraphs: [
          "Parce qu'un catalogue de quelques centaines de références ne se relit pas à la main, et que les rapports natifs des plateformes parlent de ventes, pas de qualité de données. Le contrôle qualité catalogue est un métier à part — exactement celui que nous avons automatisé.",
        ],
      },
      {
        heading: "Vérifiez votre catalogue gratuitement",
        paragraphs: [
          "DAHKA Commerce Guardian applique 14 contrôles à un export CSV de votre catalogue : SKU, prix, stocks, images, descriptions, titres. L'analyse se fait dans votre navigateur : aucun accès à votre boutique, aucun fichier envoyé sur un serveur. Vous obtenez un score de santé et les 3 corrections prioritaires, en langage simple.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "Vous n'avez pas besoin de refaire votre catalogue. Vous avez besoin de savoir quelles erreurs corriger en premier. Le diagnostic est gratuit ; le pilote accompagné à 149 € ajoute l'analyse complète, le plan de correction priorisé et un point de suivi. Aucune promesse de ventes : des erreurs prouvées, corrigées dans le bon ordre.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "sku-manquant-ou-en-double-shopify",
    eyebrow: "Guide Commerce Guardian",
    title:
      "SKU manquant ou en double sur Shopify : pourquoi ça casse vos commandes (et comment le détecter)",
    metaTitle: "SKU manquant ou en double sur Shopify : comment le détecter",
    metaDescription:
      "Un SKU en double ou absent suffit à fausser stocks, préparations et flux marketplaces. Comment détecter les références problématiques de votre catalogue, gratuitement et sans accès boutique.",
    keywords: [
      "SKU en double Shopify",
      "référence produit manquante",
      "gestion SKU e-commerce",
      "doublons catalogue",
    ],
    lead: "Le SKU — la référence unique de chaque produit et variante — est la colonne vertébrale silencieuse d'une boutique. Tant qu'il est propre, tout fonctionne sans qu'on y pense. Dès qu'il se dégrade, les problèmes apparaissent partout sauf là où on les cherche.",
    ctaLabel: "Vérifier mes SKU gratuitement",
    sections: [
      {
        heading: "Ce qu'un SKU en double provoque concrètement",
        list: [
          {
            title: "Préparation de commande ambiguë :",
            body: "deux produits, une référence. Le préparateur choisit, parfois le mauvais.",
          },
          {
            title: "Stocks faux :",
            body: "les ventes d'un produit décrémentent le stock de l'autre ; l'inventaire ne correspond plus à l'étagère.",
          },
          {
            title: "Flux marketplaces rejetés ou mélangés :",
            body: "les places de marché identifient vos produits par référence ; un doublon peut fusionner deux fiches ou en faire refuser une.",
          },
          {
            title: "Exports et comptabilité incohérents :",
            body: "les rapports par référence deviennent inexploitables.",
          },
        ],
      },
      {
        heading: "Et le SKU manquant ?",
        paragraphs: [
          "Sans référence, le produit existe dans la boutique mais n'existe nulle part ailleurs : pas de suivi fiable, pas de rapprochement avec le fournisseur, pas d'historique propre. C'est souvent le signe d'une fiche créée en urgence, jamais terminée — rarement la seule erreur de cette fiche.",
        ],
      },
      {
        heading: "Comment vérifier sans y passer la journée",
        paragraphs: [
          "Exporter le catalogue en CSV, trier par SKU et chercher les doublons à l'œil fonctionne pour 50 produits. Pour 500, il faut un outil. Commerce Guardian détecte SKU manquants et doublons parmi ses 14 contrôles, avec pour chaque anomalie le produit concerné et l'action corrective en langage simple. L'analyse est locale : votre fichier reste dans votre navigateur.",
        ],
      },
      {
        heading: "Bonnes pratiques pour ne pas recommencer",
        paragraphs: [
          "Une convention de nommage simple et écrite (catégorie + modèle + variante), jamais de réutilisation d'un SKU supprimé, et un contrôle après chaque import massif — c'est là que naissent la plupart des doublons.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "Un catalogue propre commence par des références propres. Vérifiez les vôtres gratuitement ; si le rapport révèle plus que des SKU, le pilote à 149 € priorise toutes les corrections avec vous.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "fiches-produits-incompletes",
    eyebrow: "Guide Commerce Guardian",
    title:
      "Fiches produits incomplètes : photo, description, titre — le contrôle qualité avant de vendre",
    metaTitle: "Fiches produits incomplètes : le contrôle qualité avant de vendre",
    metaDescription:
      "Fiches sans photo, descriptions vides, titres en double : les défauts qui rendent un produit invendable avant même le prix. Checklist et test gratuit de votre catalogue Shopify ou PME.",
    keywords: [
      "fiche produit incomplète",
      "optimiser fiche produit Shopify",
      "description produit vide",
      "qualité fiche produit",
    ],
    lead: "Avant le prix, avant la livraison, avant la marque : le client juge la fiche. Une photo absente, une description vide ou un titre générique suffisent à faire passer au produit suivant — chez vous ou chez un concurrent. Ces défauts sont rarement volontaires ; ils naissent des imports fournisseurs et des fiches créées dans l'urgence.",
    ctaLabel: "Contrôler mes fiches gratuitement",
    sections: [
      {
        heading: "Les 5 défauts de fiche les plus fréquents",
        list: [
          {
            title: "Pas de photo",
            body: "(ou une seule, floue ou générique) : le produit disparaît visuellement de la grille.",
          },
          {
            title: "Description vide :",
            body: "rien pour convaincre, rien pour le référencement naturel.",
          },
          {
            title: "Description copiée du fournisseur :",
            body: "identique à celle de toutes les boutiques qui vendent le même produit.",
          },
          {
            title: "Titre en double :",
            body: "deux fiches indiscernables pour le client comme pour Google.",
          },
          {
            title: "Titre trop court ou codé :",
            body: "« Article 1234 » ne dit rien à personne et ne se cherche pas.",
          },
        ],
      },
      {
        heading: "La checklist qualité d'une fiche, en 30 secondes",
        paragraphs: [
          "Photo nette et propre au produit ? Description qui répond à « pour qui, pour quoi, en quoi » ? Titre unique, lisible, avec le mot que le client tape ? Prix et variantes cohérents ? Stock à jour ? Si une réponse est non, la fiche travaille contre vous.",
        ],
      },
      {
        heading: "Contrôler 500 fiches d'un coup",
        paragraphs: [
          "La checklist manuelle ne passe pas à l'échelle. Commerce Guardian applique ce contrôle à tout votre catalogue à partir d'un export CSV : fiches sans image, descriptions vides ou trop courtes, titres dupliqués font partie des 14 contrôles, avec un score de santé global et les corrections prioritaires. Gratuit, sans accès boutique, analyse dans votre navigateur.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "Améliorer ses fiches ne commence pas par réécrire 500 descriptions. Ça commence par savoir lesquelles sont cassées. Le diagnostic est gratuit ; le pilote à 149 € transforme la liste en plan de correction priorisé, avec un second passage pour mesurer le progrès.",
        ],
      },
    ],
  }),
]);

export const GUIDE_SLUGS = Object.freeze(GUIDE_ARTICLES.map((article) => article.slug));

export function getGuideArticle(slug) {
  return GUIDE_ARTICLES.find((article) => article.slug === slug) || null;
}
