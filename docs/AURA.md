# AURA AUTOMATION HUB

Date : 2026-12-26. Périmètre : module `aura-automation-hub` du socle
`Cashland-` (`lib/apps/aura.js`), slug `/apps/aura-automation-hub`, action
`plan` de `/api/apps`. Registre NEXUS : statut EN COURS.

## Règle de base : simulation par défaut, toujours

Le handler public est `simulateAutomation` : `dryRun: true`,
`executed: false`, aucun effet externe. C'est verrouillé par test via le
dispatcher `runApp` (`tests/finition-groupe-c.test.js`). Aucun changement de
positionnement : l'identité du produit (Automation Hub vs AURA Capital)
reste à trancher par le propriétaire.

- Planification : déclencheur (`form_submit|order_paid|lead_created|schedule`),
  1 à 20 étapes (`http|email|delay|condition|log`), effets externes comptés,
  `requiresApproval` dès qu'une étape `http` ou `email` existe, durée estimée
  (délais en minutes × 60, sinon 2 s par étape).
- Étapes `http` : URL `https` obligatoire, méthode `GET|POST`. Correctif du
  2026-12-26 : les identifiants embarqués dans l'URL
  (`https://user:pass@hôte/…`) sont rejetés, ils auraient été réémis dans
  les plans, simulations et exports.
- Simulation horodatée depuis `startAt` : étapes externes `queued`,
  conditions `evaluated` (statut de simulation, le contexte réel n'est pas
  évalué en mode sec), le reste `done`.

## Exécution réelle : serveur uniquement, jamais exposée

`executeAutomation` (même module) n'est pas branché sur `/api/apps`. Il exige
`mode: "live"` explicite, une approbation explicite si des effets externes
existent, une liste exacte d'hôtes HTTPS autorisés (les hôtes de métadonnées
`169.254.169.254` et `metadata.google.internal` restent bloqués même
allowlistés), un émetteur e-mail injecté, et plafonne les délais
(`maxDelaySeconds`, défaut 300) et les requêtes (`timeoutMs`, défaut 10 s,
redirections non suivies). Tout blocage ou échec arrête la suite (`skipped`
ensuite). Aucune exécution de production réelle n'a eu lieu : le mode réel
n'est pas branché, par conception.

Conditions (`evaluateCondition`) : opérateurs `>= <= > < != =` sur le contexte
fourni ; comparaison numérique uniquement pour de vrais nombres et des
chaînes numériques non vides. Correctif du 2026-12-26 : une chaîne vide ou un
booléen ne sont plus coercés en 0/1 et ne peuvent plus satisfaire une
condition numérique ; les comparaisons d'ordre sur texte renvoient `false`,
seules `=` et `!=` s'appliquent aux chaînes. Champ absent ou `null` =
condition non remplie.

## Preuves et limites (registre, 2026-12-26)

- Exécution réelle gardée prouvée par tests dédiés, suite intégrée verte,
  lint 0, build complet ; namespace KV `AURA_STORE` exporté (0 clé),
  restauration triviale vérifiée.
- Workflow privé « AURA independent validation » en échec répété, logs
  inaccessibles ; aucun workflow privé touché ici.
- Brancher l'exécution côté serveur avec approbations tracées et hôtes
  autorisés par client suppose d'abord la décision d'identité produit.
