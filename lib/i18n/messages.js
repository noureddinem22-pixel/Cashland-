import { DEFAULT_LOCALE, normalizeLocale } from "./locales.js";

const fr = {
  meta: {
    title: "DAHKA Chatbot",
    description: "Assistant conversationnel DAHKA en français et en darija algérienne.",
  },
  brand: "DAHKA + AI",
  locale: { label: "Langue", fr: "Français", en: "English" },
  status: {
    checking: "Vérification du moteur IA…",
    ready: "Moteur IA connecté",
    degraded: "Moteur IA dégradé",
    down: "Moteur IA indisponible",
    unknown: "Diagnostic indisponible",
  },
  hero: {
    eyebrow: "ASSISTANT INTELLIGENT",
    title: "Votre espace DAHKA IA",
    subtitle: "Français et darija algérienne. Posez une question pour commencer.",
    notice: null,
  },
  chat: {
    label: "Conversation",
    greeting:
      "Bonjour ! Je suis DAHKA IA. Je peux vous aider en français et en darija algérienne. Que souhaitez-vous faire ?",
    typing: "DAHKA IA prépare une réponse…",
  },
  speaker: { you: "Vous", info: "Information", assistant: "DAHKA IA" },
  form: {
    label: "Votre message",
    placeholder: "Écrivez votre message…",
    send: "Envoyer",
  },
  errors: {
    timeout: "Le moteur IA met trop de temps à répondre. Réessayez.",
    unavailable: "Le service est temporairement indisponible.",
    network: "Connexion impossible. Réessayez.",
    quota:
      "Votre quota gratuit du jour est atteint. Passez à Pro pour continuer maintenant.",
    proQuota:
      "Votre plafond quotidien est atteint. Il se réinitialise à minuit UTC.",
    upgrade: "Voir les offres Pro",
  },
  footer: {
    hint: "Entrée pour envoyer, Maj + Entrée pour un saut de ligne. Ne partagez pas de mots de passe ni de données bancaires.",
    pricing: "Tarifs",
    products: "Produits",
    org: "Organigramme",
    legal: "Mentions légales",
    terms: "CGV",
    privacy: "Confidentialité",
    contact: "Contact",
    affiliate: "Transparence affiliation",
  },
  affiliate: {
    title: "Transparence affiliation",
    eyebrow: "TRANSPARENCE",
    updatedAt: "Dernière mise à jour : 15 décembre 2026",
    intro:
      "DAHKA développe ses activités de commerce en ligne et de marketing d’affiliation. Cette page explique, en toute transparence, comment ces liens fonctionnent et ce qu’ils changent pour vous.",
    sections: [
      {
        heading: "1. Qu’est-ce qu’un lien affilié ?",
        body: "Un lien affilié est un lien vers une boutique partenaire qui contient un identifiant de suivi. Si vous effectuez un achat après avoir utilisé ce lien, la boutique peut verser une commission à DAHKA. La commission est versée par la boutique, pas par vous.",
      },
      {
        heading: "2. Ce que cela change pour vous",
        body: "Le prix que vous payez est identique, que vous passiez par un lien affilié ou non. Une commission ne modifie ni le prix affiché, ni les conditions de vente, ni les droits dont vous disposez auprès du vendeur.",
      },
      {
        heading: "3. Statut actuel",
        body: "Les liens affiliés actifs sont signalés sur la page Produits et portent la mention « sponsorisé ». Si aucun lien ne peut être suivi, aucun bouton d’offre n’est affiché.",
      },
      {
        heading: "4. Canaux concernés",
        body: "Les liens suivis peuvent être utilisés sur la boutique Clic Dino et sur nos publications TikTok. Ils contiennent uniquement des paramètres de campagne (source, support, campagne) et ne transmettent aucune donnée personnelle supplémentaire.",
      },
      {
        heading: "5. Contact",
        body: "Pour toute question sur cette page ou sur un lien affilié, écrivez-nous. Nous répondons dans les meilleurs délais.",
      },
    ],
    back: "Retour à l’assistant",
  },
  catalog: {
    metaTitle: "Produits Clic Dino — DAHKA IA",
    metaDescription:
      "Sélection de produits Clic Dino : prix, disponibilité et liens affiliés transparents.",
    eyebrow: "SÉLECTION PRODUITS",
    title: "Produits Clic Dino",
    subtitle:
      "Une sélection de produits mise à jour depuis le catalogue Clic Dino.",
    disclosure:
      "Certains liens sont affiliés : DAHKA peut recevoir une commission si vous achetez, sans coût supplémentaire pour vous.",
    empty: "Aucun produit n’est disponible pour le moment.",
    unavailable:
      "Le catalogue est temporairement indisponible. Réessayez dans quelques minutes.",
    viewOffer: "Voir l’offre",
    outOfStock: "Rupture de stock",
    linkPending: "Lien affilié en cours d’activation.",
    back: "Retour à l’assistant",
  },
};

const en = {
  meta: {
    title: "DAHKA Chatbot",
    description:
      "DAHKA conversational assistant. The interface is in English; replies are generated in French and Algerian Darija.",
  },
  brand: "DAHKA + AI",
  locale: { label: "Language", fr: "Français", en: "English" },
  status: {
    checking: "Checking the AI engine…",
    ready: "AI engine connected",
    degraded: "AI engine degraded",
    down: "AI engine unavailable",
    unknown: "Diagnostics unavailable",
  },
  hero: {
    eyebrow: "SMART ASSISTANT",
    title: "Your DAHKA AI workspace",
    subtitle: "Ask a question to get started.",
    notice:
      "The interface is in English. Replies are generated in French and Algerian Darija.",
  },
  chat: {
    label: "Conversation",
    greeting:
      "Hello! I am DAHKA IA. I answer in French and Algerian Darija. What would you like to do?",
    typing: "DAHKA IA is preparing a reply…",
  },
  speaker: { you: "You", info: "Information", assistant: "DAHKA IA" },
  form: {
    label: "Your message",
    placeholder: "Write your message…",
    send: "Send",
  },
  errors: {
    timeout: "The AI engine is taking too long to answer. Please try again.",
    unavailable: "The service is temporarily unavailable.",
    network: "Connection failed. Please try again.",
    quota: "Your free daily quota is reached. Upgrade to Pro to continue now.",
    proQuota: "Your daily cap is reached. It resets at midnight UTC.",
    upgrade: "See Pro plans",
  },
  footer: {
    hint: "Enter to send, Shift + Enter for a new line. Never share passwords or banking details.",
    pricing: "Pricing",
    products: "Products",
    org: "Organisation",
    legal: "Legal notice",
    terms: "Terms of sale",
    privacy: "Privacy",
    contact: "Contact",
    affiliate: "Affiliate disclosure",
  },
  affiliate: {
    title: "Affiliate disclosure",
    eyebrow: "TRANSPARENCY",
    updatedAt: "Last updated: 15 December 2026",
    intro:
      "DAHKA operates in online commerce and affiliate marketing. This page explains, transparently, how those links work and what they change for you.",
    sections: [
      {
        heading: "1. What is an affiliate link?",
        body: "An affiliate link points to a partner store and carries a tracking identifier. If you make a purchase after using that link, the store may pay a commission to DAHKA. The commission is paid by the store, not by you.",
      },
      {
        heading: "2. What it changes for you",
        body: "You pay the same price whether or not you use an affiliate link. A commission does not change the displayed price, the terms of sale, or your rights with the seller.",
      },
      {
        heading: "3. Current status",
        body: "Active affiliate links are labelled on the Products page and marked as sponsored. If a link cannot be tracked, no offer button is shown.",
      },
      {
        heading: "4. Channels involved",
        body: "Tracked links may be used on the Clic Dino store and in our TikTok posts. They only carry campaign parameters (source, medium, campaign) and transmit no additional personal data.",
      },
      {
        heading: "5. Contact",
        body: "For any question about this page or an affiliate link, write to us. We answer as quickly as we can.",
      },
    ],
    back: "Back to the assistant",
  },
  catalog: {
    metaTitle: "Clic Dino products — DAHKA IA",
    metaDescription:
      "Clic Dino product selection: prices, availability and transparent affiliate links.",
    eyebrow: "PRODUCT SELECTION",
    title: "Clic Dino products",
    subtitle: "A product selection refreshed from the Clic Dino catalog.",
    disclosure:
      "Some links are affiliate links: DAHKA may earn a commission if you buy, at no extra cost to you.",
    empty: "No product is available right now.",
    unavailable:
      "The catalog is temporarily unavailable. Try again in a few minutes.",
    viewOffer: "View offer",
    outOfStock: "Out of stock",
    linkPending: "Affiliate link is being activated.",
    back: "Back to the assistant",
  },
};

export const MESSAGES = Object.freeze({ fr, en });

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function mergeMessages(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = key in base ? mergeMessages(base[key], value) : value;
  }
  return merged;
}

export function getMessages(locale) {
  const normalized = normalizeLocale(locale);
  if (normalized === DEFAULT_LOCALE) return MESSAGES[DEFAULT_LOCALE];
  return mergeMessages(MESSAGES[DEFAULT_LOCALE], MESSAGES[normalized]);
}

export function flattenKeys(messages, prefix = "") {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) return flattenKeys(value, path);
    return [path];
  });
}
