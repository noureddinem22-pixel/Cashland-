import { resolveGatewayProviders } from "../ai/gateway.js";
import { getAppMessages } from "./messages.js";

export const MAX_QUESTION_CHARS = 500;
export const MAX_ASSISTANT_MESSAGE_CHARS = 3900;

const MAX_RESULT_CHARS = 1800;

const PROMPTS = {
  fr: {
    role: "Tu es le copilote IA de DAHKA ONE.",
    rules: [
      "Tu expliques et commentes uniquement le résultat déterministe fourni.",
      "Ne recalcule pas, n'invente aucun chiffre et ne promets aucune vente.",
      "Le résultat JSON reste la source de vérité : s'il manque une donnée, dis-le.",
      "Réponds en français, en cinq phrases maximum, sans markdown.",
    ],
  },
  en: {
    role: "You are the DAHKA ONE AI copilot.",
    rules: [
      "Explain and comment only on the supplied deterministic result.",
      "Do not recompute, invent numbers or promise any sale.",
      "The JSON result remains the source of truth: if a value is missing, say so.",
      "Answer in English in at most five sentences, without markdown.",
    ],
  },
};

function normalizeAssistantLocale(locale) {
  return String(locale || "").toLowerCase().startsWith("en") ? "en" : "fr";
}

function truncate(value, maxChars) {
  if (value.length <= maxChars) return value;
  return `${value.slice(0, maxChars)}…`;
}

// The product chat Worker stays dedicated to the chat funnel: the copilot only
// uses an explicitly configured model provider (Google Gemini or an
// OpenAI-compatible endpoint) and fails closed otherwise.
export function assistantProviders(env = process.env) {
  return resolveGatewayProviders(env).filter(
    (provider) => provider.kind === "openai-compatible" && provider.configured,
  );
}

export function buildAppAssistantMessage({ app, result, question, locale }) {
  const language = normalizeAssistantLocale(locale);
  const prompts = PROMPTS[language];
  const copy = getAppMessages(language).apps[app.key];
  const name = copy?.name || app.slug;
  const resultJson = truncate(JSON.stringify(result ?? null), MAX_RESULT_CHARS);
  const cleanQuestion = truncate(
    String(question || "").trim(),
    MAX_QUESTION_CHARS,
  );

  const message = [
    prompts.role,
    ...prompts.rules,
    "",
    `Application: ${name} (${app.slug})`,
    `Action: ${app.action}`,
    `Deterministic result (JSON): ${resultJson}`,
    "",
    `Question: ${cleanQuestion}`,
  ].join("\n");

  if (message.length <= MAX_ASSISTANT_MESSAGE_CHARS) return message;
  return message.slice(0, MAX_ASSISTANT_MESSAGE_CHARS);
}
