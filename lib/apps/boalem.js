import { AppInputError, asEnum, asString, normalizeText } from "./validation.js";

const DARIJA_LATIN = [
  "wach",
  "wesh",
  "kifach",
  "kifech",
  "bezzaf",
  "bzzaf",
  "rak",
  "mlih",
  "mliha",
  "drok",
  "drwk",
  "chno",
  "chnowa",
  "3lach",
  "3lash",
  "sahbi",
  "khouya",
  "yaw",
  "hadi",
  "hada",
  "kayen",
  "makayn",
  "makaynch",
  "mochkil",
  "nstanna",
  "wela",
  "mazal",
  "lyoum",
  "chokran",
];

const DARIJA_ARABIC = [
  "واش",
  "كيفاش",
  "بزاف",
  "راك",
  "مليح",
  "درك",
  "شنو",
  "علاش",
  "خويا",
  "صحبي",
  "كاين",
  "ماكاين",
  "ماكاينش",
];

const FR_WORDS = [
  "le",
  "la",
  "les",
  "des",
  "une",
  "un",
  "est",
  "que",
  "qui",
  "pour",
  "avec",
  "dans",
  "vous",
  "nous",
  "bonjour",
  "merci",
  "comment",
  "pourquoi",
  "je",
  "mon",
  "ma",
  "commande",
];

const EN_WORDS = [
  "the",
  "is",
  "are",
  "you",
  "we",
  "how",
  "why",
  "with",
  "for",
  "hello",
  "thanks",
  "please",
  "what",
  "order",
];

const CHANNELS = ["web", "phone", "whatsapp"];
const AUDIENCES = ["consumer", "business"];

function countWords(text, words) {
  return words.reduce(
    (total, word) => total + (new RegExp(`\\b${word}\\b`).test(text) ? 1 : 0),
    0,
  );
}

function hasMarker(text, marker) {
  const normalized = normalizeText(marker);
  if (/^[a-z0-9]+$/.test(normalized)) {
    return new RegExp(`\\b${normalized}\\b`).test(text);
  }
  if (/^[\u0600-\u06FF]+$/.test(normalized)) {
    return new RegExp(`(^|[^\\u0621-\\u064A])${normalized}([^\\u0621-\\u064A]|$)`).test(
      text,
    );
  }
  return text.includes(normalized);
}

export function detectLanguage(value) {
  const raw = String(value ?? "").trim();
  if (!raw) throw new AppInputError("Le texte à analyser est requis.");
  const text = normalizeText(raw);
  const arabicChars = (raw.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (raw.match(/[a-z]/gi) || []).length;
  const darijaMarkers = [...DARIJA_LATIN, ...DARIJA_ARABIC].filter((marker) =>
    hasMarker(text, marker),
  );
  const frCount = countWords(text, FR_WORDS);
  const enCount = countWords(text, EN_WORDS);

  let language = "fr";
  let confidence = 0.4;
  if (arabicChars > 0) {
    if (darijaMarkers.length > 0) {
      language = "darija";
      confidence = 0.85;
    } else {
      language = "ar";
      confidence = 0.8;
    }
  } else if (darijaMarkers.length > 0 && latinChars > 0) {
    language = "darija";
    confidence = 0.7;
  } else if (enCount > frCount && enCount > 0) {
    language = "en";
    confidence = 0.65;
  } else if (frCount > 0) {
    language = "fr";
    confidence = 0.7;
  }

  return {
    language,
    direction: language === "ar" || language === "darija" ? "rtl" : "ltr",
    confidence,
    signals: {
      arabicChars,
      latinChars,
      darijaMarkers,
      frenchWords: frCount,
      englishWords: enCount,
    },
  };
}

const STRATEGIES = {
  fr: "Répondre en français simple et direct.",
  ar: "Répondre en arabe standard moderne, puis proposer la darija si le client préfère.",
  darija:
    "Répondre en darija algérienne, phrases courtes et ton chaleureux ; translittération latine si elle est demandée.",
  en: "Reformuler en français et proposer la darija ; le produit ne promet pas de réponses en anglais.",
};

const CHANNEL_GUIDANCE = {
  web: "Réponse écrite de trois phrases maximum, avec une seule question de clarification.",
  phone: "Script oral court, puis confirmation à l'oral des informations clés.",
  whatsapp: "Message court, sans données bancaires ni mots de passe.",
};

const AUDIENCE_GUIDANCE = {
  consumer: "Vocabulaire simple, rassurer et donner la prochaine étape concrète.",
  business: "Aller au résultat, citer le volume et le délai, proposer un interlocuteur.",
};

export function buildAssistantBrief(input = {}) {
  const text = asString(input.text, { name: "text", max: 2000 });
  const channel = asEnum(input.channel, CHANNELS, { name: "channel", fallback: "web" });
  const audience = asEnum(input.audience, AUDIENCES, {
    name: "audience",
    fallback: "business",
  });
  const analysis = detectLanguage(text);
  const replyLanguage = analysis.language === "en" ? "fr" : analysis.language;
  const glossary =
    analysis.language === "darija" || analysis.language === "ar"
      ? [
          { darija: "wach", fr: "est-ce que" },
          { darija: "kifach", fr: "comment" },
          { darija: "bezzaf", fr: "beaucoup" },
          { darija: "mlih", fr: "bien" },
          { darija: "drok", fr: "maintenant" },
        ]
      : [];

  return {
    language: analysis.language,
    replyLanguage,
    direction: analysis.direction,
    confidence: analysis.confidence,
    strategy: STRATEGIES[analysis.language],
    channel,
    channelGuidance: CHANNEL_GUIDANCE[channel],
    audience,
    audienceGuidance: AUDIENCE_GUIDANCE[audience],
    glossary,
    signals: analysis.signals,
    checklist: [
      "Confirmer la langue détectée avec le client",
      "Répondre dans la langue de repli si la détection est incertaine",
      "Ne pas promettre de fonctionnalité absente du produit",
      "Terminer par une prochaine étape concrète",
    ],
  };
}
