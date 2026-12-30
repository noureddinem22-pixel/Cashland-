import { normalizeLocale } from "./i18n/locales.js";
import {
  REPLY_LANGUAGE_LABELS,
  normalizeReplyLocale,
} from "./i18n/reply-locales.js";

export const DEFAULT_CHAT_MODE = "general";

export const CHAT_MODES = Object.freeze([
  "general",
  "ecommerce",
  "b2b_quote",
  "support",
]);

export const BUSINESS_CHAT_MODES = Object.freeze([
  "ecommerce",
  "b2b_quote",
  "support",
]);

export const CHAT_MODE_OFFER_MAP = Object.freeze({
  ecommerce: "automation",
  b2b_quote: "diagnostic",
  support: "maintenance",
});

export function getRecommendedCurrencyForLocale(locale = "fr") {
  const loc = normalizeLocale(locale);
  if (loc === "dz") return "dzd";
  if (loc === "en") return "usd";
  return "eur";
}

export function getOfferForChatMode(mode) {
  const normalizedMode = normalizeChatMode(mode);
  return CHAT_MODE_OFFER_MAP[normalizedMode] || "";
}

export function buildModeQuoteHref(mode, locale = "fr") {
  const normalizedMode = normalizeChatMode(mode);
  const offer = CHAT_MODE_OFFER_MAP[normalizedMode];
  if (!offer) return "";
  const currency = getRecommendedCurrencyForLocale(locale);
  return `/services?offer=${encodeURIComponent(offer)}&currency=${encodeURIComponent(currency)}&mode=${encodeURIComponent(normalizedMode)}#devis`;
}

const MODE_DIRECTIVES = Object.freeze({
  general: "",
  ecommerce:
    "[Mode BOALEM E-commerce FR/Darija DZ] Rédige des fiches produits claires, messages clients boutique/WhatsApp, réponses livraison/retours. Réponds en français ou en darija algérienne (jamais marocaine) selon le client, sans inventer de stock, prix ou garantie.",
  b2b_quote:
    "[Mode BOALEM Devis & B2B] Structure des devis, propositions et e-mails pro B2B (périmètre, livrables, délai, conditions). Gère EUR, USD et DZD (préciser que DZD est indicatif si règlement en EUR), sans inventer de chiffres ni d'engagement juridique.",
  support:
    "[Mode BOALEM Support Client] Réponds avec calme et empathie en 3 à 5 étapes concrètes (diagnostic, action, délai/escalade). Français ou darija algérienne (jamais marocaine). Ne demande jamais de mot de passe ni de données bancaires.",
});

const LOCALE_HINTS = Object.freeze({
  fr: "",
  en: " (Interface EN ; réponses en français ou darija algérienne.)",
  ar: " (اللغة المفضلة: العربية أو الفرنسية مع احترام السياق.)",
  dz: " (جاوب بالدارجة الجزائرية الطبيعية بلا أي عبارة مغربية، ولا بالفرنسية إذا طلب الزبون.)",
});

export function isValidChatMode(value) {
  if (typeof value !== "string") return false;
  return CHAT_MODES.includes(value.trim().toLowerCase());
}

export function normalizeChatMode(value) {
  if (typeof value !== "string") return DEFAULT_CHAT_MODE;
  const candidate = value.trim().toLowerCase();
  return CHAT_MODES.includes(candidate) ? candidate : DEFAULT_CHAT_MODE;
}

export function parseChatMode(value) {
  if (value === undefined || value === null || value === "") {
    return { ok: true, mode: DEFAULT_CHAT_MODE };
  }
  if (typeof value !== "string") {
    return { ok: false, mode: null };
  }
  const candidate = value.trim().toLowerCase();
  if (!CHAT_MODES.includes(candidate)) {
    return { ok: false, mode: null };
  }
  return { ok: true, mode: candidate };
}

// Replies follow the language of the page only when the operator turns it on:
// the Worker prompt was tuned for French and Darija, so anything else is opt-in.
// Darija stays reachable from every other language: it is the product.
// The visitor's own words decide the language; the locale is only the fallback.
// Mirroring is what a visitor expects from an assistant, and it fixes the case a
// locale cannot: a Spanish speaker chatting from a French page.
export function getLanguageDirective(locale = "fr", { multilingual = false } = {}) {
  if (!multilingual) return "";
  const reply = normalizeReplyLocale(locale);
  if (!reply) return "";
  return `[Langue de réponse] Réponds dans la langue du dernier message du visiteur ; à défaut, en ${REPLY_LANGUAGE_LABELS[reply]}. Si le visiteur écrit en darija algérienne, réponds en darija algérienne (jamais marocaine). N'invente aucun chiffre, prix ni délai.`;
}

export function getChatModeDirective(mode, locale = "fr", { multilingual = false } = {}) {
  const normalizedMode = normalizeChatMode(mode);
  const base = MODE_DIRECTIVES[normalizedMode];
  if (!base) return "";
  const hint = multilingual ? "" : LOCALE_HINTS[normalizeLocale(locale)] || "";
  return `${base}${hint}`;
}

function tail(text, max) {
  if (max <= 0) return "";
  if (text.length <= max) return text;
  let start = text.length - max;
  const unit = text.charCodeAt(start);
  if (unit >= 0xdc00 && unit <= 0xdfff) start += 1;
  return text.slice(start);
}

export function formatForwardedChatMessage(
  messages,
  {
    mode = DEFAULT_CHAT_MODE,
    locale = "fr",
    multilingual = false,
    historyWindow = 8,
    maxForwardLength = 1100,
  } = {},
) {
  const recent = messages
    .slice(-historyWindow)
    .map(
      (message) =>
        (message.role === "user" ? "Utilisateur" : "DAHKA") +
        ": " +
        message.content,
    )
    .join("\n");

  const directive = [
    getChatModeDirective(mode, locale, { multilingual }),
    getLanguageDirective(locale, { multilingual }),
  ]
    .filter(Boolean)
    .join("\n");
  if (!directive) {
    return tail(recent, maxForwardLength);
  }

  const prefix = `${directive}\n`;
  if (prefix.length >= maxForwardLength) {
    return prefix.slice(0, maxForwardLength);
  }
  const budget = maxForwardLength - prefix.length;
  return prefix + tail(recent, budget);
}
