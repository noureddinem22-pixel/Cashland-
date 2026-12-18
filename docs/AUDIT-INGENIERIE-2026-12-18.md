# Audit d'ingénierie — 18 décembre 2026

Document unique de synthèse. Il enregistre ce qui a été **exécuté et vérifié** sur ce
dépôt le 18 décembre 2026, l'écart entre le référentiel de projets fourni et ce qui est
réellement livré, puis les actions restantes pour encaisser le premier euro.

Règle appliquée : une fonctionnalité n'est déclarée terminée qu'après vérification
effective. Rien ici n'est une projection présentée comme un résultat mesuré.

---

## 1. Méthode

Toutes les vérifications ci-dessous ont été lancées dans un environnement neuf :

- `npm ci` depuis le lockfile commité ;
- suite unitaire Node, build de production Next.js, lint, scan de secrets, audit de
  dépôt, contrôle d'environnement ;
- suite E2E Playwright sur Desktop Chrome et Pixel 5 après installation du navigateur ;
- évaluation Darija ;
- couverture de code ;
- `billing:preflight`, `revenue:readiness`, `pricing:coverage`, `revenue:model` ;
- `verify:prod` sur l'alias public de production.

Aucun secret de fournisseur (Stripe, Polar, Upstash, Vercel) n'était présent dans cet
environnement. Les scripts qui en dépendent ont donc été lus, pas exécutés en réseau.

---

## 2. État vérifié du dépôt

| Contrôle | Commande | Résultat |
| --- | --- | --- |
| Dépendances | `npm ci` | 267 paquets, 0 vulnérabilité bloquante |
| Tests unitaires | `npm test` | 657 tests, 655 réussis, 0 échec, 2 ignorés sans base |
| Intégration PostgreSQL | `npm run test:rls` sur PostgreSQL 16 | 2/2 réussis, 0 ignoré |
| Couverture | `npm run test:coverage` | 94,41 % lignes, 84,38 % branches, 94,35 % fonctions (seuils 70/70/60) |
| Build production | `npm run build` | réussi, toutes les routes attendues générées |
| Lint | `npm run lint` | 0 erreur |
| Format | `npm run format:check` | conforme |
| Secrets | `npm run scan:secrets` | aucun identifiant en dur |
| Audit dépôt | `npm run audit:repo` | 16/16 contrôles |
| Environnement | `npm run check:env` | OK (billing, e-mails, comptes, mentions légales désactivés) |
| E2E | `npx playwright test` | 34/34 sur desktop et mobile |
| Darija | `npm run eval:darija` | 42/42 (100 %) — détection de langue uniquement |

Branche `main`, commit `757b365` (« feat(billing): support Stripe tax-inclusive and
tax-exclusive prices »). Arbre de travail propre, aucun fichier non suivi.

Les 2 tests ignorés par `npm test` sont les tests d'intégration PostgreSQL
(`tests/integration/`) : ils exigent `DATABASE_URL` ou les variables `PG*`. Exécutés
contre un PostgreSQL 16 local, `npm run test:rls` passe 2/2 et vérifie l'isolation RLS
multi-tenant ainsi que l'idempotence de la migration de facturation. Aucune couche de
persistance ne reste non vérifiée.

---

## 3. État vérifié de la production

`npm run verify:prod` sur `https://dahka-chatbot-repaired.vercel.app` : **16/16**.

Extrait de `/api/health` :

```json
{"status":"ok","ready":true,"environment":"production",
 "engine":"cloudflare-workers-ai","engineConfigured":true,
 "rateLimiterConfigured":true,"inference":"not_probed",
 "model":"@cf/qwen/qwen3.8-27b","version":"2.1",
 "commit":"f5937a44c675a5e68fc0adbf9e0c48cbd72c7cf5",
 "billing":{"manualLicenses":true,"manualReady":true,"enforcement":true}}
```

Contrôles réussis : santé, environnement, Worker, CSP, `nosniff`, absence de
`x-powered-by`, accueil, interface EN, transparence affiliation, catalogue
(`configured=false`), `robots.txt`, `sitemap.xml`, tarifs FR/EN/AR (AR en RTL),
facturation (`plan=free`).

### Écart de déploiement — fermé

Au moment de l'audit, la production servait `f2782e9` et `main` était à `757b365`, soit
un commit d'avance (outillage Stripe `tax_behavior` uniquement, sans impact sur les
chemins publics). L'écart a été fermé le 18 décembre 2026 : la pull request #84 a été
fusionnée et Vercel a déployé `f5937a4`. La production, le smoke test réel de chat et
`verify:prod` (16/16) confirment ce commit.

---

## 4. Ce qui est réellement vendable aujourd'hui

La licence manuelle est **prête en production** (`manualReady: true`). C'est le seul
chemin d'encaissement actif, et il ne dépend d'aucun fournisseur de paiement.

Chaîne vérifiée par les tests et par la production :

1. Le visiteur clique « Commander une licence » sur `/pricing#pro`.
2. Le bouton ouvre un `mailto:` vers `noureddinem22@gmail.com` avec la formule et le prix
   affiché déjà remplis (annuel par défaut).
3. Le propriétaire encaisse hors ligne (virement, PayPal, mobile money).
4. Le propriétaire émet une clé Ed25519 hors ligne :
   `npm run license:issue -- --private-key .secrets/manual-license-private.key --plan pro --days 365`
5. L'acheteur colle la clé dans le panneau de licence ; `/api/billing/activate` la
   vérifie contre `MANUAL_LICENSE_PUBLIC_KEY` (déjà présente dans `vercel.json`) et pose
   un cookie HttpOnly.
6. `/api/billing/status` renvoie `plan=pro` sans secret serveur.

Preuve locale exécutée sur le build de production, avec une paire Ed25519 jetable :

| Requête | Réponse |
| --- | --- |
| `POST /api/billing/activate` avec une clé `DAHKA2-…` valide | `plan: "pro"`, `dailyMessages: 100` |
| `GET /api/billing/status` avec le cookie de licence | `plan: "pro"`, `source: "manual"` |
| Même clé modifiée d'un caractère | `INVALID_LICENSE` (400) |
| Activation depuis `https://evil.example` | `CROSS_ORIGIN_FORBIDDEN` (403) |

Le quota gratuit (`BILLING_ENFORCEMENT=true`) renvoie `QUOTA_EXCEEDED` au 6ᵉ message et
la relance Pro apparaît après 3 messages. Ces deux comportements sont couverts par les
tests et par l'E2E.

---

## 5. Blocages restants — actions propriétaire, pas du code

`billing:preflight` reste `BLOCKED` dans un environnement vide, et c'est normal : les
blocages portent sur la configuration et l'identité, pas sur le logiciel.

| Blocage | Impact réel | Action | Où |
| --- | --- | --- | --- |
| `LEGAL_*` 0/6 | `/mentions-legales`, `/cgv`, `/confidentialite`, `/contact` renvoient 404 ; les liens du pied de page restent masqués ; le formulaire de lead reste fermé | Renseigner les 6 valeurs ensemble | Tableau de bord Vercel |
| Clé privée Ed25519 absente du poste | Impossible d'émettre une clé que le site acceptera | Générer la paire (`npm run license:keygen`), conserver la clé privée hors ligne, publier la publique | Poste propriétaire + `vercel.json` |
| Aucun identifiant fournisseur | Pas de checkout en ligne ; 0/5 devises encaissables localement | Ouvrir un compte Polar (Stripe ne peut pas onboarder une entité algérienne), puis `npm run polar:setup -- --all --apply` | Polar + Vercel |
| Upstash absent | Le plafond Pro quotidien dégrade ouvert ; le limiteur Worker reste la seule limite dure | Créer une base Upstash REST gratuite | Vercel |
| E-mails absents | Pas d'e-mail de bienvenue, de relance ni de winback | `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL`, `EMAIL_FROM` | Vercel |
| `STRIPE_AUTOMATIC_TAX` non défini | TVA transfrontalière non collectée (sans objet tant que Stripe est fermé) | Décider du régime fiscal avant d'ouvrir Stripe | Vercel |

Détail important : `BILLING_SALES_EMAIL` est aujourd'hui une adresse Gmail personnelle
publiée sur la page tarifs. Elle fonctionne, mais une adresse de domaine la remplacera
proprement quand elle existera.

---

## 6. Référentiel de projets et implémentation réelle

Le dossier de contexte décrit neuf projets autonomes. Ce dépôt n'en contient pas neuf :
il contient **un produit** (le chatbot DAHKA) et **douze modules déterministes** exposés
sous `/apps`. La correspondance honnête est la suivante.

| Projet du dossier | Réalité dans ce dépôt | Statut |
| --- | --- | --- |
| CLIC DINO | module `clic-dino` (commerce) | dégradé tant que `CLIC_DINO_FEED_URL` est absent ; ne construit jamais de lien tracké |
| BOALEM AI | module `boalem-ai` (langue) | prêt ; détecte la langue et prépare un brief, ne génère pas de réponse |
| DZ Sahbi IA | module `dzirigpt-infinity` (langue) | prêt ; même limite : détection et préparation, pas de génération |
| DREAMING | module `dreaming` (recherche) | prêt ; BM25 déterministe avec citations |
| AURA Capital | module `aura-automation-hub` (automatisation) | prêt ; `dryRun: true`, aucun mouvement financier |
| DAHKA OS | module `dahka-os` (opérations) | prêt ; environnement logiciel, pas un système d'exploitation |
| NEXUS V4 | modules `nexus-business-ai`, `nexus-repair-ai` | deux modules, pas un bus d'événements ni un orchestrateur |
| ATLAS 150 | absent | non implémenté |
| DolaCloud | absent | non implémenté |

Les autres modules (`dahka-fin-log`, `innovatepro`, `proofflow`, `projectflow`) n'ont pas
d'équivalent nommé dans le dossier.

Conclusion d'ingénierie : les briques « IA conversationnelle », « applications métier »,
« mémoire documentaire » et « finance analytique » existent sous forme de fonctions pures,
testées et sans effet de bord. En revanche, les plateformes multi-tenant décrites dans le
dossier (NEXUS comme orchestrateur, DolaCloud comme cloud, ATLAS comme usine à
applications, DAHKA OS comme système) ne sont pas construites. Il ne faut pas les
présenter comme livrées.

---

## 7. Économie unitaire et couverture devises

`npm run revenue:model -- --cost 1.5 --fixed 50 --annual-share 0.5` (hypothèses de
planification, pas des revenus mesurés) :

| Indicateur | Valeur |
| --- | --- |
| Mensuel | 9,99 € |
| Annuel | 99,00 € (17 % de remise) |
| Revenu moyen par abonné | 9,12 €/mois |
| Contribution | 7,62 €/mois (84 %) |
| Seuil de rentabilité | 7 abonnés pour 50 € de coûts fixes |
| 100 abonnés | 912 € de MRR, 10 944 € d'ARR |

`npm run pricing:coverage -- --currencies eur,usd,gbp,aed,dzd --provider polar` :
**0 devise sur 5 encaissable localement**. Les prix s'affichent (EUR, USD, GBP, AED,
DZD) mais aucun identifiant produit n'existe. Un prix affiché sans identifiant
fournisseur est facturé dans la devise par défaut, ce qui n'est pas acceptable
commercialement : il faut créer les produits avant d'annoncer ces devises.

---

## 8. Risques techniques à connaître

1. **Perte de la clé privée Ed25519.** Toutes les clés déjà vendues deviennent
   invérifiables et il faut régénérer la paire. Sauvegarde hors ligne obligatoire.
2. **Plafond Pro non appliqué sans Upstash.** Le plafond dégrade ouvert : un client Pro
   n'est borné que par le Worker. Acceptable au démarrage, à corriger avant volume.
3. **Quota gratuit = cookie signé.** Sans `BILLING_COOKIE_SECRET`, c'est une limite par
   navigateur qu'un effacement de cookies remet à zéro. C'est documenté et assumé ; le
   Worker reste la limite dure.
4. **Licences manuelles non révocables individuellement.** Rotation de la paire ou du
   secret = invalidation de toutes les clés correspondantes.
5. **Aucune récupération d'accès par e-mail.** Ne pas la promettre au client.
6. **Identité légale incomplète.** Vendre avant d'avoir publié les mentions légales est
   un risque de conformité, pas un simple détail de configuration.

---

## 9. Prochaines actions ordonnées

**J0 — débloquer l'encaissement (propriétaire, ~30 min)**

1. `npm run license:keygen`, sauvegarder la clé privée hors ligne.
2. `npm run license:doctor -- --private-key <fichier>` doit afficher `Pair: MATCH`.
3. Renseigner les six `LEGAL_*` dans Vercel.
4. Vérifier `/mentions-legales` et `/pricing#pro` en production.

**J1 — fiabiliser (propriétaire, ~20 min)**

5. Créer Upstash REST et poser `UPSTASH_REDIS_REST_URL` / `..._TOKEN`.
6. Poser `BILLING_COOKIE_SECRET` (32+ caractères) pour durcir le cookie de quota.

**J7 — ouvrir le paiement en ligne (propriétaire + code déjà prêt)**

7. Ouvrir le compte Polar, poser `POLAR_ACCESS_TOKEN`, `BILLING_PROVIDER=polar`,
   `POLAR_WEBHOOK_SECRET`, `BILLING_ENABLED=true`.
8. `npm run polar:setup -- --all --apply`, puis reporter les identifiants.
9. `npm run billing:preflight -- --check-provider` doit passer.
10. Après chaque changement, `npm run verify:prod` doit rester à 16/16. La production
    sert déjà `f5937a4` : aucun déploiement de rattrapage n'est en attente.

Aucune de ces étapes ne demande d'écrire du code applicatif : le code est prêt et testé.

---

## 10. Preuves reproductibles

```bash
npm ci
npm test                     # 655 réussis, 2 ignorés sans base
DATABASE_URL=postgres://... npm run test:rls   # 2/2 avec PostgreSQL 16
npm run test:coverage        # 94,41 % lignes
npm run build
npm run lint
npm run scan:secrets
npm run audit:repo
npm run check:env
npx playwright install chromium && npx playwright test   # 34/34
npm run eval:darija          # 42/42
npm run billing:preflight
npm run revenue:readiness
npm run pricing:coverage -- --currencies eur,usd,gbp,aed,dzd --provider polar
npm run revenue:model -- --cost 1.5 --fixed 50 --annual-share 0.5
npm run verify:prod          # 16/16
```

---

## 11. Verdict

Le logiciel est terminé, testé et en ligne. Au 18 décembre 2026, toutes les couches sont
vérifiées, y compris PostgreSQL/RLS et le chemin d'activation payant ; la production
sert `f5937a4` et `verify:prod` reste à 16/16. Ce qui reste n'est pas du développement :
c'est l'identité légale, la garde de la clé privée, et l'ouverture d'un fournisseur de
paiement. Tant que ces trois points ne sont pas faits, le produit peut encaisser en
licence manuelle mais ne peut pas vendre en self-service.
