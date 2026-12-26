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

  const script = arabicChars > 0 ? "arabic" : "latin";
  return {
    language,
    script,
    // Direction follows the script actually written: Latin-script Darija
    // (Arabizi) reads left-to-right, Arabic script right-to-left.
    direction: script === "arabic" ? "rtl" : "ltr",
    confidence,
    uncertain: confidence < 0.5,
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


const INTENTS = [
  ["human", ["humain", "conseiller", "personne reelle", "agent", "انسان", "موظف", "bnadem"]],
  ["refund", ["remboursement", "rembourser", "debite", "استرجاع", "تعويض", "rja3li", "floussi"]],
  ["complaint", ["plainte", "reclamation", "insatisfait", "casse", "defectueux", "شكوى", "خاسر", "mochkil", "مشكل"]],
  ["order_tracking", ["commande", "suivi", "suivre", "colis", "طلب", "تتبع", "commanda", "ntabba3", "win rahi", "وين راهي"]],
  ["delivery", ["livraison", "livrer", "delai", "توصيل", "شحن", "livraison", "youssal", "يوصل"]],
  ["price", ["prix", "coute", "tarif", "سعر", "ثمن", "chhal", "شحال", "bchhal"]],
  ["greeting", ["bonjour", "salut", "bonsoir", "سلام", "اهلا", "wach rak", "واش راك", "labas", "لاباس"]],
  ["thanks", ["merci", "شكرا", "chokran", "sahhit", "صحيت"]],
];

export function detectIntent(value) {
  const text = normalizeText(value);
  for (const [intent, keywords] of INTENTS) {
    if (keywords.some((keyword) => text.includes(normalizeText(keyword)))) {
      return intent;
    }
  }
  return "other";
}

// Deterministic template drafts. This is NOT model generation: the Worker
// remains the only generation engine. Drafts never invent an order status,
// a price, a stock level or a refund decision; they ask for the missing
// reference and route sensitive intents to a human.
const DRAFTS = {
  fr: {
    greeting: "Bonjour et bienvenue. Comment puis-je vous aider aujourd'hui ?",
    order_tracking:
      "Je peux vérifier le suivi de votre commande. Pouvez-vous me donner son numéro, sans aucune donnée bancaire ?",
    delivery:
      "Je vérifie le délai de livraison pour vous. Pouvez-vous préciser la ville de destination et le produit concerné ?",
    price:
      "Je vous confirme le prix exact du produit concerné. Pouvez-vous me donner son nom ou son lien ?",
    refund:
      "Je comprends votre demande de remboursement. Un conseiller va vérifier votre dossier ; pouvez-vous me donner le numéro de commande ? Ne communiquez jamais vos données bancaires ici.",
    complaint:
      "Je suis désolé pour ce souci. Un conseiller prend le relais ; pouvez-vous décrire le problème et donner le numéro de commande ?",
    human: "Je vous mets en relation avec un conseiller. Pouvez-vous résumer votre demande en une phrase ?",
    thanks: "Avec plaisir. Autre chose que je peux faire pour vous ?",
    other: "Merci pour votre message. Pouvez-vous préciser votre demande pour que je vous réponde au mieux ?",
  },
  ar: {
    greeting: "مرحباً بك. كيف يمكنني مساعدتك اليوم؟",
    order_tracking: "يمكنني التحقق من حالة طلبك. هل يمكنك إعطائي رقم الطلب، دون أي بيانات بنكية؟",
    delivery: "سأتحقق من مدة التوصيل. هل يمكنك تحديد مدينة الوجهة والمنتج المعني؟",
    price: "سأؤكد لك السعر الدقيق للمنتج. هل يمكنك إعطائي اسمه أو رابطه؟",
    refund:
      "أفهم طلب الاسترجاع. سيتحقق مستشار من ملفك؛ هل يمكنك إعطائي رقم الطلب؟ لا ترسل أبداً بياناتك البنكية هنا.",
    complaint: "أعتذر عن هذا المشكل. سيتولى مستشار متابعتك؛ هل يمكنك وصف المشكل وإعطاء رقم الطلب؟",
    human: "سأصلك بمستشار. هل يمكنك تلخيص طلبك في جملة واحدة؟",
    thanks: "بكل سرور. هل من شيء آخر يمكنني فعله من أجلك؟",
    other: "شكراً لرسالتك. هل يمكنك توضيح طلبك حتى أجيبك بأفضل شكل؟",
  },
  darijaLatin: {
    greeting: "Salam w marhba bik. Kifach n9dar n3awnek lyoum?",
    order_tracking:
      "N9dar nchouflek suivi ta3 la commande. A3tini numero ta3ha, bla ma tab3at ay donnees bancaires.",
    delivery: "Nchouflek delai ta3 livraison. Gouli la ville w el produit li rak tahki 3lih.",
    price: "N2akkedlek prix exact ta3 el produit. A3tini esmou wala lien ta3ou.",
    refund:
      "Fhemt demande ta3 remboursement. Conseiller ychouf dossier ta3ek; a3tini numero ta3 la commande, w ma tab3at jamais donnees bancaires hna.",
    complaint:
      "Samahli 3la had el mochkil. Conseiller yakhod relais; wesfli el mochkil w a3tini numero ta3 la commande.",
    human: "Nwaslek m3a conseiller. Lakhesli demande ta3ek fi jomla wahda.",
    thanks: "Bla mziya. Kayen haja okhra n9dar n3awnek fiha?",
    other: "Chokran 3la message ta3ek. Waddehli demande ta3ek bach njawbek mlih.",
  },
  darijaArabic: {
    greeting: "سلام ومرحبا بيك. كيفاش نقدر نعاونك اليوم؟",
    order_tracking: "نقدر نشوفلك تتبع الطلب. أعطيني الرقم تاعو، بلا ما تبعث أي بيانات بنكية.",
    delivery: "نشوفلك مدة التوصيل. قولي المدينة والمنتج لي راك تحكي عليه.",
    price: "نأكدلك السعر الصحيح تاع المنتج. أعطيني اسمو ولا الرابط تاعو.",
    refund:
      "فهمت طلب الاسترجاع. مستشار يشوف الملف تاعك؛ أعطيني رقم الطلب، وما تبعث أبداً بيانات بنكية هنا.",
    complaint: "سامحني على هاد المشكل. مستشار ياخذ المتابعة؛ وصفلي المشكل وأعطيني رقم الطلب.",
    human: "نوصلك مع مستشار. لخصلي الطلب تاعك في جملة وحدة.",
    thanks: "بلا مزية. كاين حاجة أخرى نقدر نعاونك فيها؟",
    other: "شكراً على الرسالة تاعك. وضحلي الطلب تاعك باش نجاوبك مليح.",
  },
};

const HUMAN_INTENTS = new Set(["refund", "complaint", "human"]);

export function buildReplyDraft(input = {}) {
  const text = asString(input.text, { name: "text", max: 2000 });
  const analysis = detectLanguage(text);
  const intent = detectIntent(text);
  const replyLanguage = analysis.language === "en" ? "fr" : analysis.language;
  const table =
    replyLanguage === "darija"
      ? analysis.script === "arabic"
        ? DRAFTS.darijaArabic
        : DRAFTS.darijaLatin
      : DRAFTS[replyLanguage];
  return {
    text: table[intent],
    language: replyLanguage,
    script: replyLanguage === "fr" ? "latin" : analysis.script,
    direction: replyLanguage === "fr" ? "ltr" : analysis.direction,
    intent,
    source: "template",
    generatedByModel: false,
    requiresHumanReview: HUMAN_INTENTS.has(intent) || analysis.uncertain,
    uncertainLanguage: analysis.uncertain,
  };
}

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
    script: analysis.script,
    uncertainLanguage: analysis.uncertain,
    replyDraft: buildReplyDraft({ text }),
    // Honest labelling: no model generation exists in this module. The
    // draft above is a deterministic template; the Worker remains the
    // only (unverified here) generation engine.
    generation: {
      mode: "template",
      generatedByModel: false,
      modelGenerationAvailable: false,
    },
    signals: analysis.signals,
    checklist: [
      "Confirmer la langue détectée avec le client",
      "Répondre dans la langue de repli si la détection est incertaine",
      "Ne pas promettre de fonctionnalité absente du produit",
      "Terminer par une prochaine étape concrète",
    ],
  };
}
