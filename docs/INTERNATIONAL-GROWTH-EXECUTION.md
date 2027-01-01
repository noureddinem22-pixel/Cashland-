# DAHKA — plan d'exécution croissance internationale

Ce document transforme les briques déjà présentes dans Cashland- en séquence commerciale mesurable. Il ne constitue ni une prévision, ni une promesse de revenus. Aucun chiffre de vente n'est réputé acquis sans preuve de paiement et de rapprochement.

## 1. Architecture de revenus à privilégier

| Offre | Client | Mode de revenu | Condition de lancement |
|---|---|---|---|
| DAHKA Free | Particuliers | Acquisition / activation | Quotas et coûts IA surveillés |
| DAHKA Pro | Individuels / indépendants | Abonnement mensuel ou annuel | Fournisseur MoR, prix produit, taxes, CGV, médiation et webhook validés |
| DAHKA Business | Petites équipes | Abonnement / devis | Limites d'usage, sièges et support réellement implémentés |
| DAHKA Enterprise | Organisations | Contrat négocié | Sécurité, DPA, SLA, support, facturation et revue juridique |
| DAHKA Apps API | Développeurs | Quota/API facturable | Compteur durable, authentification, limites, idempotence, facture et suivi du coût par appel |
| Prestations DAHKA | PME | Diagnostic, automatisation, sites et maintenance | Devis accepté, périmètre et livraison écrits |
| Affiliation Clic Dino | Acheteurs e-commerce | Commission d'affiliation | Boutique accessible, flux réel, conditions du programme et liens trackés |

Ne pas vendre de fonction qui n'est pas livrée. Ne pas présenter un compteur d'usage comme une facturation tant que le prélèvement et le rapprochement ne sont pas effectifs.

## 2. Séquence d'ouverture des marchés

1. **France / zone euro** : premier marché, support en français, prix EUR réellement configurés chez le fournisseur, identité légale et médiateur de consommation publiés.
2. **Marchés anglophones** : anglais commercial complet, prix USD/GBP/CAD/AUD/NZD et test du checkout par pays.
3. **Golfe** : arabe RTL et anglais, prix AED/SAR/QAR/KWD/BHD/OMR/JOD, règles fiscales locales confirmées.
4. **Maghreb** : français, arabe et darija algérienne ; fournisseur MoR et versement vérifiés pour le pays réel de l'entité.
5. **Autres marchés** : activer une devise uniquement après couverture du prix, moyen de paiement, taxes, support et remboursement.

Le dépôt contient déjà un price book multi-devises et des gates de lancement par marché. Les prix affichés ne prouvent pas qu'un paiement local est possible : chaque devise doit avoir son identifiant produit/prix fournisseur et passer le préflight.

## 3. Fournisseur de paiement

- Garder le checkout fermé tant que l'entité, le bénéficiaire des versements, le KYC, le compte bancaire de versement, les taxes et les pages légales ne sont pas validés.
- Polar est un candidat MoR à étudier : sa documentation actuelle liste la France et l'Algérie pour les comptes de versement. Cela ne garantit pas l'acceptation du dossier, du type d'entité ou du compte bancaire ; le KYC et le premier versement doivent être confirmés dans le compte réel.
- Paddle indique travailler avec les entreprises logicielles hors pays explicitement exclus ; obtenir une confirmation écrite de l'éligibilité de l'entité et du circuit de versement avant de l'intégrer.
- Ne pas créer de société étrangère uniquement pour contourner une restriction de paiement sans analyse comptable et fiscale.

## 4. Parcours de conversion à instrumenter

`landing_view → pricing_view → upgrade_clicked → checkout_started → checkout_success → license_activated → retained`

Événements complémentaires : `quota_reached`, `checkout_failed`, `lead_submitted`, `lead_failed`, `catalog_view`, `product_click`.

Pour chaque période et canal, mesurer :
- visites qualifiées et coût d'acquisition (CAC) ;
- activation à J1/J7 et conversion visiteur → essai → paiement ;
- MRR, ARR annualisé, revenu moyen par compte (ARPA) et nouveaux revenus ;
- churn clients et revenus, remboursements et échecs de paiement ;
- coût IA par utilisateur actif et par abonné ;
- marge contributive après fournisseur IA, paiement, hébergement, support, remboursements et acquisition ;
- rétention par cohorte, LTV et ratio LTV/CAC.

Les événements du dépôt peuvent être ignorés si le collecteur n'est pas configuré ; les compteurs d'administration nécessitent leur stockage durable. Avant d'optimiser les campagnes, vérifier la persistance, la déduplication et le rapprochement entre événement, checkout et paiement confirmé.

## 5. Scénarios de taille — calculs, pas prévisions

À titre d'illustration seulement, avec un revenu moyen hypothétique de **10 € par abonné payant et par mois** :

| Abonnés payants | Revenu mensuel brut théorique | Revenu annuel brut annualisé |
|---:|---:|---:|
| 1 000 | 10 000 € | 120 000 € |
| 10 000 | 100 000 € | 1 200 000 € |
| 100 000 | 1 000 000 € | 12 000 000 € |

Ces montants sont avant taxes, commissions, remboursements, impayés, coûts IA, hébergement, salaires, support, marketing et autres charges. Ils ne constituent pas une estimation du revenu actuel ni une garantie. Le nombre d'abonnés doit être démontré par des paiements confirmés et des abonnements actifs.

## 6. Plan d'exécution par jalons

### Jalon A — Fiabiliser avant acquisition payante
- Corriger les mentions obsolètes et compléter les coordonnées du médiateur désigné.
- Valider l'identité juridique, les taxes, les conditions, la politique de confidentialité et le remboursement.
- Vérifier les prix et identifiants fournisseur en sandbox pour EUR d'abord.
- Tester checkout, webhook signé, doublon webhook, annulation, remboursement, facture, activation et révocation de licence.
- Configurer le stockage durable du funnel et rapprocher les événements des paiements confirmés.
- Mesurer le coût réel d'une conversation et d'un appel API.

### Jalon B — Vendre manuellement et apprendre
- Vendre les prestations sur devis avec périmètre, délai, livrable et conditions écrits.
- Enregistrer chaque lead, devis, acceptation, paiement reçu, livraison et demande de support.
- Recueillir les retours des premiers clients et mesurer le temps de livraison et la marge contributive.
- Ne pas activer un abonnement automatique avant que l'ensemble du parcours soit validé.

### Jalon C — Lancement contrôlé du SaaS
- Ouvrir un seul marché et une seule devise validés.
- Activer le fournisseur et les secrets uniquement après KYC, validation fiscale et accord explicite du propriétaire.
- Faire un test de bout en bout avec compte test puis, séparément, un contrôle réel autorisé.
- Suivre conversion, rétention, coût de service et remboursements avant d'augmenter le budget d'acquisition.

### Jalon D — Répéter puis étendre
- Améliorer onboarding, activation, qualité des réponses, référencement et contenus par marché.
- Ajouter Business/API seulement après validation des limites, du stockage de consommation et de la facturation.
- Ouvrir les marchés suivants un par un, jamais par simple conversion automatique de devise.
- Augmenter les dépenses marketing seulement si la marge contributive et le LTV/CAC observés sont positifs et stables.

## 7. Critères d'acceptation

- Aucun secret dans le code ou les journaux.
- Aucun checkout actif sans préflight vert, identité et conditions vérifiées.
- Aucun prix local sans identifiant fournisseur correspondant.
- Aucun revenu déclaré sans paiement confirmé et rapprochement comptable.
- Aucun budget d'acquisition augmenté sans CAC et marge observés.
- Aucun déploiement de production, changement DNS ou activation de paiement réel sans validation explicite.
