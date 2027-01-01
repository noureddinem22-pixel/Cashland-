# Mesure d'entonnoir respectueuse

Compteurs agrégés par jour pour piloter Commerce Guardian sans traquer les
personnes. Aucun tracker tiers, aucun cookie de suivi, aucune adresse IP,
aucun user-agent, aucune propriété d'événement, aucune donnée catalogue.

## Événements comptés

| Événement | Déclencheur |
|---|---|
| `guardian_view` | Page /commerce-guardian affichée |
| `guides_view` | Page /guides affichée |
| `partenaires_view` | Page /partenaires affichée |
| `checklist_view` | Page /checklist-catalogue affichée |
| `checklist_download` | Clic téléchargement de la checklist |
| `services_view` | Page /services affichée |
| `csv_import_started` | Import CSV ou catalogue d'exemple lancé |
| `report_generated` | Rapport généré avec succès dans le navigateur |
| `pilot_click` | Clic vers l'offre pilote 149 € |
| `partenaires_click` | Clic vers /partenaires depuis la page produit |
| `checklist_click` | Clic vers la checklist depuis la page produit |

Le client (`lib/funnel-client.js`) n'envoie que le nom d'événement et
respecte le signal Do Not Track du navigateur.

### Étapes du tunnel de revenu

`/api/events` (événements de conversion, allowlist `lib/analytics.js`) écrit dans
les mêmes compteurs : `landing_view`, `pricing_view`, `order_intent`,
`checkout_started`, `checkout_success`, `license_activated`,
`upgrade_nudge_shown`, `upgrade_clicked`. La liste exacte est
`REVENUE_FUNNEL_EVENTS` dans `lib/funnel.js` ; l'ajout d'une étape doit se faire
dans les trois listes (`lib/funnel.js`, `lib/analytics.js`,
`FUNNEL_STEPS` de `lib/revenue/acquisition.js`) et dans les tests.

## Stockage

`POST /api/funnel` (même origine, corps plafonné à 1 Ko) incrémente
`funnel_daily_counters(day, event, total)` dans la base PostgreSQL déjà
configurée pour les leads (`POSTGRES_URL` ou `DATABASE_URL`). La table est
créée si elle n'existe pas. Sans base configurée, rien n'est stocké : une
ligne `[funnel] {"event":...,"day":...}` part dans les logs de la plateforme
et la réponse dit honnêtement `recorded: false, reason: "not_configured"`.

## Lecture

`GET /api/funnel?days=30` avec le jeton admin existant
(`Authorization: Bearer <LEADS_ADMIN_TOKEN>`) renvoie les lignes par jour,
un résumé (totaux par événement et taux import/vue, rapport/import,
clic pilote/rapport, clic pilote/vue), le **revenu mesuré** du registre de
facturation et le croisement `acquisition` (voir `docs/ACQUISITION-MESUREE.md`).
Un taux sans dénominateur vaut `null`, jamais un chiffre inventé.

`npm run funnel:report [-- --days 30 --json]` imprime le même croisement en
local, en lecture seule, et écrit « non mesuré » quand une des deux sources est
illisible.

## Limites honnêtes

- Compteurs, pas des personnes : un même visiteur peut compter plusieurs
  fois, un robot peut compter aussi. Lire des tendances, pas des individus.
- Aucune attribution par campagne ou par prospect : c'est un choix, pas un
  oubli. L'attribution commerciale se fait dans le tableau de prospection.
- Un compteur non lisible n'est jamais un zéro : la lecture dit `unmeasured`
  avec un motif stable, et le croisement avec le revenu reste `null`.
- Jour en UTC, pas en heure de Paris : décaler d'un jour les lectures du
  lundi matin si besoin.
- Sans base PostgreSQL reliée en production, seuls les logs comptent :
  vérifier `recorded: true` après le premier déploiement.
