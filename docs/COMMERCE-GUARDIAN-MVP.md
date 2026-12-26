# DAHKA Commerce Guardian — MVP local (v1)

Diagnostic qualité de catalogue e-commerce, **100 % local** : le marchand dépose
l'export CSV de sa boutique, le navigateur analyse et affiche le rapport.
Aucune donnée n'est envoyée à un serveur, aucun compte n'est créé, rien n'est
conservé après la fermeture de la page.

## Lancer

```bash
npm ci
npm run dev
# ouvrir /commerce-guardian
```

Page liée depuis la section pilote Commerce Guardian de `/services`.
Produit déployé et validé pour la découverte le 26/12/2026 : page indexable,
présente dans le sitemap et autorisée par `robots.txt`, métadonnées FR/EN
avec Open Graph et Twitter Card.

## Ce qui est implémenté

- **Moteur de règles** `lib/commerce-guardian/engine.js` : 14 contrôles
  déterministes R01–R14 (SKU manquant/dupliqué, prix absent, promotion
  incohérente, rupture, stock négatif, image, description, titre,
  catégorie, code-barres, poids, variantes incohérentes, SEO de base),
  sévérités critique/majeure/mineure, messages marchands FR/EN et actions
  correctives. Les brouillons/archivés sont ignorés pour ne pas polluer le score.
- **Score de santé** : poids par règle (somme 100), pénalité proportionnelle
  à la part de produits concernés, mentions Excellent/Bon/À corriger/Critique,
  garde-fou : « Excellent » interdit s'il reste une anomalie critique.
- **Import CSV** `lib/commerce-guardian/csv.js` : séparateurs `,` `;`
  tabulation, guillemets, BOM, décimales FR/EN, en-têtes Shopify FR/EN,
  regroupement des variantes et images par handle (y compris les lignes
  image Shopify sans titre ni SKU), limites 20 Mo / 50 000 lignes, erreurs
  explicites en langage simple, modèle CSV téléchargeable.
- **Rapport** `app/commerce-guardian/` : score, compteurs par sévérité,
  3 corrections prioritaires, anomalies filtrables, export JSON et
  impression/PDF navigateur, catalogue d'exemple intégré, FR/EN.
- **Exemple public partageable** `#exemple-rapport` : rapport complet d'un
  catalogue fictif de 3 produits, visible sans import ni JavaScript, lien
  copiable depuis la page. Aucune donnée client.
- **Conversion** : appel à l'action pilote 149 € en tête de page, dans le
  rapport importé et sous l'exemple, vers le formulaire existant
  `/services?offer=commerce-guardian#devis`. Aucune collecte sur la page
  Commerce Guardian : le formulaire de `/services` n'envoie les coordonnées
  qu'avec un consentement explicite, via la destination leads existante.
- **Tests** `tests/commerce-guardian.test.js` : catalogues de référence
  (propre = 100, catastrophique < 50), doublons, garde-fou du score,
  brouillons, imports Shopify EN et FR point-virgule, erreurs et limites.

## Ce qui n'est pas implémenté (restes pour la production)

- Comptes utilisateurs, tenants, historique d'imports et comparaison de scores.
- Connexion Shopify OAuth lecture seule et webhooks.
- Alertes e-mail et surveillance continue.
- Rapport PDF côté serveur et lien partageable révocable par catalogue client
  (l'exemple public fictif, lui, est partageable par ancre).
- Facturation réelle (l'offre pilote 149 € de `/services` reste sur devis).
- Hébergement de production, sauvegardes, observabilité, pages légales
  validées, soumission Shopify App Store.
- Interface AR/darija (le MVP est FR/EN ; les chaînes sont externalisées
  dans `lib/commerce-guardian/copy.js` et les messages du moteur).

Aucun de ces éléments n'est simulé : l'interface ne prétend ni compte, ni
surveillance, ni encaissement.
