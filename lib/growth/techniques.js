// Techniques de revenus gratuites et honnêtes pour Commerce Guardian :
// programme partenaires agences, checklist lead magnet sans collecte forcée,
// parrainage sans promesse inventée. Aucun chiffre de résultat n'est affiché :
// les seuls prix cités sont les prix prouvés de l'offre (gratuit, pilote
// 149 €, abonnements 9/19/29 €/mois).
import { getRuleMeta } from "../commerce-guardian/engine.js";

export const PARTNERS_PAGE = Object.freeze({
  path: "/partenaires",
  metaTitle: "Programme partenaires agences — DAHKA Commerce Guardian",
  metaDescription:
    "Agences Shopify et PrestaShop : auditez le catalogue de vos clients en quelques minutes avec 14 contrôles, sans accès à leur boutique. Accès pilote gratuit pendant la phase de lancement, sans engagement.",
  eyebrow: "Programme partenaires",
  title: "Agences : un audit catalogue en quelques minutes pour vos clients",
  lead: "Vous accompagnez des boutiques Shopify ou PrestaShop. Commerce Guardian détecte les erreurs silencieuses de leurs catalogues — SKU manquants ou en double, ruptures visibles, fiches sans photo, prix incohérents — à partir d'un simple export CSV, sans aucun accès à leur boutique : l'analyse se fait dans le navigateur.",
  benefits: Object.freeze([
    {
      title: "Un livrable d'audit immédiat",
      body: "Score de santé, anomalies classées par gravité et les 3 corrections prioritaires en langage marchand simple. De quoi ouvrir une conversation client sur des preuves, pas sur des opinions.",
    },
    {
      title: "Zéro risque pour vos clients",
      body: "Aucun accès boutique demandé, aucun fichier envoyé sur un serveur, l'outil détecte et conseille sans jamais modifier le catalogue. Le test gratuit est en ligne et vérifiable avant tout échange.",
    },
    {
      title: "Accès pilote gratuit pendant le lancement",
      body: "Les agences partenaires testent l'outil sur un catalogue client réel et disent ce qui manque. En échange, l'accès pilote est gratuit pendant la phase de lancement et leurs retours façonnent la feuille de route. Aucun engagement, aucune exclusivité.",
    },
    {
      title: "FR, EN et AR",
      body: "Interface et rapports en français, anglais et arabe : utile pour les clients francophones et maghrébins, là où les outils anglophones ne suivent pas.",
    },
  ]),
  steps: Object.freeze([
    "Testez le diagnostic gratuit ou l'exemple de rapport, sans inscription.",
    "Essayez-le sur l'export CSV d'un catalogue client, avec son accord.",
    "Écrivez-nous ce qui manque pour votre usage d'agence : un échange de 15 minutes suffit.",
    "Si un client veut aller plus loin, le pilote accompagné à 149 € ajoute l'analyse complète et le plan de correction priorisé ; les conditions partenaires se discutent au cas par cas, par écrit, avant tout engagement.",
  ]),
  honesty:
    "Transparence : Commerce Guardian est en phase de lancement, sans client payant revendiqué et sans promesse d'augmentation des ventes. Le programme partenaires sert à valider l'outil sur de vrais catalogues, pas à vendre un réseau qui n'existe pas encore.",
  ctaTest: "Tester le diagnostic gratuit",
  ctaExample: "Voir un exemple de rapport",
  ctaContact: "Devenir agence partenaire",
});

const RULE_IDS = Object.freeze([
  "R01", "R02", "R03", "R04", "R05", "R06", "R07",
  "R08", "R09", "R10", "R11", "R12", "R13", "R14",
]);

export const CHECKLIST_PAGE = Object.freeze({
  path: "/checklist-catalogue",
  metaTitle: "Checklist catalogue : les 14 contrôles qualité avant de vendre",
  metaDescription:
    "La checklist gratuite des 14 contrôles qualité d'un catalogue e-commerce : SKU, prix, stocks, images, descriptions, titres. Consultable et téléchargeable sans inscription ni collecte d'e-mail.",
  eyebrow: "Checklist gratuite",
  title: "Les 14 contrôles qualité de votre catalogue",
  lead: "Avant de vendre, chaque fiche devrait passer ces 14 contrôles. Cochez-les à la main sur quelques produits, ou laissez Commerce Guardian les appliquer à tout votre catalogue à partir d'un export CSV — gratuitement, sans accès à votre boutique et sans envoi de données.",
  noGate:
    "Aucune inscription, aucun e-mail demandé : cette checklist est librement consultable et téléchargeable. Si elle vous est utile, le diagnostic automatique complet est gratuit lui aussi.",
  ctaTest: "Appliquer les 14 contrôles à mon catalogue",
  ctaDownload: "Télécharger la checklist (texte)",
  ctaExample: "Voir un exemple de rapport",
});

export function checklistItems(locale = "fr") {
  return RULE_IDS.map((id) => getRuleMeta(id, locale)).filter(Boolean);
}

export function checklistMarkdown(locale = "fr") {
  const items = checklistItems(locale);
  const lines = [
    "# Checklist catalogue — les 14 contrôles qualité",
    "",
    "DAHKA Commerce Guardian — diagnostic gratuit, sans accès boutique,",
    "analyse 100 % locale dans le navigateur :",
    "https://dahka-chatbot-repaired.vercel.app/commerce-guardian",
    "",
    ...items.map(
      (item) =>
        `- [ ] **${item.id} — ${item.name}** (${item.severity}) : ${item.action}`,
    ),
    "",
    "Pilote accompagné : 149 € (analyse complète + plan de correction priorisé).",
    "Aucune promesse d'augmentation des ventes : des erreurs prouvées,",
    "corrigées dans le bon ordre.",
    "",
  ];
  return lines.join("\n");
}

export const REFERRAL_BLOCK = Object.freeze({
  title: "Un marchand à qui ce diagnostic serait utile ?",
  body: "Partagez-lui simplement le lien du test gratuit ou de l'exemple de rapport. Pas de programme de parrainage rémunéré pour l'instant, pas de suivi caché : si le diagnostic l'aide, il décidera seul de la suite — et un retour honnête, même critique, nous aide à améliorer l'outil.",
  ctaChecklist: "Partager la checklist des 14 contrôles",
  ctaPartners: "Vous êtes une agence ? Programme partenaires",
});
