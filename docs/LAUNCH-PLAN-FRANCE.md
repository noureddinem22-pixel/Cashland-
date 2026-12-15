# Plan de lancement France — DAHKA

> Statut : **PRÉPARÉ — non immatriculé**. Ce document décrit une intention
> commerciale et l'état réel du dépôt au 2026-12-15. Il ne déclare aucun revenu,
> aucune vente et aucune capacité non implémentée. Il ne remplace pas un avis
> juridique, fiscal ou comptable.

## 1. Décision de cadrage

- Marché principal : **France**, devise de référence **EUR**, fournisseur cible
  **Stripe**.
- L'Algérie et le DZD ne sont plus le cadrage par défaut : ils deviennent un
  marché secondaire qui exige une entité ou un merchant of record (Polar).
- Le code suit déjà ce cadrage : `lib/billing/pricing.js` fixe
  `DEFAULT_COUNTRY = "FR"` et `DEFAULT_CURRENCY = "eur"`.

## 2. Activité et prestations

Activité principale envisagée : prestations de services numériques et
informatiques.

- Création et maintenance de sites web.
- Développement d'applications et logiciels.
- Automatisation de processus professionnels.
- Intégration de solutions d'intelligence artificielle.
- Audit technique et assistance informatique.

La description définitive devra correspondre aux prestations réellement
exercées. Les offres ci-dessous sont des hypothèses commerciales à tester.

## 3. Offres et tarifs (hypothèses)

| Offre | Tarif de départ | Cadence |
| --- | --- | --- |
| Diagnostic technique | 49 € | forfait |
| Automatisation simple | 149 € | forfait |
| Site vitrine | 490 € | forfait |
| Maintenance technique | 49 € | par mois |

Ces montants sont portés par `lib/services/offers.js` et affichés sur
`/services`. Ils sont indicatifs : le devis précise le périmètre, le montant
final et les taxes applicables. Aucun paiement n'est encaissé depuis `/services`.

## 4. Canaux de revenus présents dans ce dépôt

| Canal | État | Preuve |
| --- | --- | --- |
| Abonnement chatbot Pro | **PRÊT, FERMÉ** tant que la facturation n'est pas configurée | `app/pricing`, `app/api/billing/checkout`, `lib/billing/` |
| Commande Pro manuelle (clé DAHKA) | **PRÊT** si `MANUAL_LICENSES=true` et secret de 32+ caractères | `scripts/issue-license.mjs`, `app/api/billing/license` |
| Devis prestations | **PRÊT** si `LEADS_WEBHOOK_URL` et les six `LEGAL_*` sont posés | `app/services`, `app/api/leads` (`plan=service`) |
| Contact Business / Entreprise | **PRÊT** avec les mêmes conditions | `app/pricing`, `app/api/leads` |
| Affiliation / catalogue Clic Dino | **INACTIF** tant qu'aucun feed n'est fourni | `lib/catalog/`, `/produits` |

Sans `LEADS_WEBHOOK_URL`, `/api/leads` reste fermé (`LEADS_NOT_CONFIGURED`).
Sans les `LEGAL_*`, les pages légales renvoient 404 et les formulaires de devis
sont remplacés par un lien `mailto:` (si `BILLING_SALES_EMAIL` est posé) ou par
un message d'attente.

## 5. Produits à développer ensuite

- NEXUS Business AI : abonnement logiciel.
- NEXUS Repair AI : diagnostic et maintenance.
- BOALEM AI : assistant multilingue.
- DziriGPT Infinity : assistant français, arabe et darija algérienne.
- AURA : automatisation.
- DREAMING : recherche et catalogue.
- CLIC DINO : commerce électronique.

Aucun de ces produits n'est implémenté dans ce dépôt. Chacun devra avoir sa
comptabilité analytique et ses obligations propres. Ne pas les annoncer comme
disponibles.

## 6. Architecture de paiement — état réel

- **Stripe** : code complet (Checkout, webhooks, portail, factures), désactivé
  par défaut. Nécessite une entité immatriculée dans un pays supporté, un compte
  vérifié et des IDs de prix récurrents. La France est supportée ; l'Algérie ne
  l'est pas.
- **Polar** : code complet en merchant of record, désactivé par défaut.
  Nécessite un compte, un KYC et des produits live.
- **Facturation** : les factures viennent du fournisseur. Un registre local
  (`db/migrations/0003_invoice_ledger.sql`) archive les références et les montants
  avec un numéro annuel sans trou, en ajout seul. Il ne produit pas de PDF et ne
  remplace pas la facture du fournisseur ; les mentions obligatoires restent à
  valider par un comptable. Les ventes manuelles encaissées hors prestataire
  sont enregistrées avec `npm run license:issue -- --invoice`.
- **Comptabilité analytique** : partielle. `npm run accounting:export` produit un
  CSV du registre de factures, filtrable par exercice, à remettre au comptable.
  Le métadonnée `product` du checkout et les champs `source` / `plan` / `offer`
  des leads permettent de segmenter les revenus par canal, sans remplacer un
  outil comptable.
- **Devis** : le formulaire `/services` collecte la demande ; la validation
  écrite du devis reste une action humaine.

## 7. Conditions de lancement et contrôles

| Condition | Contrôle concret | État au 2026-12-15 |
| --- | --- | --- |
| Immatriculation validée | action propriétaire | **NON FAIT** |
| Compte bancaire adapté | action propriétaire | **NON FAIT** |
| Obligations fiscales et sociales | avis comptable + `STRIPE_AUTOMATIC_TAX=true` | **À FAIRE** |
| CGV et mentions légales | six valeurs `LEGAL_*`, puis `npm run check:env` | **NON CONFIGURÉ** (404) |
| Facturation testée | `npm run billing:preflight -- --check-provider` | **BLOQUÉ** |
| Paiements sandbox validés | clé de test Stripe + un checkout réel en test | **NON FAIT** |
| Sécurité et sauvegardes | `npm run scan:secrets`, `npm run audit:repo`, sauvegardes côté hébergeur | **PARTIEL** |

Commandes de contrôle :

```bash
npm run check:env          # cohérence des variables
npm run billing:preflight  # blocages de lancement
npm test                   # 485 tests unitaires
npm run build              # build de production
npm run verify             # format, lint, secrets, audit, env, tests, build
```

`billing:preflight` reste **BLOCKED** tant que `BILLING_ENABLED` ou
`MANUAL_LICENSES`, `BILLING_COOKIE_SECRET` et les six `LEGAL_*` ne sont pas
posés. C'est le comportement attendu avant immatriculation.

## 8. Règle de preuve

Aucune vente et aucune recette ne sont déclarées avant preuve d'encaissement.
`/api/billing/status` et le fournisseur restent la source de vérité ; les
webhooks sont une piste d'audit, pas une reconnaissance de revenu.

## 9. Prochaines actions

Propriétaire :

1. Immatriculer l'activité et ouvrir le compte bancaire.
2. Fournir les six valeurs `LEGAL_*` et faire relire CGV / mentions légales.
3. Créer le compte Stripe (ou Polar) au nom de l'entité et générer les prix
   récurrents avec `npm run stripe:setup`.
4. Configurer `LEADS_WEBHOOK_URL`, `BILLING_SALES_EMAIL`, Upstash et le webhook
   d'e-mails.
5. Valider un paiement sandbox, puis seulement activer `BILLING_ENABLED`.

Dépôt :

1. PDF de facture : **non généré ici**. La recommandation experte est de laisser
   le fournisseur émettre la facture (Stripe Invoicing le fait pour les
   abonnements et les factures ponctuelles) et de garder le registre local comme
   index et archive. Ne pas fabriquer un PDF maison sans validation comptable.
2. Export comptable : **implémenté** avec `npm run accounting:export`
   (`--year 2026`, `--sep ";"`, `--out factures-2026.csv`).
3. Réponses du modèle en anglais : **non implémentées** (décision D2 ouverte).

## 10. Chemin d'immatriculation le plus court

Information opérationnelle, pas un conseil juridique ou fiscal. Faire valider la
structure et la TVA par un expert-comptable avant la première facture.

### Décision 1 — où se trouve l'établissement ?

| Situation | Structure à étudier | Raison |
| --- | --- | --- |
| Résident fiscal français, prestations de services | micro-entreprise, guichet unique INPI | création en ligne, comptabilité allégée, facturation possible dès le SIRET |
| Associés, levée de fonds, charges importantes | SASU ou EURL | coûts et formalités supérieurs, mais cadre adapté |
| Résident algérien sans établissement en France | Polar (merchant of record) pour le numérique | Stripe France exige une entité française ; ne jamais utiliser un compte personnel |

### Décision 2 — TVA

Vérifier le seuil de franchise en base en vigueur sur `impots.gouv.fr` avant
d'émettre la première facture. En franchise, la facture porte la mention
« TVA non applicable, art. 293 B du CGI ». Hors franchise, activer
`STRIPE_AUTOMATIC_TAX=true` et collecter le numéro de TVA du client
professionnel.

### Séquence, avec la preuve attendue à chaque étape

1. **Immatriculation** — preuve : SIRET et avis de situation.
2. **Banque** — preuve : IBAN au nom de l'entité, pas du dirigeant.
3. **Fournisseur de paiement** — preuve : `npm run billing:preflight -- --check-provider`
   sans blocage.
4. **Mentions légales** — preuve : `npm run check:env` OK et pages légales en 200.
5. **Leads** — preuve : une demande `/services` reçue par le propriétaire.
6. **Sandbox** — preuve : `npm run stripe:setup` en mode test, checkout, webhook
   et facture visibles.
7. **Go-live** — `BILLING_ENABLED=true`, puis
   `npm run verify:prod -- --chat` sans échec.

### Ce que l'IA ne peut pas faire

Signer une déclaration, obtenir un SIRET, ouvrir un compte bancaire, accepter des
CGV au nom de l'entité ou engager une dépense. Ces actes exigent l'identité du
propriétaire et restent hors du dépôt.
