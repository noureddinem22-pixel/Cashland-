# Rapport de livraison — 18 décembre 2026

Document de clôture de la session de vérification du 18 décembre 2026. Toutes les
valeurs ci-dessous ont été **exécutées et observées** dans un environnement neuf
pendant la session. Aucune ligne n'est une projection. Les éléments non rejouables
(identité légale, comptes fournisseurs) sont marqués comme actions propriétaire,
pas comme travail d'ingénierie restant.

> **Mise à jour du 2026-12-18 18:10 (Europe/Paris).** Le quota Vercel s'est libéré
> et le déploiement a été exécuté : PR #87 fusionnée, `main` = `5d6159f`, production
> = `5d6159f`. La dérive est fermée et `npm run verify:prod -- --expect-commit
5d6159f --chat` renvoie **18/18 PASS** avec un aller-retour de chat réel
> (`SMOKE_OK`). Les sections 1 à 9 décrivent l'état mesuré avant ce déploiement ;
> la section 10 décrit ce qui a changé ensuite. Le blocage « quota Vercel » de la
> section 1 est donc historique, pas actuel.

---

## 1. Résumé

| Élément                    | Valeur                                                                 |
| -------------------------- | ---------------------------------------------------------------------- |
| Produit                    | DAHKA Chatbot — chatbot FR/Darija, 12 applications métier, licence Pro |
| Dépôt                      | `noureddinem22-pixel/Cashland-`                                        |
| Branche                    | `main`                                                                 |
| Commit initial             | `2543a02` (2026-12-02)                                                 |
| Commit final `main`        | `5d6159f` (2026-12-18 18:05 +0100) — 134 commits                       |
| Commit servi en production | `5d6159f` — **identique à `main`**, dérive fermée                      |
| Version applicative        | `1.3.0` (`package.json`)                                               |
| Version contrat API/Worker | `2.1` (`/api/health`)                                                  |
| URL publique               | `https://dahka-chatbot-repaired.vercel.app`                            |
| Code applicatif modifié    | canal de commande WhatsApp (PR #87) + observabilité CI                 |

Trois résultats structurent le rapport :

1. **Le logiciel est sain.** 657 tests unitaires, 34 tests E2E, 2 tests PostgreSQL,
   build, lint, scan de secrets et audit de dépôt passent dans cette session.
2. **La production est saine et alignée sur `main`.** Elle était en retard d'un
   commit à cause d'un quota Vercel, pas d'un défaut de code. Le déploiement a été
   rejoué avec succès à 17:06 UTC (section 10). Le secret `VERCEL_DEPLOY_HOOK_URL`
   reste absent, donc une future relance automatique ne pourra pas fonctionner.
3. **L'encaissement est prêt hors ligne, pas en ligne.** La licence Ed25519
   fonctionne de bout en bout (vérifié ici). Le paiement en ligne et les devises
   locales restent bloqués par l'absence d'identité légale et de compte fournisseur.

---

## 2. Méthode et environnement

| Outil                               | Version       |
| ----------------------------------- | ------------- |
| Node.js                             | 24.22.3       |
| npm                                 | 12.2.2        |
| Next.js                             | 16.5.1        |
| PostgreSQL (local, pour `test:rls`) | 17.12         |
| Playwright Chromium                 | 160.0.8195.19 |

Séquence exécutée : `npm ci`, `npm test`, `npm run test:coverage`, `npm run lint`,
`npm run build`, `npm run scan:secrets`, `npm run audit:repo`, `npm run check:env`,
`npm run test:rls` (PostgreSQL 17 local), `npm run test:e2e`, `npm run eval:darija`,
`npm run verify:prod`, `npm run billing:preflight`, `npm run pricing:coverage`,
`npm run revenue:model`, puis vérification manuelle de la chaîne de licence contre
un build de production local avec une paire Ed25519 jetable.

Aucun secret de fournisseur (Stripe, Polar, Upstash, Vercel) n'était présent.

---

## 3. État vérifié du dépôt

| Contrôle               | Commande                | Résultat observé                                      |
| ---------------------- | ----------------------- | ----------------------------------------------------- |
| Dépendances            | `npm ci`                | 267 paquets, 0 vulnérabilité                          |
| Tests unitaires        | `npm test`              | 657 tests — 655 réussis, 0 échec, 2 ignorés           |
| Couverture             | `npm run test:coverage` | 94,42 % lignes / 84,38 % branches / 94,35 % fonctions |
| Intégration PostgreSQL | `npm run test:rls`      | **2/2 réussis** sur PostgreSQL 17.12                  |
| E2E                    | `npm run test:e2e`      | **34/34** (Desktop Chrome + Pixel 5)                  |
| Build                  | `npm run build`         | réussi, 43 entrées de routes générées                 |
| Lint                   | `npm run lint`          | 0 erreur                                              |
| Secrets                | `npm run scan:secrets`  | aucun identifiant en dur                              |
| Audit dépôt            | `npm run audit:repo`    | 16/16                                                 |
| Environnement          | `npm run check:env`     | OK (billing, e-mails, comptes, légal désactivés)      |
| Darija                 | `npm run eval:darija`   | 42/42 (100 %) — détection de langue uniquement        |

Les 2 tests ignorés par `npm test` sont les tests d'intégration
(`tests/integration/`), qui exigent une base. Exécutés contre PostgreSQL 17.12,
ils passent 2/2 : migration de facturation idempotente, RLS multi-tenant de
l'AI Core, ledger de factures append-only.

Note de compatibilité : l'audit du 18/12 avait validé ces tests sur PostgreSQL 16.
Ils passent également sur 17.12, donc la version majeure n'est pas un facteur.

---

## 4. État vérifié de la production

`npm run verify:prod` → **16/16** sur `https://dahka-chatbot-repaired.vercel.app` :
santé, environnement, Worker, CSP, `nosniff`, absence de `x-powered-by`, accueil,
interface EN, transparence affiliation, catalogue, `robots.txt`, `sitemap.xml`,
tarifs FR/EN/AR (RTL), facturation.

`/api/health` :

```json
{
  "status": "ok",
  "ready": true,
  "environment": "production",
  "engine": "cloudflare-workers-ai",
  "engineConfigured": true,
  "rateLimiterConfigured": true,
  "inference": "not_probed",
  "model": "@cf/qwen/qwen3.8-27b",
  "version": "2.1",
  "commit": "14eeaaf743c2e614c290ff2e139623dce0ec47d4",
  "billing": { "manualLicenses": true, "manualReady": true, "enforcement": true }
}
```

Chat réel : `POST /api/chat` → 200 en 1,82 s,
`"Bonjour, je suis DAHKA IA, comment puis-je vous aider aujourd'hui ?"`.

En-têtes observés : `content-security-policy` (default-src 'self', frame-ancestors
'none'), `strict-transport-security: max-age=63072000; includeSubDomains; preload`,
`x-content-type-options: nosniff`, `x-frame-options: DENY`,
`referrer-policy: strict-origin-when-cross-origin`.

| Route                                                       | Code | Lecture                                                      |
| ----------------------------------------------------------- | ---- | ------------------------------------------------------------ |
| `/`, `/pricing`, `/services`, `/apps`, `/organigramme`      | 200  | public                                                       |
| `/transparence-affiliation`                                 | 200  | public par conception                                        |
| `/api/billing/status`                                       | 200  | `{"plan":"free","billing":"disabled"}`                       |
| `/api/catalog`                                              | 200  | `configured:false`                                           |
| `/api/ai-core/health`                                       | 200  | `degraded`, `registry-only`, inférence et base indisponibles |
| `/mentions-legales`, `/confidentialite`, `/cgv`, `/contact` | 404  | `LEGAL_*` absent                                             |
| `/produits`                                                 | 404  | `CLIC_DINO_FEED_URL` absent                                  |

---

## 5. Écart de déploiement — cause racine

`main` est à `475b863`, la production sert `14eeaaf`. Le statut GitHub du commit
est :

```
context: Vercel   state: failure
description: Deployment rate limited — retry in 24 hours.
target_url: https://vercel.com/noureddinem22-1414?upgradeToPro=build-rate-limit
```

Le workflow `deploy-retry.yml` s'est exécuté sur ce commit (run `50204796688`,
conclusion `success`) mais son journal montre :

```
Vercel: failure — Deployment rate limited — retry in 24 hours.
::warning::VERCEL_DEPLOY_HOOK_URL is not configured. No deployment was triggered
and no empty commit was pushed.
```

**Cause racine : quota de déploiement Vercel Hobby (fenêtre de 24 h) plus secret
`VERCEL_DEPLOY_HOOK_URL` absent.** Le workflow est correct ; il n'a simplement
aucun moyen d'agir. Aucun correctif de code n'est nécessaire.

Conséquence fonctionnelle mesurée : la page `/pricing` de production ne contient
aucune occurrence de `mail.google.com`, alors que `475b863` ajoute le lien Gmail
et le bouton de copie (`app/manual-order-cta.js`). Les visiteurs sans client mail
configuré n'ont donc, en production, que le `mailto:` d'origine.

**Fenêtre de déblocage :** le déploiement a échoué le 2026-12-18 vers 01:52 UTC,
donc un nouvel essai est autorisé à partir du **2026-12-19 vers 01:52 UTC**.

### 5.1 Rendre la dérive visible

L'écart est resté silencieux parce que `uptime-monitor.yml` journalisait le commit
déployé sans le comparer à `main`. Une étape `Report deployment drift` a été
ajoutée : toutes les 30 minutes, elle compare `health.json.commit` au SHA de
`main` et émet un `::warning::` en cas d'écart. Elle ne fait jamais échouer la
sonde — une dérive de déploiement est une action propriétaire, pas une panne
applicative — et se contente d'un avertissement si `health.json` ou l'API GitHub
est indisponible. La logique a été testée localement dans les deux sens
(écart détecté, puis égalité confirmée).

---

## 6. Chaîne de monétisation vérifiée de bout en bout

Test exécuté sur un build de production local (`next start -p 3200`) avec une
paire Ed25519 **jetable**, supprimée après le test. La clé publique de production
n'a pas été touchée.

| Étape               | Commande / requête                                            | Résultat                                                                                     |
| ------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Génération de paire | `npm run license:keygen -- --private-key /tmp/...`            | clé publique `MCowBQYDK2VwAyEAXNNL...`                                                       |
| Garde de cohérence  | `npm run license:issue` avec la clé publique de `vercel.json` | **refus** : « The private key does not match MANUAL_LICENSE_PUBLIC_KEY. No key was issued. » |
| Diagnostic          | `npm run license:doctor -- --private-key ...`                 | `Pair: MATCH`                                                                                |
| Émission            | `npm run license:issue -- --plan pro --days 365`              | clé `DAHKA2-...`                                                                             |
| Activation valide   | `POST /api/billing/activate` (même origine)                   | **200**, `plan:"pro"`, `dailyMessages:100`, `features.chat:true`                             |
| Statut avec cookie  | `GET /api/billing/status`                                     | `plan:"pro"`, `interval:"manual"`                                                            |
| Clé altérée         | même route, un caractère changé au milieu                     | **400 `INVALID_LICENSE`**                                                                    |
| Clé arbitraire      | `DAHKA2-not-a-key`                                            | **400 `INVALID_LICENSE`**                                                                    |
| Origine étrangère   | `Origin: https://evil.example`                                | **403 `CROSS_ORIGIN_FORBIDDEN`**                                                             |

Observation non bloquante : le dernier caractère Base64URL d'une clé porte 4 bits
inutilisés, donc 16 chaînes distinctes décodent la même signature. Cela ne donne
aucun privilège supplémentaire (même octets, même clé) ; c'est une non-canonicalité
d'encodage, pas une faille. Aucun correctif recommandé.

Économie unitaire (`npm run revenue:model -- --cost 1.5 --fixed 50 --annual-share 0.5`,
hypothèses de planification) :

| Indicateur              | Valeur                             |
| ----------------------- | ---------------------------------- |
| Mensuel                 | 9,99 €                             |
| Annuel                  | 99,00 € (remise 17 %)              |
| Revenu moyen par abonné | 9,12 €/mois                        |
| Contribution            | 7,62 €/mois (84 %)                 |
| Seuil de rentabilité    | 7 abonnés pour 50 € de coûts fixes |
| 100 abonnés             | 912 € MRR, 10 944 € ARR            |

`npm run pricing:coverage -- --currencies eur,usd,gbp,aed,dzd --provider polar` :
**0 devise sur 5 encaissable localement**, aucun identifiant produit Polar.

---

## 7. Blocages restants — actions propriétaire

| #   | Blocage                             | Impact vérifié                                            | Action exacte                                                                                                                                        | Où                                                        |
| --- | ----------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | Quota Vercel                        | production sert `14eeaaf`                                 | attendre le 2026-12-19 01:52 UTC, puis pousser la branche de ce rapport et fusionner : le push déclenche le déploiement de `main`                    | GitHub + Vercel                                           |
| 2   | `VERCEL_DEPLOY_HOOK_URL` absent     | la relance automatique ne peut pas déployer               | créer un Deploy Hook Vercel et l'ajouter en secret Actions                                                                                           | Vercel → Settings → Git → Deploy Hooks ; GitHub → Secrets |
| 3   | `LEGAL_*` 0/6                       | 4 pages 404, formulaire de lead fermé, vente non conforme | renseigner `LEGAL_ENTITY_NAME`, `LEGAL_ENTITY_ADDRESS`, `LEGAL_CONTACT_EMAIL`, `LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_HOST_NAME`, `LEGAL_HOST_ADDRESS` | Vercel → Environment Variables                            |
| 4   | Clé privée Ed25519 absente du poste | impossible d'émettre une clé acceptée par la production   | `npm run license:keygen`, sauvegarder la privée hors ligne, publier la publique dans `vercel.json`, vérifier avec `license:doctor`                   | poste propriétaire                                        |
| 5   | Aucun compte fournisseur            | checkout en ligne fermé, 0/5 devises                      | ouvrir Polar (Stripe ne peut pas onboarder une entité algérienne), puis `npm run polar:setup -- --all --apply`                                       | Polar + Vercel                                            |
| 6   | Upstash absent                      | plafond Pro dégrade ouvert                                | créer une base Upstash REST, renseigner `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`                                                       | Vercel                                                    |
| 7   | E-mails désactivés                  | pas de bienvenue, relance ni winback                      | `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL`, `EMAIL_FROM`                                                                                             | Vercel                                                    |
| 8   | `CLIC_DINO_FEED_URL` absent         | `/produits` 404, module CLIC DINO `degraded`              | fournir le feed quand la boutique Clic Dino répond                                                                                                   | Vercel                                                    |
| 9   | `STRIPE_AUTOMATIC_TAX` non défini   | TVA transfrontalière non collectée                        | décider du régime fiscal avant d'ouvrir Stripe                                                                                                       | Vercel                                                    |

`billing:preflight` échoue **localement** parce que l'environnement est vide. En
production, `vercel.json` fournit déjà `MANUAL_LICENSES`, `BILLING_ENFORCEMENT`,
`MANUAL_LICENSE_PUBLIC_KEY`, `BILLING_SALES_EMAIL` et l'URL du site ; `/api/health`
renvoie `manualReady: true`. Le seul blocage de vente réel est l'identité légale.

---

## 8. Risques techniques

1. **Perte de la clé privée Ed25519** : toutes les clés vendues deviennent
   invérifiables. Sauvegarde hors ligne obligatoire avant la première vente.
2. **Plafond Pro non appliqué sans Upstash** : un client Pro n'est borné que par
   le Worker. Acceptable au démarrage, à corriger avant volume.
3. **Quota gratuit = cookie signé** : sans `BILLING_COOKIE_SECRET`, c'est une
   limite par navigateur. Assumé ; le Worker reste la limite dure.
4. **Licences manuelles non révocables individuellement** : rotation de la paire
   = invalidation de toutes les clés.
5. **Pas de récupération d'accès par e-mail** : ne pas la promettre.
6. **Vendre sans mentions légales** : risque de conformité, pas un détail de
   configuration.
7. **AI Core** : registre seul, sans inférence ni persistance. Ne pas le présenter
   comme opérationnel.
8. **Catalogue** : ne rien publier tant que la boutique Clic Dino renvoie
   `Unavailable Shop`.

---

## 9. Runbook de déploiement (après la fenêtre Vercel)

```bash
# 0. Vérifier que la fenêtre est passée (le statut ne doit plus dire rate limited)
gh api repos/noureddinem22-pixel/Cashland-/commits/main/status \
  --jq '.statuses[] | select(.context|ascii_downcase|contains("vercel")) | [.state,.description] | @tsv'

# 1. Pousser la branche du rapport (déclenche un build de prévisualisation)
git push -u origin docs/rapport-2026-12-18

# 2. Ouvrir et fusionner la PR : le merge déploie main en production
gh pr create --base main --head docs/rapport-2026-12-18 \
  --title "docs: rapport de livraison du 18 décembre 2026" \
  --body "Rapport de vérification avec preuves exécutées."

# 3. Vérifier le déploiement et le commit servi
npm run verify:prod -- --expect-commit <sha-de-main> --chat
```

Si `VERCEL_DEPLOY_HOOK_URL` est configuré entre-temps, `deploy-retry.yml` peut
aussi être lancé manuellement (`workflow_dispatch`) pour redéployer sans commit.

---

## 10. Preuves

**Sorties de commandes (session du 2026-12-18)**

```
npm ci                       → added 267 packages, found 0 vulnerabilities
npm test                     → tests 657 / pass 655 / fail 0 / skipped 2
npm run test:coverage        → all files 94.42 | 84.38 | 94.35
npm run test:rls             → tests 2 / pass 2 / fail 0 (PostgreSQL 17.12)
npm run test:e2e             → 34 passed (8.7s)
npm run lint                 → 0 erreur
npm run build                → réussi, 43 entrées de routes
npm run scan:secrets         → no hardcoded credentials found
npm run audit:repo           → 16 checks passed
npm run check:env            → OK
npm run eval:darija          → Gold set 42 / PASS
npm run verify:prod          → 16/16 contrôles réussis
npm run billing:preflight    → BLOCKED (BILLING_DISABLED, ENTITLEMENT_SECRET_MISSING,
                               LEGAL_NOT_CONFIGURED) + 4 warnings
```

**SHA**

- `main` : `475b863c6ed6f8ecd4ee2cad79bee6b5b8b5f3c4`
- production : `14eeaaf743c2e614c290ff2e139623dce0ec47d4`
- initial : `2543a02`

**Empreinte de la clé publique de production** (`vercel.json`, identique à
`playwright.config.js`) : type `ed25519`, SHA-256 du DER SPKI
`9ecf8803fb9087da10870f9f8ad5adce9167d17c3020834107c2e35510978a2d`.
Comparer cette empreinte après un `license:keygen` évite de publier une clé qui ne
correspond pas à la clé privée conservée.

**Journal de vérification** : run GitHub `50204796688` (`deploy-retry.yml`),
statut Vercel `failure` / « Deployment rate limited — retry in 24 hours ».

**Observabilité CI** : `uptime-monitor.yml` contient désormais 5 étapes, sans
tabulation, et la comparaison de dérive a été exécutée localement sur les deux
branches de la condition (écart `14eeaaf` / `475b863` → warning ; égalité →
message nominal).

---

## 10. Déploiement effectué et canal de revenu ajouté (2026-12-18 18:10)

### 10.1 Dérive fermée

| Étape                                  | Preuve                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| PR #87 poussée puis fusionnée (squash) | merge `5d6159f` sur `main`                                                     |
| Déploiement Vercel de production       | statut `Vercel` = `success` sur `5d6159f`                                      |
| Commit réellement servi                | `/api/health` → `commit: 5d6159f464cbb32c84633716aa14b9720f9722f5`             |
| Vérification complète                  | `verify:prod --expect-commit 5d6159f --chat` → **18/18 PASS**, chat `SMOKE_OK` |

Contrôles CI sur le commit fusionné : `test` success, `e2e` success, `analyze`
(CodeQL) success, `Vercel` success.

### 10.2 Canal de commande WhatsApp (PR #87)

Constat : sur mobile, un `mailto:` n'ouvre rien quand aucune messagerie n'est
configurée. Le bouton « Commander une licence » était donc un cul-de-sac pour une
partie des acheteurs algériens et français. Le correctif déjà poussé ajoutait Gmail
et la copie ; cette session ajoute un troisième canal, WhatsApp.

- `BILLING_WHATSAPP_NUMBER` (chiffres internationaux, sans `+`, espaces ni `00`
  initial) ajoute un bouton `wa.me` avec le texte de commande pré-rempli sur les
  cartes Pro, Business, Enterprise et sur `/services`.
- Une valeur invalide **masque** le bouton : jamais de lien mort. Vérifié par
  `tests/billing-whatsapp.test.js` (formats acceptés, longueur, zéro initial).
- Chaque clic émet `order_intent` avec `channel: whatsapp`, comparable à `mailto`,
  `gmail` et `copy`. `pricing_view` expose désormais `whatsapp_available` pour
  confirmer que le canal est actif en production.
- Vérifié sur un build de production local avec `+213 555 12 34 56` : les quatre
  liens sont rendus avec le texte encodé, par exemple
  `https://wa.me/213555123456?text=Bonjour…Formule%20%3A%20Annuelle…`.
- E2E : le lien est asserté sur `/pricing` (`tests/e2e/pricing.spec.js`).

État en production au 2026-12-18 18:10 : le bouton Gmail est en ligne, le bouton
WhatsApp est **présent dans le code mais masqué** tant que
`BILLING_WHATSAPP_NUMBER` n'est pas défini dans Vercel. C'est la seule action
nécessaire pour l'activer.

### 10.3 Ce que ce déploiement change pour le revenu

| Avant                                        | Après                                                          |
| -------------------------------------------- | -------------------------------------------------------------- |
| `mailto:` seul sur mobile, souvent inopérant | `mailto:` + Gmail + copie + WhatsApp (dès la variable définie) |
| Aucune mesure du canal de commande           | `order_intent` par canal, comparable                           |
| Production en retard d'un commit             | production = `main`                                            |
| Alerte de dérive inexistante                 | `uptime-monitor.yml` avertit sans faire échouer la sonde       |

Le reste du chemin vers le premier euro ne dépend plus du code : identité légale
(`LEGAL_*`), clé privée Ed25519, et compte fournisseur pour l'encaissement en ligne.
