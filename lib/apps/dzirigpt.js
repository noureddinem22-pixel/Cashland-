import { asList, asString } from "./validation.js";
import { detectLanguage } from "./boalem.js";

const ROLES = ["user", "assistant"];

const LANGUAGE_INSTRUCTION = {
  fr: "Réponds en français simple et direct.",
  ar: "Réponds en arabe standard moderne.",
  darija: "Réponds en darija algérienne, en phrases courtes.",
  en: "Réponds en français et propose la darija ; ne promets pas de réponse en anglais.",
};

const FALLBACK_REPLY = {
  fr: "Je peux t'aider en français, en arabe ou en darija. Précise ta demande en une phrase et je te réponds simplement.",
  ar: "نقدر نعاونك بالفرنسية ولا العربية ولا الدارجة. وضّح طلبك في جملة وحدة ونجاوبك ببساطة.",
  darijaLatin:
    "Nqder n3awnek bel français, bel 3arbiya wla b darija. Waddah talabek fi joumla wahda w njawbek b bsata.",
  darijaArabic:
    "نقدر نعاونك بالفرنسية ولا العربية ولا الدارجة. وضّح طلبك في جملة وحدة ونجاوبك ببساطة.",
};

export function prepareConversation(input = {}) {
  const message = asString(input.message, { name: "message", max: 2000 });
  const rawHistory = asList(input.history, {
    name: "history",
    max: 20,
    min: 0,
  });
  const analysis = detectLanguage(message);
  let skipped = 0;
  const history = [];
  for (const entry of rawHistory) {
    if (!entry || !ROLES.includes(entry.role) || typeof entry.content !== "string") {
      skipped += 1;
      continue;
    }
    const content = entry.content.trim();
    if (!content || content.length > 1000) {
      skipped += 1;
      continue;
    }
    history.push({ role: entry.role, content });
  }

  const systemPrompt = [
    "Tu es DziriGPT Infinity, l'assistant DAHKA pour le français, l'arabe et la darija algérienne.",
    LANGUAGE_INSTRUCTION[analysis.language],
    "Tu ne disposes ni de génération d'images, ni de navigation web, ni d'API publique.",
    "Tu ne demandes jamais de mot de passe, de donnée bancaire ou de pièce d'identité.",
    "Si tu ne sais pas, tu le dis et tu proposes une prochaine étape.",
  ].join(" ");

  // Direction follows the script actually written: Latin-script darija
  // (Arabizi) reads left-to-right even though the language is darija.
  const script = /[\u0600-\u06FF]/.test(message) ? "arabic" : "latin";
  const direction = script === "arabic" ? "rtl" : "ltr";
  const retainedHistory = history.slice(-8);
  const fallbackText =
    analysis.language === "darija"
      ? script === "arabic"
        ? FALLBACK_REPLY.darijaArabic
        : FALLBACK_REPLY.darijaLatin
      : analysis.language === "ar"
        ? FALLBACK_REPLY.ar
        : FALLBACK_REPLY.fr;

  return {
    language: analysis.language,
    script,
    direction,
    confidence: analysis.confidence,
    systemPrompt,
    messages: [...retainedHistory, { role: "user", content: message }],
    maxTokens: 512,
    historyCount: history.length,
    retainedHistory: retainedHistory.length,
    truncatedHistory: history.length - retainedHistory.length,
    skippedHistory: skipped,
    // Honest offline fallback: a labelled template, never model output.
    fallbackReply: {
      text: fallbackText,
      source: "template",
      generatedByModel: false,
    },
    guardrails: [
      "Aucune promesse de fonctionnalité non livrée",
      "Aucune donnée personnelle stockée",
      "Aucune source inventée",
      "Repli en français si la langue est incertaine",
    ],
  };
}
