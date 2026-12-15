# Alignement business — DAHKA

Profil fourni le 2026-12-14 :

- Activité : marketing d'affiliation et e-commerce (découverte, promotion,
  distribution de produits).
- Canaux : boutique en ligne **Clic Dino** et **TikTok**.
- Marché principal : **France**. Ambition internationale.
- Langues : **français et anglais**.

Ce document confronte ce profil à ce que le dépôt fait réellement. Il ne déclare
aucune capacité qui n'existe pas.

## 1. Ce que ce dépôt est

`Cashland-` (package `dahka-chatbot@1.3.0`) est un **chatbot Next.js par abonnement** :

- chat FR + darija algérienne via un Worker Cloudflare ;
- offres Free / Pro / Business / Enterprise, paiement Stripe ou Polar ;
- catalogue de prix multi-devises, **EUR par défaut pour la France** ;
- pages légales françaises, désactivées tant que les six `LEGAL_*` ne sont pas posés ;
- `noindex` assumé (produit privé, pas un site marchand).

Ce n'est **pas** la boutique Clic Dino. Depuis le 2026-12-14, le dépôt contient
une interface FR/EN, une page de transparence affiliation et un adaptateur de feed
produit **inactif par défaut** ; il n'existe toujours aucun programme d'affiliation
signé, aucun feed fourni ni aucune intégration API TikTok.

## 2. Matrice d'alignement

| Exigence business  | État         | Preuve                                                                                                                                                               | Écart                            |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Marché France      | **CONFIRMÉ** | `lib/billing/pricing.js` : `DEFAULT_COUNTRY = "FR"`, `DEFAULT_CURRENCY = "eur"`                                                                                      | Aucun                            |
| Langue française   | **CONFIRMÉ** | UI, pages légales, emails                                                                                                                                            | Aucun                            |
| Langue anglaise    | **UI EN**    | `lib/i18n/locales.js` + `lib/i18n/messages.js` + sélecteur (cookie `dahka_locale`) ; `<html lang>` et `dir` suivent la locale ; les réponses du modèle restent FR/darija et la copie EN l'annonce explicitement | Réponses EN (D2) |
| Affiliation        | **PARTIEL**  | `lib/affiliate/links.js` (URL https validées, liste d'hôtes, UTM) et page publique `/transparence-affiliation` FR/EN ; aucun lien affilié actif | Programme partenaire, feed réel |
| Boutique Clic Dino | **SQUELETTE** | `lib/catalog/feed.js` + `/api/catalog` valident un feed https, borné en taille, avec produits normalisés ; aucun feed fourni | `CLIC_DINO_FEED_URL`, `AFFILIATE_ALLOWED_HOSTS` |
| Canal TikTok       | **CONVENTIONS** | `docs/AFFILIATE_UTM.md` : sources/supports UTM, liens construits par `buildUtmUrl` ; aucune intégration API | Identifiants TikTok (D4) |
| Transparence       | **LIENS OK** | `/transparence-affiliation` publique FR/EN, liée depuis le pied de page et les pages légales ; facturation déjà transparente | Mettre à jour quand un lien réel est actif |
| International      | **PARTIEL**  | Multi-devises, locales de pricing, UI FR/EN ; chat non multilingue | Chat EN (D2) |
| Pages légales      | **PRÉPARÉ**  | Gating `LEGAL_*` ; production en 404 aujourd'hui                                                                                                                     | Identité légale (owner)          |

## 3. Conflit de positionnement (bloquant produit)

Le produit actuel vise un usage **francophone + darija**, avec des points de prix
DZD et un positionnement algérien. Le profil fourni vise **la France, FR/EN**, avec
un modèle **affiliation/e-commerce**. Ce sont deux produits différents.

Tant que ce choix n'est pas tranché, toute modification de langue ou de contenu
risque d'être fausse. Trois options :

| Option                                               | Description                                                               | Impact                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------- |
| A. Garder le chatbot tel quel                        | Chatbot FR/darija, marché algérien ; l'affiliation reste un projet séparé | Aucun code              |
| B. Pivoter vers un assistant d'achat Clic Dino FR/EN | Prompt Worker FR/EN, UI EN, feed produit, liens affiliés, disclosure      | Chantier multi-semaines |
| C. UI bilingue FR/EN, chat inchangé                  | Interface EN mais réponses FR/darija                                      | Incohérence à éviter    |

Recommandation : **A** si Clic Dino est le canal de vente et le chatbot un produit
distinct ; **B** si le chatbot doit devenir l'assistant d'achat de la boutique.

État au 2026-12-14 : l'option C est partiellement en place (interface bilingue,
réponses inchangées). Elle reste incohérente tant que **D2** n'est pas tranchée :
soit on traduit aussi le prompt du Worker, soit on assume publiquement une interface
anglaise avec des réponses FR/darija (c'est ce que la copie EN annonce aujourd'hui).

## 4. Décisions requises (propriétaire)

1. **D1** — Le chatbot doit-il servir Clic Dino (assistant d'achat) ou rester un
   assistant généraliste FR/darija ?
2. **D2** — Si EN : interface seule, ou réponses du modèle aussi (modification du
   prompt du Worker) ?
3. **D3** — Affiliation : liens trackés + page de transparence ? Fournir le feed ou
   l'API produit Clic Dino.
4. **D4** — TikTok : simple lien en bio avec UTM, ou intégration API ?
5. **D5** — Identité légale : les six `LEGAL_*` (entité, adresse, email, directeur
   de publication, hébergeur, adresse hébergeur).

## 5. Plan si option B (assistant d'achat FR/EN)

1. Prompt Worker FR/EN et politique de réponse (owner, hors dépôt).
2. `app/layout.js` : `lang`/`dir` par locale ; dictionnaire UI FR/EN.
3. `app/(legal)/transparence-affiliation/page.js` + liens nav/footer.
4. `lib/catalog/` : adaptateur feed Clic Dino + route API validée.
5. Conventions UTM TikTok et page de destination.
6. Revue juridique de la disclosure et des CGV.

Chaque étape exige des tests réels (unitaires + e2e) et une preuve avant d'être
déclarée opérationnelle.

## 6. Ce qui ne sera pas fait sans preuve

- Aucune vente, revenu ou commission inventé.
- Aucune capacité anglaise annoncée tant que le chat ne répond pas en anglais.
- Aucun lien affilié fictif, aucun produit Clic Dino inventé.
- Aucune intégration TikTok déclarée sans identifiants et test réel.

## 7. Implémenté le 2026-12-14

| Livrable | Fichiers | Tests |
| --- | --- | --- |
| Interface FR/EN | `lib/i18n/locales.js`, `lib/i18n/messages.js`, `app/locale-provider.js`, `app/locale-switcher.js`, `app/layout.js`, `app/chat-client.js` | `tests/i18n-messages.test.js`, `tests/e2e/locale.spec.js` |
| Disclosure affiliation publique | `app/transparence-affiliation/page.js`, liens dans `app/(legal)/layout.js` et le pied de page | `tests/i18n-messages.test.js`, `tests/e2e/locale.spec.js` |
| Liens affiliés validés | `lib/affiliate/links.js` | `tests/affiliate-links.test.js` |
| Adaptateur catalogue | `lib/catalog/feed.js`, `app/api/catalog/route.js` | `tests/catalog-feed.test.js`, `tests/catalog-route.test.js` |
| Conventions UTM | `docs/AFFILIATE_UTM.md` | — |
| Tarifs FR/EN/AR | `lib/billing/messages.js`, `app/pricing/page.js`, `app/pricing/license-panel.js`, `app/pricing/checkout-button.js` | `tests/billing-pricing-messages.test.js`, `tests/billing-routes.test.js` |
| Vérification production | `scripts/verify-production.mjs` (interface EN, disclosure, catalogue) | — |

Limites assumées : les réponses du modèle ne sont pas en anglais ; aucun produit,
prix ou partenaire n'est inventé ; le catalogue reste vide tant que
`CLIC_DINO_FEED_URL` n'est pas fourni.

## 8. Ce qui reste à faire (propriétaire)

- **D1** : rôle du chatbot (assistant généraliste ou assistant d'achat Clic Dino).
- **D2** : langue des réponses (prompt Worker) si l'anglais doit être complet.
- **D3** : feed ou API produit Clic Dino + programme d'affiliation réel.
- **D4** : identifiants TikTok si une intégration API est souhaitée.
- **D5** : six valeurs `LEGAL_*` pour ouvrir les pages légales.

## 9. Mise à jour 2026-12-15 — base France et canal prestations

Le plan de lancement fourni le 2026-12-15 fixe la **France** comme base de
facturation (entité à immatriculer, EUR, Stripe) et l'Algérie comme marché
secondaire nécessitant une entité ou un merchant of record. Le code était déjà
cadré France/EUR ; la documentation de monétisation est alignée sur cette
décision. Voir `docs/LAUNCH-PLAN-FRANCE.md`.

Ajout livré : un canal **prestations** pour vendre les services décrits dans le
plan sans encaissement en ligne.

| Livrable | Fichiers | Tests |
| --- | --- | --- |
| Offres de prestation | `lib/services/offers.js` | `tests/services-offers.test.js` |
| Page publique `/services` | `app/services/page.js`, `app/services/lead-form.js` | `tests/services-offers.test.js`, `tests/seo.test.js` |
| Devis via `/api/leads` | `lib/leads.js` (`plan=service`, champ `offer`), `app/api/leads/route.js` | `tests/leads-route.test.js` |
| Liens et sitemap | `app/sitemap.js`, pieds de page accueil et marketing | `tests/seo.test.js` |

Limites : les tarifs de prestation sont des hypothèses « à partir de » ; le
formulaire de devis n'apparaît que si `LEADS_WEBHOOK_URL` et les six `LEGAL_*`
sont configurés. Aucun paiement n'est encaissé depuis `/services`.

Le conflit de positionnement (D1/D2) reste ouvert : le chat répond toujours en
français et darija, pas en anglais ni en arabe.
