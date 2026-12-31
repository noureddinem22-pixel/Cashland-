# AUDIT D'INGÉNIERIE COMPLET

Une seule commande exécute les neuf étapes de la mission et imprime un rapport
daté. Le moteur est pur (`lib/audit/pipeline.js`), le script
(`scripts/audit-complete.mjs`) exécute les commandes réelles et lui transmet
leurs résultats.

```
npm run audit:complete            # rapport daté ; code 1 seulement sur défaut de code
npm run audit:complete -- --strict   # code 1 aussi sur blocage propriétaire
npm run audit:complete -- --json
npm run audit:complete -- --no-build --no-tests   # rapide, mesures manquantes = unknown
npm run audit:complete -- --integration --e2e --backup --deployed   # portes opt-in
```

## Les neuf étapes

1. **AUDIT COMPLET** — gardes statiques : `seo:audit`, `tools:audit`,
   `audit:repo`, `apps:audit`.
2. **SAUVEGARDE ET INVENTAIRE** — instantané du registre recalculé
   (`summarizeControlTower`) ; la sauvegarde base (`backup:verify`) reste
   `action` tant qu'aucun `DATABASE_URL` n'est fourni.
3. **CORRECTION DES ERREURS P0** — `npm test`, `npm run lint`, `npm run build`.
4. **CONFIGURATION DES SERVICES** — identité légale, canal de paiement, capture
   de devis, e-mails de rétention, lus par `revenueReadiness`.
5. **TESTS UNITAIRES ET INTÉGRATION** — suite unitaire ; `test:rls` et `test:e2e`
   sont des portes opt-in (base / navigateur).
6. **TESTS DE SÉCURITÉ** — `scan:secrets`, `audit:repo`.
7. **VALIDATION PRÉPRODUCTION** — `build`, `seo:audit`, `check:env`, plus l'entité
   Google (`buildGoogleEntity`).
8. **DÉPLOIEMENT CONTRÔLÉ** — jamais automatique : `action` par défaut, `pass`
   seulement après `verify:prod` mesuré.
9. **SUPERVISION ET MONÉTISATION** — `summarizeSupervision` (configuration
   seule), `planMarketLaunch` et `buildFinancialFlow`.

## Règle d'honnêteté

- `fail` = défaut de code (test, lint, build, secret, garde statique). Seul `fail`
  fait échouer la commande sans `--strict`.
- `blocked` = décision ou configuration propriétaire manquante (identité légale,
  canal de paiement, prix fournisseur). Signalé, jamais confondu avec un défaut.
- `action` = travail agent/marché restant, ou porte non encore mesurée.
- `unknown` = porte non mesurée. Une absence de mesure n'est jamais un succès.
- Le revenu prouvé reste `0` : le rapport lit `provenRevenueCents`, il ne le
  calcule pas.

## Détails qui comptent

- Les portes de commande tournent avec l'environnement d'origine. `vercel.json`
  (configuration non secrète) n'est fusionné qu'après, pour le calcul de
  configuration : l'injecter avant changeait ce que voient les tests et le build.
- Un audit hors ligne ne sonde pas le réseau : `summarizeSupervision` reçoit
  `networkAttempted: false`, donc `worker_reachable` reste `unknown` au lieu de
  `fail`. Sans cela, tout audit hors ligne annonçait un service `broken`.
- La monétisation lit le livre de prix entier : le total des devises
  (`checkout + manual + prepared + blocked`) doit égaler le nombre de devises,
  verrouillé par `tests/audit-pipeline.test.js`.

## Portes existantes, non remplacées

`npm run verify` reste la porte de CI (format, lint, secrets, audits, tests,
build). `audit:complete` l'orchestre en étapes lisibles et y ajoute la lecture
réelle de la monétisation et de la supervision. Il ne remplace ni `verify:prod`
(réseau) ni `billing:preflight` (fournisseur) ni `market:launch` (par marché) :
il les compose.

Tests : `tests/audit-pipeline.test.js` et le cas hors ligne de
`tests/control-tower-supervision.test.js`.
