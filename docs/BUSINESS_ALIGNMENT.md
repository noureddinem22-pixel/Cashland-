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

`Cashland-` (package `dahka-chatbot@1.2.0`) est un **chatbot Next.js par abonnement** :

- chat FR + darija algérienne via un Worker Cloudflare ;
- offres Free / Pro / Business / Enterprise, paiement Stripe ou Polar ;
- catalogue de prix multi-devises, **EUR par défaut pour la France** ;
- pages légales françaises, désactivées tant que les six `LEGAL_*` ne sont pas posés ;
- `noindex` assumé (produit privé, pas un site marchand).

Ce n'est **pas** la boutique Clic Dino et il n'existe aucun code d'affiliation,
de catalogue produit, de feed fournisseur ni d'intégration TikTok.

## 2. Matrice d'alignement

| Exigence business  | État         | Preuve                                                                                                                                                               | Écart                            |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Marché France      | **CONFIRMÉ** | `lib/billing/pricing.js` : `DEFAULT_COUNTRY = "FR"`, `DEFAULT_CURRENCY = "eur"`                                                                                      | Aucun                            |
| Langue française   | **CONFIRMÉ** | UI, pages légales, emails                                                                                                                                            | Aucun                            |
| Langue anglaise    | **PARTIEL**  | `lib/billing/messages.js` contient `en` ; mais `<html lang="fr">`, UI de chat en français, réponses FR/darija, et la copie EN annonce « French and Algerian Darija » | UI EN, réponses EN, `lang`/`dir` |
| Affiliation        | **ABSENT**   | Aucun code `affiliat*`, lien tracké ou disclosure                                                                                                                    | Tout                             |
| Boutique Clic Dino | **ABSENT**   | Aucun dépôt/API/feed dans ce workspace                                                                                                                               | Tout                             |
| Canal TikTok       | **ABSENT**   | Aucune intégration, aucun UTM                                                                                                                                        | Tout                             |
| Transparence       | **PARTIEL**  | Facturation et statut d'abonnement transparents ; pas de mention d'affiliation                                                                                       | Disclosure affiliation           |
| International      | **PARTIEL**  | Multi-devises et locales de pricing ; chat non multilingue                                                                                                           | Chat EN                          |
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
