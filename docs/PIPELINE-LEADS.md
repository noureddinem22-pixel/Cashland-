# Pipeline leads → vente

Un lead stocké que personne ne travaille ne rapporte rien. Ce document décrit la
boucle complète, de la demande de devis à l'attribution de la vente.

## La boucle

1. `/api/leads` (formulaire Pro, `/services`, `/pricing`) valide, déduplique et
   stocke le lead dans `service_leads` avec une référence `DHK-AAAAMMJJ-XXXXXX`,
   un statut `new` et le contexte commercial (plan, offre, intervalle, devise,
   pays, locale, attribution).
2. `npm run leads:queue` affiche la file de travail : leads ouverts, âge en jours,
   ce qui a été demandé, et la commande exacte pour avancer le lead.
3. `npm run leads:status -- --reference … --status contacted` (ou `qualified`,
   `won`, `archived`) fait avancer le statut. `PATCH /api/admin/leads` fait la
   même chose en HTTP, derrière `LEADS_ADMIN_TOKEN`.
4. Après encaissement, `npm run license:issue -- --invoice --amount … --email …
--lead DHK-…` enregistre la vente dans le grand livre **et** passe le lead à
   `won`. L'échec de cette seconde étape n'empêche jamais la clé d'être émise :
   l'attribution est une commodité, pas une condition de livraison.

## Statuts

`new` → `contacted` → `qualified` → `won` | `archived`

Un statut inconnu (`paid`, `done`, …) est refusé : `won` signifie « encaissé »,
et c'est le seul statut qui compte dans la conversion. Un lead fermé n'est jamais
reproposé dans la file.

## Ce que la file mesure, et ce qu'elle ne mesure pas

- Elle mesure le volume par statut et le taux `won / total` de la fenêtre lue.
- Elle ne mesure pas le revenu : le montant vit dans `invoice_ledger`, et
  `npm run finance:report` / `GET /api/finance/summary` restent la source. Ne pas
  additionner des devises pour fabriquer un chiffre.
- Un lead `won` sans ligne au grand livre est une incohérence, pas une vente.

## Variables

| Variable            | Rôle                                           |
| ------------------- | ---------------------------------------------- |
| `DATABASE_URL`      | lecture/écriture des leads (ou `POSTGRES_URL`) |
| `LEADS_ADMIN_TOKEN` | jeton du `GET`/`PATCH` admin (16+ caractères)  |
| `LEADS_WEBHOOK_URL` | transmission au propriétaire (facultative)     |

Sans base configurée, les deux commandes échouent avec un message explicite :
aucun lead n'est inventé en mémoire.

## Budget d'écriture (2027-01-02)

`POST /api/leads` borne l'écriture en base à `LEAD_STORAGE_BUDGET_MS` (2,5 s,
`app/api/leads/route.js`). Le pool PostgreSQL attend 12 s avant d'abandonner une
connexion : sur une base suspendue, chaque commande aurait donc attendu 12 s
avant d'être transmise. Le stockage est un confort (référence `DHK-…` pour
`leads:queue`), la transmission au propriétaire est le revenu — l'ordre est
inversé en cas d'incident.

- écriture dans le budget : `201` avec `stored: true` et sa référence ;
- écriture hors budget ou en erreur, webhook configuré : `200` avec
  `stored: false, forwarded: true`, et `LEAD_STORAGE_TIMEOUT` dans les logs ;
- écriture hors budget **et** pas de webhook : `502 LEAD_STORAGE_FAILED`
  (aucune fausse confirmation).
