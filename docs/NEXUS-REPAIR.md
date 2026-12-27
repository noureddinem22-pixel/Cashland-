# NEXUS REPAIR AI (`/nexus-repair-ai`)

Application publique de **triage de panne**. Elle répond à une seule question :
**ce symptôme est-il dangereux, et faut-il escalader vers un atelier ?**

Ce n'est **pas une réparation automatique** : rien n'est réparé, aucun résultat
n'est garanti, et le triage ne remplace ni un diagnostic d'atelier ni les
consignes du constructeur. C'est écrit dans le lead, l'avertissement et la FAQ.

## Ce qu'elle fait

L'utilisateur décrit l'appareil (téléphone, portable, tablette, console, autre),
le symptôme, l'âge en mois, les réparations antérieures et l'urgence.
L'application renvoie :

- la cause probable et les causes secondaires possibles ;
- la gravité (basse / moyenne / haute) ;
- un drapeau **risque sécurité** quand il s'applique ;
- les étapes recommandées, mise en sécurité d'abord ;
- une durée d'intervention estimée (20 / 45 / 90 minutes selon la gravité) ;
- la décision d'escalade vers un atelier et le risque hors garantie (> 24 mois).

Tout est calculé dans le navigateur. Aucun symptôme n'est envoyé, stocké ou
partagé. Aucun modèle génératif n'est appelé : le nom « AI » est une marque
produit, pas une promesse de génération. Le moteur est
`lib/apps/nexus-repair.js` (`diagnose`), partagé avec DAHKA ONE
(`/apps/nexus-repair-ai`, `/api/apps`). Depuis le lot B2B du 2026-12-27,
causes, étapes, raisons et fiche technicien sont localisées FR/EN/AR/ES/PT
(`locale` optionnel, défaut FR, `dz` réutilise l'arabe) ; les traductions
ES/PT/AR ne sont pas relues par un locuteur natif. Pages dédiées :
`/nexus-repair-ai`, `/es/nexus-repair-ai`, `/pt/nexus-repair-ai`.

## Fiche d'accueil B2B (ateliers / PME)

Chaque triage produit en plus, de façon additive et rétrocompatible :

- `triageCode` stable (`SAFETY_FIRE`, `SAFETY_WATER`, `NO_POWER`,
  `STORAGE_DATA`, `OVERHEAT`, `SYSTEM_UPDATE`, `DISPLAY`, `PORTS`, `NETWORK`,
  `SLOW`, `KEYBOARD_INPUT`, `BATTERY_WORN`, `UNMATCHED`) ;
- `queuePriority` P1 (sécurité ou gravité haute) / P2 / P3 : un ordre de
  tri, **jamais un délai ni un SLA promis** ;
- `dataRisk` (`none` / `possible` / `high`), élevé pour le stockage et le
  dégât des eaux ;
- `intakeChecklist` : sauvegarde, chargeur, conditions d'apparition, mot de
  passe de session demandé en atelier uniquement (jamais collecté en ligne),
  isolation si sécurité, priorité données si risque élevé ;
- `technicianSummary` : résumé copiable localement dans la langue du client.

Aucun prix, aucun délai, aucun client n'est annoncé : l'intégration atelier
reste sur devis.

## Règles de triage

Familles reconnues sur mots entiers (inflexions acceptées pour les mots longs),
par gravité décroissante, causes secondaires conservées :

| Famille | Gravité | Sécurité |
| --- | --- | --- |
| Fumée, brûlé, étincelles, batterie gonflée | haute | oui, escalade forcée |
| Dégât des eaux (eau, liquide, renversé…) | haute | oui, escalade forcée |
| Ne s'allume pas / ne démarre pas | haute | non |
| Stockage non reconnu, données perdues | haute | non, risque données élevé |
| Chauffe, ventilateur, bruit | haute | non |
| Système, mise à jour, écran bleu | moyenne | non |
| Écran, affichage, fissure | moyenne | non |
| Port USB, connecteur, charge intermittente | moyenne | non |
| Batterie, autonomie, charge | moyenne | non |
| Réseau, Wi-Fi, connexion | basse | non |
| Lent, rame, bloqué | basse | non |
| Clavier, touche, trackpad | basse | non |
| Aucune règle reconnue | moyenne | diagnostic matériel nécessaire (`matched: false`) |

Facteurs aggravants : appareil de plus de cinq ans (gravité basse → moyenne),
deux réparations ou plus (gravité → haute), urgence haute (gravité → haute).
Escalade si gravité haute, âge > 72 mois, deux réparations ou plus, ou risque
sécurité.

## API

`GET /api/nexus-repair-ai` renvoie les appareils, réparations antérieures,
urgences acceptés et les valeurs par défaut.

`POST /api/nexus-repair-ai` accepte `{ "input": { ... } }` :

```json
{
  "input": {
    "device": "phone",
    "symptom": "Odeur de brûlé, fumée et batterie gonflée",
    "ageMonths": 12,
    "priorRepair": "none",
    "urgency": "normal"
  }
}
```

Réponse : `{ "app": "nexus-repair-ai", "result": { ... } }` avec `device`,
`probableCause`, `severity`, `steps`, `secondaryCauses`, `safety`,
`estimatedMinutes`, `escalate`, `warrantyRisk`, `reasons`, `matched`, plus
les champs B2B `locale`, `triageCode`, `queuePriority`, `dataRisk`,
`intakeChecklist` et `technicianSummary`. `GET` liste aussi `locales`.

La route est same-origin, plafonne le corps à 64 KiB, renvoie
`Cache-Control: no-store` et des codes stables : `REPAIR_INVALID_INPUT`,
`CROSS_ORIGIN_FORBIDDEN`, `INVALID_JSON`, `REQUEST_TOO_LARGE`, `REPAIR_FAILED`.

## Offre et état réel

L'outil de triage est gratuit et local. Au 2026-12-26, **aucun client et aucun
prix prouvé** pour NEXUS REPAIR AI : la page n'annonce ni tarif, ni délai, ni
taux de réussite. Une intégration atelier/PME passerait par un devis
(`/services#devis`), prix défini avec le client.

## Limites assumées

- Le triage reflète un symptôme **déclaré**, pas une inspection de l'appareil.
- Traductions ES/PT/AR du moteur non relues par un locuteur natif.
- Aucune donnée n'est conservée : recharger la page efface tout.
- Aucun client atelier prouvé : la fiche B2B est un livrable d'accueil, pas
  une preuve de demande.

## Tests

`tests/repair-page.test.js` (parité de copie, offre honnête, JSON-LD, sitemap,
robots, hub, contrat local), `tests/repair-route.test.js` (200/400/403/413,
fumée/batterie et dégât des eaux), `tests/business-repair-dziri.test.js`
(moteur partagé) et `tests/e2e/tools.spec.js`.
