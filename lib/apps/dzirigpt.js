import { asList, asString } from "./validation.js";
import { detectLanguage } from "./boalem.js";

const ROLES = ["user", "assistant"];

const LANGUAGE_INSTRUCTION = {
  fr: "Réponds en français simple et direct.",
  ar: "Réponds en arabe standard moderne.",
  darija: "Réponds en darija algérienne, en phrases courtes.",
  en: "Réponds en français et propose la darija ; ne promets pas de réponse en anglais.",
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

  return {
    language: analysis.language,
    direction: analysis.direction,
    confidence: analysis.confidence,
    systemPrompt,
    messages: [...history.slice(-8), { role: "user", content: message }],
    maxTokens: 512,
    historyCount: history.length,
    skippedHistory: skipped,
    guardrails: [
      "Aucune promesse de fonctionnalité non livrée",
      "Aucune donnée personnelle stockée",
      "Aucune source inventée",
      "Repli en français si la langue est incertaine",
    ],
  };
}
