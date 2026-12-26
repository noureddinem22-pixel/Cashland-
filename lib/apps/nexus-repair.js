import { asEnum, asNumber, asString, normalizeText } from "./validation.js";

const DEVICES = ["phone", "laptop", "tablet", "console", "other"];
const REPAIRS = ["none", "once", "twice"];
const URGENCIES = ["low", "normal", "high"];

const RULES = [
  {
    // Safety first: smoke, burning smell, sparks or a swollen battery must
    // never fall through to a medium "worn battery" triage.
    keywords: ["fumee", "brule", "etincelle", "gonflee", "gonfle", "smoke", "burning", "spark", "swollen"],
    cause: "Risque sécurité : batterie ou circuit endommagé",
    severity: "high",
    safety: true,
    steps: [
      "Éteindre l'appareil et le débrancher immédiatement",
      "Ne pas charger ni tenter de rallumer l'appareil",
      "Éloigner l'appareil des matières inflammables et contacter un atelier ou le constructeur",
    ],
  },
  {
    keywords: ["eau", "liquide", "water", "tombe dans", "renverse"],
    cause: "Dégât des eaux possible",
    severity: "high",
    safety: true,
    steps: [
      "Éteindre l'appareil et ne pas le brancher pour le tester",
      "Retirer la batterie si elle est amovible et sécher l'extérieur",
      "Faire inspecter l'appareil avant toute remise sous tension",
    ],
  },
  {
    keywords: ["ne s'allume", "ne demarre", "no power", "eteint", "dead", "ne repond"],
    cause: "Alimentation ou batterie défaillante",
    severity: "high",
    steps: [
      "Tester le chargeur et le câble sur une autre prise",
      "Vérifier la tension de la batterie",
      "Tenter un démarrage sur secteur sans batterie",
    ],
  },
  {
    keywords: ["ecran", "screen", "affichage", "display", "noir", "fissure"],
    cause: "Écran ou nappe d'affichage",
    severity: "medium",
    steps: [
      "Vérifier l'affichage sur un écran externe",
      "Inspecter la nappe et les connecteurs",
      "Comparer le coût de réparation au prix de l'appareil",
    ],
  },
  {
    keywords: ["chauffe", "overheat", "ventilateur", "bruit", "noise", "surchauffe"],
    cause: "Ventilation obstruée ou pâte thermique usée",
    severity: "high",
    steps: [
      "Nettoyer les grilles et le ventilateur",
      "Remplacer la pâte thermique",
      "Surveiller les températures après remontage",
    ],
  },
  {
    keywords: ["lent", "slow", "rame", "freeze", "bloque"],
    cause: "Stockage saturé ou mémoire insuffisante",
    severity: "low",
    steps: [
      "Libérer de l'espace disque",
      "Vérifier la santé du disque",
      "Tester la mémoire et les processus de démarrage",
    ],
  },
  {
    keywords: ["batterie", "battery", "autonomie", "charge"],
    cause: "Batterie usée",
    severity: "medium",
    steps: [
      "Mesurer la capacité réelle de la batterie",
      "Vérifier le cycle de charge",
      "Remplacer la batterie si la capacité est sous 70 %",
    ],
  },
];

function canonical(value) {
  return normalizeText(value).replace(/[’‘]/g, "'");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenMatches(token, keyword) {
  if (token === keyword) return true;
  if (keyword.length >= 5) return token.startsWith(keyword);
  return token === `${keyword}e` || token === `${keyword}s` || token === `${keyword}es`;
}

const RULE_MATCHERS = RULES.map((rule) => {
  const keywords = rule.keywords.map(canonical);
  return {
    rule,
    single: keywords.filter((keyword) => !/[\s']/.test(keyword)),
    phrases: keywords
      .filter((keyword) => /[\s']/.test(keyword))
      .map((keyword) => new RegExp(`\\b${escapeRegExp(keyword)}(s)?\\b`)),
  };
});

export function diagnose(input = {}) {
  const device = asEnum(input.device, DEVICES, { name: "device" });
  const symptom = asString(input.symptom, { name: "symptom", max: 1000 });
  const ageMonths = asNumber(input.ageMonths, {
    name: "ageMonths",
    min: 0,
    max: 240,
    required: false,
    fallback: 0,
    integer: true,
  });
  const priorRepair = asEnum(input.priorRepair, REPAIRS, {
    name: "priorRepair",
    fallback: "none",
  });
  const urgency = asEnum(input.urgency, URGENCIES, {
    name: "urgency",
    fallback: "normal",
  });

  const text = canonical(symptom);
  const tokens = text.split(/[^a-z0-9]+/).filter(Boolean);
  // Whole-token match (long keywords accept inflections) so "deadline" does not
  // trigger "dead" and "paramètre" does not trigger "rame".
  const matchedRules = RULE_MATCHERS.filter(
    (matcher) =>
      matcher.single.some((keyword) =>
        tokens.some((token) => tokenMatches(token, keyword)),
      ) || matcher.phrases.some((pattern) => pattern.test(text)),
  ).map((matcher) => matcher.rule);
  const severityOrder = { low: 1, medium: 2, high: 3 };
  const matched = [...matchedRules].sort(
    (a, b) => severityOrder[b.severity] - severityOrder[a.severity],
  )[0];
  const rule = matched || {
    cause: "Diagnostic matériel nécessaire",
    severity: "medium",
    steps: [
      "Reproduire la panne et noter les conditions",
      "Lancer un diagnostic constructeur",
      "Orienter vers un atelier si le défaut persiste",
    ],
  };

  const severityRank = { low: 1, medium: 2, high: 3 };
  let severity = rule.severity;
  const reasons = [];
  if (ageMonths > 60) {
    reasons.push("Appareil de plus de cinq ans");
    if (severity === "low") severity = "medium";
  }
  if (priorRepair === "twice") {
    reasons.push("Deux réparations ou plus");
    if (severity !== "high") severity = "high";
  }
  if (urgency === "high" && severityRank[severity] < 3) {
    severity = "high";
    reasons.push("Urgence client élevée");
  }

  const estimatedMinutes = severity === "high" ? 90 : severity === "medium" ? 45 : 20;
  const escalate =
    severity === "high" || ageMonths > 72 || priorRepair === "twice" || Boolean(rule.safety);

  return {
    device,
    probableCause: rule.cause,
    severity,
    steps: [...rule.steps],
    secondaryCauses: matchedRules
      .filter((candidate) => candidate !== rule)
      .map((candidate) => candidate.cause),
    safety: Boolean(rule.safety),
    estimatedMinutes,
    escalate,
    warrantyRisk: ageMonths > 24,
    reasons,
    matched: Boolean(matched),
  };
}
