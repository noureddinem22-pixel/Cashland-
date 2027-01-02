# BOALEM (`/boalem`) — بوعلام

Assistant conversationnel algérien : darija en lettres arabes ou latines, arabe
classique ou français, avec trois axes — rire (ضحكة) et utilité (فايدة). C'est un
produit de première partie du dépôt : page, style, moteur, API.

## Ce que le produit fait vraiment

- Cinq modes : `chat` (دردشة), `proverb` (أمثال), `message` (رسالة), `job`
  (خدمة وCV), `plan` (خطة يومك). Chaque mode a sa consigne, son texte d'aide et
  ses suggestions ; `lib/boalem/content.js` est la seule source.
- Quatre sorties de script (`ar`, `latin`, `fr`, `auto`), trois tons d'humour
  (`off`, `gentle`, `chaud`) et deux personnalités (`boulam`, `zitoune`).
- Une wilaya peut être choisie (69 entrées, y compris les wilayas déléguées du
  découpage 2021) : elle n'est utilisée que comme couleur locale, jamais comme
  fait sur la personne.
- Comme Claude, l'interface garde l'historique local (navigateur), une palette de
  commandes, le choix du thème, la dictée, la copie, la régénération, l'export
  JSON/Markdown et la lecture vocale. Rien n'est stocké côté serveur.

## Deux moteurs, un contrat

1. **Modèle** : `POST /api/boalem` relaie vers le Cloudflare Worker du produit
   (`lib/config.js`, `askModel`). L'IP vérifiée part en `x-forwarded-for`, jamais
   en `cf-connecting-ip`. La réponse porte `engine: "boalem-live"`,
   `degraded: false` et les en-têtes `X-Engine: boalem-live`.
2. **Moteur local** : `lib/boalem/engine.js` répond sans réseau, sans quota, avec
   `degraded: true`, `generatedByModel: false`, `X-Engine: boalem-rules` et
   `X-Engine-Fallback: boalem-rules`. Il sert quand le Worker échoue, quand aucune
   clé n'est configurée et quand le modèle boucle.

Le moteur local est volontairement **honnête** : il ne récite pas de hadith, ne
donne pas de date religieuse, ne prédit pas de résultat et renvoie
`requiresHumanReview: true` sur l'argent, la santé, la justice et la sécurité. Un
mode qui ne peut pas être utile sans données demande les données au lieu
d'inventer (`plan` demande le revenu, `job` refuse d'inventer une expérience et
donne la méthode STAR, `message` rend un brouillon à trous).

## Garde-fous mesurables

- `POST /api/boalem` : même origine (403), `application/json` (415), 64 Ko (413),
  message de 1 à 1600 caractères (`BOALEM_INVALID_INPUT` avec `fields`),
  `Cache-Control: no-store`, `X-Request-Id`.
- `lib/boalem/quality.js` refuse une réponse qui boucle (ratio de mots uniques,
  n-grammes répétés, phrases dupliquées) : une seconde tentative, puis le moteur
  local. Un petit modèle qui répète une phrase n'est pas une réponse.
- `lib/boalem/limit.js` : compteur à fenêtre fixe par IP (`BOALEM_DAILY_MESSAGES`,
  40 par défaut, remise à zéro à minuit UTC), Redis puis PostgreSQL
  (`lib/kv/counters.js`). Le comptage a lieu **après** validation, donc un JSON
  invalide ne coûte rien. Si aucun backend ne répond, la limite **dégrade
  ouverte** et l'en-tête `X-RateLimit-Degraded: true` le dit ; le limiteur du
  Worker reste la limite dure. Dépassement : `BOALEM_DAILY_LIMIT` en 429 avec
  `limit`, `resetAt` et `remaining`.

## Sources citées

Le panneau « المصادر والخصوصية » cite deux références réelles et vérifiables :
la page 5 du Journal officiel n° 47 du 18 juillet 2021 (découpage administratif,
69 wilayas) et le portail du Ministère de la Culture sur le patrimoine culturel
immatériel. Les proverbes ne sont jamais attribués à une région, une tribu ou une
personne : leur origine est déclarée « التراث الشفهي الجزائري ».

## Page

- `/boalem` est indexable, canonique, dans le sitemap et dans `robots.js`
  (dérivé du sitemap). Le contenu est rendu en `lang="ar-DZ" dir="rtl"` dans un
  `<div>` : la page vit dans l'arborescence française, donc `<html lang>` reste
  celui du chemin. Ne pas ajouter `/boalem` à `TRANSLATED_ROUTES` sans lui donner
  un cluster complet (`fr` compris), sinon `hreflang` publierait un `x-default`
  vide.
- JSON-LD : `WebApplication` gratuit, `BreadcrumbList`, aucune note inventée.
  Construit par `lib/boalem/page-meta.js` pour être testable sans JSX.
- `app/boalem/boalem.css` porte tout le style (thème clair/sombre, RTL, focus
  visible, `prefers-reduced-motion`, impression). La dictée exige
  `microphone=(self)` dans `next.config.mjs`, sinon `SpeechRecognition` échoue en
  silence.
- `app/boalem-ai/page.js` renvoie vers `/boalem` : le moteur déterministe de
  `/apps` reste la vitrine DAHKA ONE, `/boalem` est le produit conversationnel.

## Hors périmètre (à ne pas annoncer)

- Pas de navigation web, pas d'envoi de SMS/e-mail, pas de paiement, pas de
  données en temps réel dans les réponses.
- Pas de compte : l'historique est local et se perd si le navigateur est vidé.
- Pas de streaming token par token : la réponse arrive entière puis s'affiche.
- Pas d'API publique documentée : `/api/boalem` sert cette page, il n'est pas un
  produit facturé (voir `lib/api-products/registry.js`).

## Variables d'environnement

| Variable                 | Rôle                                        |
| ------------------------ | ------------------------------------------- |
| `BOALEM_DAILY_MESSAGES`  | plafond quotidien par IP (défaut 40)        |
| `DAHKA_WORKER_URL`       | Worker du modèle (déjà utilisé par le chat) |
| `UPSTASH_REDIS_REST_*`   | compteur rapide                             |
| `DATABASE_URL`/`POSTGRES_URL` | compteur de repli (`dahka_ops.counters`) |

## Vérification

`tests/boalem-engine.test.js`, `tests/boalem-route.test.js`,
`tests/boalem-limit.test.js` et `tests/boalem-page.test.js` couvrent les modes,
le contrat HTTP, la qualité, la limite, les métadonnées, le JSON-LD et la parité
arabe/français des libellés. Toute nouvelle chaîne d'interface doit exister en
`ar` et en `fr` : `tests/boalem-page.test.js` échoue sinon.
