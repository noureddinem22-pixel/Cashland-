# Accessibilité — ce qui est mesuré et ce qui ne l'est pas

Cible : WCAG 2.0/2.1/2.2 niveau A et AA, sur les pages publiques qui portent
l'acquisition et la vente.

## Le contrôle automatique

`tests/e2e/a11y.spec.js` charge six pages (`/`, `/pricing`, `/outils`, `/tva`,
`/apps`, `/services`) sur Chrome bureau et Pixel 5, puis passe `axe-core` avec
les balises `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` et `wcag22aa`. Seuls les
impacts `critical` et `serious` bloquent : le bruit `moderate` ferait échouer la
CI sur des points de style sans conséquence.

Chaque page vérifie aussi qu'un `h1` est visible avant l'analyse : une page qui
ne rend pas son titre principal est un défaut de structure, pas un cas limite.

```bash
npm run build
npx playwright install chromium   # une fois par machine
npx playwright test tests/e2e/a11y.spec.js
```

Le contrôle tourne dans la CI (`e2e`) avec le reste de la suite Playwright.

## Ce qu'axe ne peut pas prouver

- le parcours réel avec un lecteur d'écran (NVDA, VoiceOver) : ordre de lecture,
  annonces des changements dynamiques du chat ;
- le contraste effectif d'un texte arabe rendu en RTL sur un écran physique ;
- les pièges au clavier dans les panneaux qui s'ouvrent (`#license`, chat) ;
- la charge cognitive et la clarté du français.

Ces points demandent un test humain. Ne les déclarez pas conformes sur la seule
foi de la CI.

## Constat du 2026-12-31 et correctif

Une seule règle échouait, sur les huit pages auditées :
`label-content-name-mismatch` (WCAG 2.5.3, _Label in Name_). Les boutons du
sélecteur de langue affichaient `FR` mais portaient `aria-label="Français"` : le
nom accessible ne contenait pas le texte visible, donc un utilisateur de
commande vocale ne pouvait pas dire ce qu'il voyait.

`localeButtonLabel` (`lib/i18n/locales.js`) construit désormais
`FR — Français`, et laisse `العربية` inchangé quand le nom contient déjà le
badge. Les deux sélecteurs (`app/locale-switcher.js` et
`app/pricing/pricing-locale-switcher.js`) l'utilisent ; les tarifs ont leur
propre barre, il ne faut pas en oublier une.

Après correctif : zéro violation sur les huit pages auditées, bureau et mobile.

## Règles à ne pas casser

- Aucun `aria-label` ne doit omettre le texte visible du contrôle (2.5.3).
- Ne pas ajouter `disableRules` ni filtrer `moderate` pour faire passer la CI :
  corrigez le balisage.
- Un composant interactif qui n'a pas de texte visible a besoin d'un nom
  accessible explicite, et ce nom doit rester stable entre les langues.
