# Plan de développement expert — DAHKA ONE

Date : 2026-12-17. Périmètre : `Cashland-` et l'écosystème DAHKA ONE.
Ce document répond à une question unique : **quelles solutions expertes faut-il
pour développer tout l'ensemble, dans quel ordre, et avec quelles preuves ?**

## 1. Résumé exécutif

Cinq décisions structurent tout le reste.

1. **Encaisser via Polar, pas Stripe.** Polar est Merchant of Record et couvre
   l'Algérie pour les payouts Stripe Connect Express ; Stripe Payments n'y est pas
   disponible. La licence manuelle reste le filet de sécurité.
2. **Une passerelle IA multi-fournisseur.** Le Worker Cloudflare reste primaire,
   un endpoint OpenAI-compatible devient le repli. Workers AI coûte 0,011 $ /
   1 000 Neurons avec 10 000 Neurons gratuits par jour : le coût n'est pas le
   frein, la qualité et l'évaluation le sont.
3. **Évaluation Darija avant fine-tuning.** Les modèles « Darija » publics sont
   majoritairement marocains (`ary`). L'algérien est `arq`. Il faut un jeu d'or
   algérien, une mesure, puis un RAG sur documents curés — pas un modèle importé
   sans preuve.
4. **Postgres multi-tenant avant nouvelles fonctionnalités.** Le schéma RLS, les
   memberships et les tâches existent déjà. La prochaine brique est
   l'authentification et la persistance des exécutions, pas un 13e module.
5. **Vendre un résultat, pas une démo.** Chaque application doit produire un
   livrable exportable, historisé et approuvable. C'est ce qui transforme douze
   modules en produit payant.

## 2. Diagnostic

| Brique | État réel | Écart à combler |
| --- | --- | --- |
| Chat public | Déployé, testé, quota gratuit et Pro | Qualité Darija non mesurée |
| 12 applications `/apps` | Déployées, déterministes, testées | Pas d'historique ni d'export |
| Facturation | Stripe + Polar + licences manuelles, webhooks, ledger | Identité légale et compte Polar absents |
| AI Core | Worker unique, auth interne, tâches Postgres | Un seul fournisseur, pas de fallback |
| Données | Schéma RLS, memberships, audit, ledger | Pas d'auth utilisateur, pas de runs applicatifs |
| Recherche | Recherche lexicale dans DREAMING | Pas d'embeddings ni de citations |
| Darija | Détection fr/ar/darija/en | Pas de jeu d'or ni de métrique publiée |
| Observabilité | `/api/health`, logs plateforme | Pas de traces, SLO ni alerting |

## 3. Solutions expertes

### 3.1 Paiement et entité légale — Polar MoR

**Décision.** Ouvrir un compte Polar, activer Stripe Connect Express pour les
payouts, créer les produits Pro mensuel/annuel par devise, puis brancher
`POLAR_ACCESS_TOKEN`, `POLAR_PRODUCT_PRO_*` et `POLAR_WEBHOOK_SECRET`. Garder
`MANUAL_LICENSES=true` comme canal de secours.

**Pourquoi.** La documentation Polar liste l'Algérie parmi les pays éligibles aux
payouts via Stripe Connect Express, et rappelle que Stripe Payments n'a pas besoin
d'être disponible dans le pays du vendeur puisque Polar encaisse en tant que
Merchant of Record. Stripe Payments, lui, ne couvre pas l'Algérie.

**Mise en œuvre.**

- Renseigner les six `LEGAL_*` avec l'identité réelle : aucune page légale ne doit
  être publiée avec des données inventées.
- Créer les produits Polar et reporter les IDs dans Vercel.
- Lancer `npm run billing:preflight -- --check-provider` puis
  `npm run verify:prod -- --expect-commit <sha> --chat`.
- Activer `BILLING_ENFORCEMENT=true` et Upstash pour le plafond Pro serveur.

**Limite.** Les frais, la fiscalité et le compte marchand relèvent du propriétaire.
Aucun chiffre de revenu ne doit être annoncé avant un encaissement réel.

### 3.2 Passerelle IA multi-fournisseur

**Décision.** Introduire `lib/ai/gateway.js` : une interface unique
`completeChat({ messages })` avec ordre de fournisseurs, timeout, classification
d'erreurs et repli. Le Worker Cloudflare reste le fournisseur par défaut ;
`AI_GATEWAY_OPENAI_BASE_URL`, `AI_GATEWAY_OPENAI_API_KEY` et
`AI_GATEWAY_OPENAI_MODEL` activent un repli compatible OpenAI.

**Pourquoi.** Le master plan identifiait un seul adaptateur comme risque de
disponibilité. Une passerelle permet de changer de modèle sans toucher aux routes,
de mesurer le taux de repli et d'éviter qu'une panne fournisseur devienne une panne
produit.

**Mise en œuvre.**

- `AI_GATEWAY_ORDER` contrôle l'ordre (`cloudflare-worker,openai-compatible`).
- Chaque tentative renvoie un code stable : `RATE_LIMITED`, `UPSTREAM_ERROR`,
  `PROVIDER_UNAVAILABLE`, `INVALID_PROVIDER_RESPONSE`, `ALL_PROVIDERS_FAILED`.
- Aucun secret n'est journalisé ; les erreurs ne contiennent que le nom du
  fournisseur et le statut.
- Coût : 0,011 $ / 1 000 Neurons, 10 000 Neurons gratuits par jour, remise à zéro
  à 00:00 UTC. Router les tâches simples vers un petit modèle et réserver le grand
  modèle au chat.

**Limite.** Sans clé de repli, la passerelle reste mono-fournisseur. Le repli doit
être testé avec un faux `fetch` avant d'être activé en production.

### 3.3 Darija algérienne — évaluation d'abord

**Décision.** Construire un jeu d'or `arq` (arabe algérien, scripts arabe et
arabizi), mesurer la détection et la qualité de réponse, puis décider d'un RAG ou
d'un fine-tuning sur preuve.

**Pourquoi.** `SI2M-Lab/DarijaBERT` déclare `ar` et `ary` : c'est du marocain, pas
de l'algérien. Atlas-Chat et GemMaroc ciblent également le marocain. Le papier
DziriBOT montre qu'un agent conversationnel algérien combine NLU spécialisée, RAG
sur documentation métier et fine-tuning de DziriBERT. Transférer un modèle
marocain sans mesure est un pari, pas une solution.

**Mise en œuvre.**

- `lib/ai/eval/darija.js` + `npm run eval:darija` : accuracy par langue, matrice de
  confusion, seuil bloquant.
- Ajouter progressivement des phrases réelles anonymisées, avec accord d'usage.
- Brancher un RAG sur les documents métier (catalogue, FAQ, procédures) avant
  d'envisager un fine-tuning coûteux.
- Toute promesse commerciale doit distinguer français, arabe standard et darija
  algérienne ; ne jamais promettre l'anglais.

**Limite.** Un jeu d'or de 40 phrases prouve la détection, pas la qualité de
réponse. La qualité exige une évaluation humaine et un corpus métier.

### 3.4 RAG et citations

**Décision.** Recherche hybride : lexicale BM25 d'abord (implémentée), embeddings
ensuite, reranking en dernier. Chaque réponse doit citer le document et l'extrait.

**Pourquoi.** La recherche purement vectorielle rate les références exactes
(numéros, noms de produits) ; la recherche purement lexicale rate les paraphrases.
Le RAG réduit les hallucinations et rend les réponses auditables.

**Mise en œuvre.**

- `lib/retrieval/retriever.js` : découpage, BM25, citations, déterministe.
- Ajouter un index d'embeddings (pgvector) quand le volume dépasse quelques
  centaines de documents.
- Reranker les 20 premiers candidats, garder les 5 meilleurs.
- Filtrer par tenant et par permission avant toute génération.
- Afficher la source dans l'interface et conserver la trace de la version du
  document.

**Limite.** Un RAG n'est fiable que si les documents sont à jour et autorisés. La
fraîcheur et les droits sont des problèmes de produit, pas de modèle.

### 3.5 Données, authentification et multi-tenant

**Décision.** Réutiliser `dahka.tenants`, `tenant_memberships`, `tasks`,
`approvals`, `agent_runs` et `audit_events`. Ajouter une authentification
serveur (Better Auth ou Auth.js) et persister les exécutions des applications.

**Pourquoi.** Le schéma et les tests RLS existent déjà. Ajouter un 13e module sans
identité ni historique crée de la dette. L'authentification débloque l'historique,
les exports, les quotas par compte et la facturation B2B.

**Mise en œuvre.**

- Auth par lien magique ou OAuth ; jamais de `tenant_id` fourni par le client.
- `SET LOCAL dahka.tenant_id` dans chaque transaction, membership revérifiée.
- Table `app_runs` (tenant, app, input, output, version, created_at) avec RLS.
- Rétention et suppression sur demande (RGPD).
- Quotas par plan, audit de chaque action sensible.

**Limite.** L'auth ajoute des obligations : vérification d'e-mail, récupération de
compte, journalisation, DPA fournisseurs.

### 3.6 Productiser les douze applications

**Décision.** Transformer chaque module en workflow : entrée, exécution, résultat
exportable (JSON/CSV/PDF), historique, approbation et partage.

**Pourquoi.** Un formulaire qui affiche du JSON est une démo. Un livrable daté,
versionné et exportable est un produit.

**Mise en œuvre par ordre de valeur.**

1. FIN-LOG : export CSV/PDF, rapprochement, alertes.
2. PROOFFLOW : checklist signée, pièces jointes, gate de livraison.
3. PROJECTFLOW : import/export, dépendances, WIP.
4. NEXUS Business : pipeline, relances, conversion.
5. DREAMING : index documentaire, citations, permissions.
6. Les autres : templates et exports.

**Limite.** Les exports PDF et les pièces jointes exigent un stockage objet et une
politique de rétention.

### 3.7 Croissance mesurable

**Décision.** SEO programmatique par application, funnel first-party, CRM minimal,
et boucle affiliée.

**Pourquoi.** Les pages `/apps/*` sont déjà indexables et dans le sitemap. Le
funnel existe (`/api/events`). Il manque la mesure de conversion par application et
le suivi des leads.

**Mise en œuvre.**

- Une page marketing par application avec cas d'usage, limites et CTA.
- Événements `app_view`, `app_run`, `app_export`, `app_upgrade_click`.
- Tableau de bord : visite → exécution → lead → paiement.
- CRM : webhook leads, qualification NEXUS Business, relances.
- Contenu : guides français/darija, comparatifs, transparence.

**Limite.** Pas de revenu tant que le paiement et les pages légales ne sont pas
actifs.

### 3.8 Fiabilité, sécurité et coûts

**Décision.** Traces OpenTelemetry, erreurs Sentry, uptime, sauvegardes testées,
SLO et budget d'alerte.

**Pourquoi.** Un produit payant doit prouver sa disponibilité et borner ses coûts.

**Mise en œuvre.**

- `requestId` sur chaque route, logs structurés, traces des appels fournisseur.
- SLO : 99,5 % de disponibilité mensuelle, p95 chat < 8 s.
- Sauvegardes Postgres quotidiennes, restauration testée chaque trimestre.
- Budget : alerte à 50 %, 80 % et 100 % du coût IA mensuel.
- Revue mensuelle des dépendances (`npm audit --audit-level=high`).

## 4. Architecture cible

```text
Navigateur
  └─ Next.js App Router (Vercel)
       ├─ /apps + /apps/[slug]        UI produit
       ├─ /api/apps                   exécution déterministe
       ├─ /api/chat                   chat public
       ├─ /api/ai-core/*              service-à-service
       └─ /api/billing/*              Stripe / Polar / licences
            │
            ├─ lib/ai/gateway.js      Worker Cloudflare → OpenAI-compatible
            ├─ lib/retrieval/         BM25 → embeddings → rerank, citations
            ├─ lib/ai/eval/darija.js  jeu d'or arq, accuracy
            └─ Postgres (RLS)
                 ├─ dahka.tenants / memberships / tasks / approvals
                 ├─ dahka_billing.* / invoice_ledger
                 └─ app_runs (à ajouter)
```

## 5. Feuille de route

### 0–30 jours — vendre et mesurer

- Identité légale réelle, pages légales actives, Polar ou licence manuelle.
- Passerelle IA déployée avec repli testé.
- Évaluation Darija publiée avec seuil.
- RAG lexical + citations dans DREAMING.
- Funnel `app_view` / `app_run` / `app_export`.
- **Critère de sortie** : un paiement réel encaissé, une licence activée, un
  tableau de bord de funnel consultable.

### 30–90 jours — produit et rétention

- Auth + `app_runs` + exports FIN-LOG/PROOFFLOW.
- Embeddings pgvector + reranking.
- CRM leads et relances.
- Observabilité et SLO.
- **Critère de sortie** : 10 clients payants, taux d'activation > 40 %, p95 < 8 s.

### 90–180 jours — échelle

- Multi-tenant B2B, rôles, approbations.
- Fine-tuning Darija si l'évaluation le justifie.
- Catalogue Clic Dino réellement publié.
- Partenariats et affiliation mesurée.
- **Critère de sortie** : MRR stable, churn < 5 %/mois, marge brute > 70 %.

## 6. Modèle de coûts (ordre de grandeur)

| Poste | Hypothèse | Coût |
| --- | --- | --- |
| Workers AI | 0,011 $ / 1 000 Neurons, 10 000 gratuits/jour | Quasi nul au démarrage |
| Vercel | Hobby puis Pro | 0 puis ~20 $/mois |
| Postgres | Neon/Supabase managé | ~0–25 $/mois |
| Upstash Redis | Quota Pro | ~0–10 $/mois |
| Polar | Frais MoR | Voir la grille Polar |
| Observabilité | Sentry/Logtail | ~0–30 $/mois |

Le risque financier vient du volume de génération et du stockage, pas du prix
unitaire des Neurons. Mettre des quotas et des alertes avant d'ouvrir le trafic.

## 7. Registre des risques

| Risque | Probabilité | Impact | Réduction |
| --- | --- | --- | --- |
| Identité légale incomplète | Élevée | Blocage de vente | Checklist propriétaire, pas de faux |
| Qualité Darija insuffisante | Moyenne | Churn | Jeu d'or, RAG, humain dans la boucle |
| Panne fournisseur IA | Moyenne | Indisponibilité | Passerelle + repli |
| Coût IA non borné | Moyenne | Marge | Quotas, alertes, routage |
| Fuite de données tenant | Faible | Critique | RLS, revue, tests d'intégration |
| Stock Clic Dino indisponible | Élevée | Catalogue vide | Ne pas publier, garder `/produits` fermé |
| Dépendance à Vercel | Moyenne | Continuité | Build reproductible, rollback par commit |

## 8. Actions réservées au propriétaire

1. Fournir les six `LEGAL_*` réels.
2. Ouvrir Polar et Stripe Connect Express, créer les produits.
3. Fournir `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, IDs produits.
4. Fournir `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`.
5. Configurer `CLIC_DINO_FEED_URL` quand la boutique est disponible.
6. Décider des prix et des devises réellement vendues.

Aucune de ces valeurs ne doit être inventée ni commitée.

## 9. Indicateurs

- **Acquisition** : visites `/apps`, taux de clic vers une application.
- **Activation** : exécutions par visite, première valeur en < 2 minutes.
- **Conversion** : lead → paiement, licence activée.
- **Rétention** : exécutions récurrentes, churn mensuel.
- **Qualité** : accuracy Darija, taux de repli IA, p95 latence.
- **Marge** : coût IA / MRR, marge brute.

## 10. Sources vérifiées

- Polar, pays éligibles aux payouts (Algérie listée) :
  https://polar.sh/docs/merchant-of-record/supported-countries
- Cloudflare Workers AI, tarification (0,011 $ / 1 000 Neurons, 10 000
  gratuits/jour) : https://developers.cloudflare.com/workers-ai/platform/pricing/
- DziriBOT, agent conversationnel algérien avec RAG :
  http://arxiv.org/abs/2602.02270
- Atlas-Chat, dialecte marocain : http://arxiv.org/abs/2409.17912
- GemMaroc, darija marocaine : http://arxiv.org/abs/2505.17082
- DarijaBERT, langues `ar` et `ary` (marocain) :
  https://huggingface.co/SI2M-Lab/DarijaBERT
- PostgreSQL, Row Security Policies :
  https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Next.js App Router : https://nextjs.org/docs/app
- Better Auth : https://www.better-auth.com/docs
- OpenTelemetry : https://opentelemetry.io/docs/

## 11. Première livraison technique

Cette livraison ajoute les trois fondations qui ne dépendent d'aucun secret :

- `lib/ai/gateway.js` : passerelle multi-fournisseur, fallback et erreurs stables.
- `lib/retrieval/retriever.js` : découpage, BM25 et citations, branché sur DREAMING.
- `lib/ai/eval/darija.js` + `npm run eval:darija` : jeu d'or `arq` et mesure.
- `app/api/apps/export` : livrables JSON/CSV et funnel `app_view`, `app_run`,
  `app_export`, sans stockage serveur.

Résultats de cette livraison : passerelle 10/10, recherche 5/5, évaluation Darija
42/42, repli d'inférence 11/11, export 8/8, E2E apps 4/4, suite complète
645 tests / 643 pass / 0 fail. La détection a aussi été corrigée : les marqueurs
arabes sont désormais comparés sur des mots entiers, sinon `راك` matchait dans
`الاشتراك`. Le score de 42/42 est une baseline de non-régression sur un jeu
d'or interne, pas une preuve de qualité conversationnelle.

Déploiement initial : PR #79 fusionnée dans `main` (`2d68ba9`), citations
DREAMING actives en production. Dernier déploiement : PR #80 (`d2ddadb`),
export JSON/CSV actif. `npm run verify:prod -- --expect-commit d2ddadb --chat`
→ 18/18 contrôles réussis.

Le reste de la feuille de route est séquencé ci-dessus ; les éléments marqués
« propriétaire » ne peuvent pas être exécutés sans données réelles.
