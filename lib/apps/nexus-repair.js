import { asEnum, asNumber, asString, normalizeText } from "./validation.js";

const DEVICES = ["phone", "laptop", "tablet", "console", "other"];
const REPAIRS = ["none", "once", "twice"];
const URGENCIES = ["low", "normal", "high"];

const RULES = [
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

  const text = normalizeText(symptom);
  const matched = RULES.find((rule) =>
    rule.keywords.some((keyword) => text.includes(normalizeText(keyword))),
  );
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
    severity === "high" || ageMonths > 72 || priorRepair === "twice";

  return {
    device,
    probableCause: rule.cause,
    severity,
    steps: rule.steps,
    estimatedMinutes,
    escalate,
    warrantyRisk: ageMonths > 24,
    reasons,
    matched: Boolean(matched),
  };
}
