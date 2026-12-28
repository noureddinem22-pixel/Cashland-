# DREAMING

Date : 2026-12-28. Périmètre : module `dreaming` du socle `Cashland-`
(`lib/apps/dreaming.js`), slug `/apps/dreaming`, action `search` de
`/api/apps`. Registre NEXUS : statut EN COURS.

## Ce que le module calcule réellement

Recherche lexicale pondérée et déterministe sur des documents fournis dans la
requête. Aucun embedding, aucune recherche sémantique, aucun appel réseau,
aucune persistance : le corpus vit le temps de la requête.

- Entrée : `query` (texte, 300 caractères max), `documents` (1 à 200 objets
  `{title, body?, tags?}`, titre 200 caractères max, corps 5 000 max),
  `limit` optionnel (1 à 20, défaut 5).
- Tokenisation : normalisation sans accents ni casse, mots d'au moins
  2 caractères, stopwords FR/EN retirés (`le`, `la`, `the`, `and`…), tokens
  dédupliqués. Une requête sans mot exploitable (stopwords seuls, ponctuation
  seule) est rejetée en `INVALID_INPUT`.
- Correspondance par mot entier, ou par préfixe pour les tokens d'au moins
  4 caractères : « art » ne matche pas « partenaire », « support » matche
  « supports ». Le texte arabe est tokenisé et cherchable tel quel.
- Score par document : titre ×3, tags ×2, corps ×1 par token matché, plus un
  bonus de +5 si le titre contient la requête entière (requêtes multi-mots).
  Égalités départagées par titre alphabétique : le classement est stable et
  reproductible.
- Sortie : `query`, `tokens`, `total` (avant limite) et `results` limités,
  chacun avec `title`, `score`, `tags` (seuls les tags texte, ceux qui ont
  participé au matching), `matched`, un `snippet` centré sur la première
  occurrence (accents gérés) et jusqu'à 3 `citations` : extraits du corps
  découpés par `lib/retrieval/retriever.js` (`chunkText`, 240 caractères,
  recouvrement 40), classés par nombre de tokens matchés.

## Deux catalogues à ne pas confondre

- `dreaming-catalogue-autonome.pages.dev` est le catalogue public DREAMING
  hébergé sur Cloudflare Pages. Il présente des applications et des offres
  directes déjà validées, mais reste non transactionnel : aucun vendeur,
  acheteur, panier ou paiement n'y est prouvé.
- `dahka-catalogue-autonome.vercel.app` est un espace interne distinct,
  protégé par la connexion Vercel. Son écran indique de ne pas le publier
  sur Internet avant activation d'un contrôle d'accès et validation des
  offres. Il contient notamment un bureau des prospects/mini-CRM local.
  Il ne doit pas être rendu public et ne prouve ni le catalogue DREAMING,
  ni une offre vendable, ni un revenu.

Le lien honnête entre les deux est donc un lien de gouvernance et
d'inventaire, pas une preuve de publication : l'espace interne peut préparer
ou contrôler des offres, tandis que seul le catalogue Cloudflare Pages est
public. Une offre ne devient publique qu'après validation de son prix, de sa
livraison, de son paiement et de ses conditions de support.

## Preuves d'exploitation (registre, 2026-12-28)

- Catalogue Cloudflare Pages `dreaming-catalogue-autonome` : 28 déploiements,
  28 succès (28/28), dernier déploiement de production en succès le
  2026-12-25 00:37 UTC ; catalogue revérifié en ligne (HTTP 200) le
  2026-12-26 après export Cloudflare, puis le 2026-12-28 par le contrôle
  monitoring 3/3.
- Relecture publique du 2026-12-28 : quatre offres directes sont visibles
  (ProofFlow Global V3, ReviewPulse, Commerce Guardian pilote 149 € et
  DAHKA AI Tools Hub), mais la section dynamique « Offres disponibles »
  affichait encore « Chargement du catalogue… ». Le chargement dynamique
  et le nombre d'offres qu'il publie restent donc à vérifier ; cette page
  ne prouve ni vente ni disponibilité transactionnelle.
- Cible healthcheck DREAMING incluse dans `scripts/monitoring-check.mjs`
  (monitoring vague 1, PR #127 fusionnée) ; contrôle réel 3/3 OK le
  2026-12-26. Le critère monitoring du registre ne sera coché qu'après une
  semaine de bilans datés.
- Tests du module prouvés dans la suite intégrée fusionnée sur `main`
  (904/907, 0 échec au 2026-12-26) ; verrouillages ajoutés dans
  `tests/finition-groupe-c.test.js` (mot entier/préfixe, déduplication,
  stopwords, arabe, limite, tags texte uniquement).

## Workflow preview : suspect documenté, correctif hors de ce dépôt

Le workflow GitHub « DREAMING Cloudflare preview » du dépôt privé a échoué les
2026-12-24 et 2026-12-26, avant/pendant l'upload, puis de nouveau le
2026-12-27 au soir sur la PR privée #236. Les notifications GitHub de cette
nuit montrent le même symptôme sur plusieurs workflows sans rapport direct
avec DREAMING : échecs en environ 7 à 20 secondes, et la PR #236 consigne
des jobs terminés avec zéro étape exécutée. Cela oriente vers un problème
d'allocation/démarrage des runners ou de droits du compte, pas vers une
preuve d'échec du code DREAMING. Les check-runs privés restent inaccessibles
à l'intégration (403 le 2026-12-28), donc la cause exacte n'est pas prouvée
depuis ce socle. Le suspect documenté pour le smoke DREAMING reste l'alias
de preview `pr-<N>` : l'URL
d'alias répond 404 au moment du smoke test alors que le déploiement lui-même
peut être sain, ce qui fait échouer le contrôle sur une URL non immuable. Le
projet Pages vide `dahka-one-universe-preview-13-20261225` (0 déploiement,
confirmé le 2026-12-26) est conservé pour le diagnostic.

Le correctif — smoke test sur l'URL immuable du déploiement plutôt que sur
l'alias `pr-<N>` — est déjà porté par la PR draft privée #231. Il ne doit pas
être réimplémenté ici : aucun workflow privé n'est touché depuis ce dépôt
public, et aucun déploiement n'est relancé sans décision du propriétaire.

## Limites et blocages connus

- UI/E2E dédiés et monétisation non prouvés ; l'interface prouvée est
  l'espace de travail générique `/apps/dreaming`.
- Base D1 `elysium-world-db` exportée et restaurée localement le 2026-12-26
  (2 tables, 2 lignes) ; son lien avec DREAMING reste non prouvé, le critère
  backup du registre n'est pas coché.
- Pas d'index persistant : au-delà de 200 documents ou 5 000 caractères par
  corps, il faudra un vrai index, ce qui est une décision produit, pas un
  correctif technique.
