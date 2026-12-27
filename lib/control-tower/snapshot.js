// Instantané daté du registre NEXUS (source de vérité externe au dépôt :
// nexus-registry/apps.json, resynchronisé le 2026-12-27). Aucun indicateur
// inventé : chaque compteur est recalculé depuis ces lignes par engine.js,
// et les tests verrouillent les totaux prouvés (102/32/62 sur 196).
// proven + absent + toVerify = 14 critères par application.
export const CONTROL_TOWER_SNAPSHOT = Object.freeze({
  date: "2026-12-27",
  provenRevenueEur: 0,
  apps: Object.freeze([
    { id: "commerce-guardian", name: "Commerce Guardian", status: "EN PRODUCTION", proven: 8, absent: 4, toVerify: 2, next: "first-sale" },
    { id: "nexus-repair-ai", name: "NEXUS REPAIR AI", status: "EN COURS", proven: 10, absent: 1, toVerify: 3, next: "quote" },
    { id: "nexus-business-ai", name: "NEXUS BUSINESS AI", status: "EN COURS", proven: 9, absent: 1, toVerify: 4, next: "quote" },
    { id: "proofflow", name: "PROOFFLOW", status: "EN COURS", proven: 8, absent: 1, toVerify: 5, next: "first-sale" },
    { id: "aura-automation-hub", name: "AURA AUTOMATION HUB", status: "EN COURS", proven: 9, absent: 2, toVerify: 3, next: "decision" },
    { id: "boalem-ai", name: "BOALEM AI", status: "EN COURS", proven: 8, absent: 2, toVerify: 4, next: "verify" },
    { id: "dreaming", name: "DREAMING", status: "EN COURS", proven: 6, absent: 2, toVerify: 6, next: "verify" },
    { id: "dahka-fin-log", name: "DAHKA FIN-LOG", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal" },
    { id: "innovatepro", name: "INNOVATEPRO", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal" },
    { id: "projectflow", name: "PROJECTFLOW", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal" },
    { id: "dzirigpt-infinity", name: "DZIRIGPT INFINITY", status: "EN COURS", proven: 4, absent: 2, toVerify: 8, next: "decision" },
    { id: "dahka-os", name: "DAHKA OS", status: "EN COURS", proven: 4, absent: 4, toVerify: 6, next: "internal" },
    { id: "nexus-control-tower", name: "NEXUS CONTROL TOWER", status: "EN COURS", proven: 9, absent: 1, toVerify: 4, next: "verify" },
    { id: "clic-dino", name: "CLIC DINO", status: "BLOQUÉ", proven: 0, absent: 3, toVerify: 11, next: "blocked" },
  ]),
});

const COPY = {
  fr: {
    title: "Registre prouvé — instantané du 27/12/2026",
    lead: "14 applications : 1 en production, 12 en cours, 1 bloquée assumée. Critères prouvés 102, absents 32, à vérifier 62, sur 196. Revenus prouvés : 0,00 €. Instantané daté, pas des données en direct.",
    proven: "critères prouvés",
    next: {
      "first-sale": "Première vente à prouver",
      quote: "Premier devis à obtenir",
      decision: "Décision du propriétaire requise",
      verify: "Preuves à compléter",
      internal: "Fonction interne du socle",
      blocked: "Bloqué assumé, aucune dépense sans décision",
    },
    status: { "EN PRODUCTION": "EN PRODUCTION", "EN COURS": "EN COURS", "BLOQUÉ": "BLOQUÉ" },
  },
  en: {
    title: "Proven registry — snapshot of 2026-12-27",
    lead: "14 applications: 1 in production, 12 in progress, 1 blocked by decision. Proven criteria 102, absent 32, to verify 62, out of 196. Proven revenue: €0.00. Dated snapshot, not live data.",
    proven: "proven criteria",
    next: {
      "first-sale": "First sale still to prove",
      quote: "First quote still to win",
      decision: "Owner decision required",
      verify: "Evidence still to complete",
      internal: "Internal platform function",
      blocked: "Blocked by decision, no spend without a new decision",
    },
    status: { "EN PRODUCTION": "IN PRODUCTION", "EN COURS": "IN PROGRESS", "BLOQUÉ": "BLOCKED" },
  },
  ar: {
    title: "السجل المثبت — لقطة 27/12/2026",
    lead: "14 تطبيقًا: واحد في الإنتاج، و12 قيد التطوير، وواحد متوقف بقرار. المعايير المثبتة 102، والغائبة 32، والتي تحتاج تحققًا 62، من أصل 196. الدخل المثبت: 0,00 €. لقطة مؤرخة، وليست بيانات مباشرة.",
    proven: "معيارًا مثبتًا",
    next: {
      "first-sale": "أول عملية بيع يجب إثباتها",
      quote: "أول عرض سعر يجب الحصول عليه",
      decision: "يلزم قرار المالك",
      verify: "أدلة يجب إكمالها",
      internal: "وظيفة داخلية للمنصة",
      blocked: "متوقف بقرار، دون إنفاق دون قرار جديد",
    },
    status: { "EN PRODUCTION": "في الإنتاج", "EN COURS": "قيد التطوير", "BLOQUÉ": "متوقف" },
  },
};

export function controlTowerCopy(locale) {
  return COPY[locale] || COPY[locale === "dz" ? "ar" : "fr"];
}
