# DZIRIGPT INFINITY

Date : 2026-12-26. Périmètre : module `dzirigpt-infinity` du socle
`Cashland-` (`lib/apps/dzirigpt.js`), slug `/apps/dzirigpt-infinity`, action
`prepare` de `/api/apps`. Registre NEXUS : statut EN COURS.

## Ce que le module fait, et ne fait pas

Il prépare une conversation, il ne génère aucune réponse de modèle :
détection de langue via BOALEM (`fr|ar|darija|en`), prompt système avec
garde-fous (pas d'image, pas de navigation, pas d'API publique, jamais de
mot de passe ni de donnée bancaire), fenêtre des 8 derniers messages valides
et réponse de repli par gabarit étiquetée `source: "template"`,
`generatedByModel: false`.

- Entrée : `message` (2 000 caractères max), `history` optionnel (20 entrées
  max). Les entrées invalides (rôle autre que `user|assistant`, contenu non
  texte, vide ou > 1 000 caractères) sont écartées et comptées dans
  `skippedHistory`, jamais silencieuses ; `historyCount`,
  `retainedHistory` et `truncatedHistory` disent exactement ce qui a été
  gardé.
- Direction selon l'écriture réelle : darija en caractères latins (Arabizi)
  = `ltr`, en caractères arabes = `rtl`. Un seul caractère arabe dans le
  message bascule en `rtl`, même convention que BOALEM.
- Entrée en anglais : langue détectée `en`, mais le prompt impose de
  répondre en français et de proposer la darija, sans promettre de réponse
  en anglais ; le repli est le gabarit français. Aucune promesse de
  fonctionnalité non livrée.
- `maxTokens: 512` est une indication pour le moteur de génération externe ;
  rien n'est appelé depuis ce module, aucune donnée personnelle n'est
  stockée.

## Preuves et limites (registre, 2026-12-26)

- Tests prouvés dans la suite intégrée fusionnée sur `main` (904/907,
  0 échec) ; verrouillages dans `tests/finition-groupe-c.test.js` (sans
  historique, repli anglais honnête, historique écarté compté).
- Génération de réponses non prouvée et application Android
  installable/testée non prouvée (bridge Android présent dans Drive, CI
  bridge en échec le 2026-12-24, logs privés inaccessibles).
- Cadrage produit (build Android prouvé ou repli web, fusion envisagée avec
  BOALEM AI) : décision du propriétaire, hors périmètre technique.
