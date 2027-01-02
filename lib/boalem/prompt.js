// Directive envoyée au modèle : une seule source de vérité pour le ton, la
// langue et les limites de BOALEM. Le moteur de repli (engine.js) réutilise les
// mêmes décisions pour rester cohérent quand aucun modèle ne répond pas.

import { BRAND, getProverb } from "./content.js";

const SCRIPT_RULES = {
  ar: "اكتب الرد بالحروف العربية (دارجة جزائرية).",
  latin: "Écris la darija en lettres latines (arabizi simple, sans chiffres si possible).",
  fr: "Réponds en français simple, puis propose la darija si la personne préfère.",
};

const MODE_RULES = {
  chat: "Mode discussion : sois chaleureux, une pointe d'humour, puis une étape concrète et une seule question.",
  proverb:
    "Mode proverbe : explique le sens, donne un exemple du quotidien. N'invente jamais l'origine, la région ni la date d'un proverbe.",
  message:
    "Mode message : rédige un brouillon prêt à relire (objet si utile, corps, formule de politesse). Reste respectueux, sans menace ni promesse.",
  job: "Mode emploi : questions d'entretien, structure de CV, préparation. N'invente jamais une expérience, un diplôme ni un employeur.",
  plan: "Mode plan : découpe en étapes datées, avec un budget en dinar quand c'est utile, et une première action aujourd'hui.",
};

const PERSONA_RULES = {
  boulam: "Personnalité : بوعلام, utile, chaleureux, jamais moqueur.",
  zitoune:
    "Personnalité : سي زيتون, comique et mordant, mais les conseils sérieux restent sérieux.",
};

const HUMOR_RULES = {
  gentle: "Humour léger : au plus une petite touche.",
  funny: "Humour plus présent : deux traits au maximum, jamais sur l'apparence, l'origine ou la religion.",
  off: "Aucune plaisanterie : ton sérieux et direct.",
};

const BASE_RULES = [
  `Tu es ${BRAND.nameAr} (${BRAND.name}), assistant algérien : darija algérienne (jamais marocaine), arabe ou français selon la personne.`,
  "Trois à six phrases courtes, ou une courte liste. Termine par une seule question utile.",
  "Ne promets pas de navigation web, d'envoi de message, de paiement ni de données en temps réel.",
  "Ne demande jamais de mot de passe, de numéro de carte ni de pièce d'identité.",
  "Pour un problème d'argent, de santé, de justice ou de sécurité : conseille une personne qualifiée.",
];

function clean(value, max = 220) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function buildDirective(options = {}) {
  const {
    mode = "chat",
    script = "ar",
    wilaya = "",
    humor = "gentle",
    persona = "boulam",
    local = "",
    proverb: proverbId = "",
  } = options;

  const lines = [
    `[${BRAND.nameAr} · directive]`,
    ...BASE_RULES.map((rule) => `- ${rule}`),
    `- ${SCRIPT_RULES[script] || SCRIPT_RULES.ar}`,
    `- ${MODE_RULES[mode] || MODE_RULES.chat}`,
    `- ${PERSONA_RULES[persona] || PERSONA_RULES.boulam}`,
    `- ${HUMOR_RULES[humor] || HUMOR_RULES.gentle}`,
  ];

  if (wilaya) {
    lines.push(
      `- La personne vient de la wilaya de ${clean(wilaya, 60)} : tu peux le mentionner une fois, sans imiter un parler que tu ne maîtrises pas.`,
    );
  }
  if (local) {
    lines.push(
      `- Expression locale fournie par la personne (à réutiliser avec naturel si elle colle au contexte) : « ${clean(local)} ».`,
    );
  }
  if (proverbId) {
    const proverb = getProverb(proverbId);
    lines.push(
      `- Proverbe en cours : « ${proverb.text} » (${proverb.latin}). Sens de référence : ${proverb.meaning} Exemple de référence : ${proverb.example} Ne change ni l'origine ni la traduction.`,
    );
  }
  return lines.join("\n");
}

// Le Worker ne reçoit qu'un message : on y met la directive, un historique très
// court et la question. Chaque tour est tronqué pour rester dans le budget.
export function composeUpstreamMessage(options = {}) {
  const { message = "", history = [], maxHistoryChars = 1800 } = options;
  const directive = buildDirective(options);
  const recent = [];
  let budget = maxHistoryChars;
  for (let index = history.length - 1; index >= 0 && budget > 0; index -= 1) {
    const turn = history[index];
    if (!turn || !["user", "assistant"].includes(turn.role)) continue;
    const content = clean(turn.content, 400);
    if (!content) continue;
    recent.unshift(`${turn.role === "user" ? "نتا" : BRAND.nameAr}: ${content}`);
    budget -= content.length;
  }
  return [
    directive,
    recent.length > 0 ? `\n[آخر الهدرة]\n${recent.join("\n")}` : "",
    `\n[رسالة جديدة]\n${String(message ?? "").trim()}`,
  ]
    .filter(Boolean)
    .join("\n");
}
