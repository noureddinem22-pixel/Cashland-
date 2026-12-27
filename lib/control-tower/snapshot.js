// Instantané daté du registre NEXUS (source de vérité externe au dépôt :
// nexus-registry/apps.json, resynchronisé le 2026-12-27). Aucun indicateur
// inventé : chaque compteur est recalculé depuis ces lignes par engine.js,
// et les tests verrouillent les totaux prouvés (110/35/65 sur 210).
// proven + absent + toVerify = 14 critères par application.
export const CONTROL_TOWER_SNAPSHOT = Object.freeze({
  date: "2026-12-27",
  provenRevenueEur: 0,
  apps: Object.freeze([
    { id: "commerce-guardian", name: "Commerce Guardian", status: "EN PRODUCTION", proven: 8, absent: 4, toVerify: 2, next: "first-sale", branch: "business" , path: "/commerce-guardian" },
    { id: "nexus-repair-ai", name: "NEXUS REPAIR AI", status: "EN COURS", proven: 10, absent: 1, toVerify: 3, next: "quote", branch: "nexus" , path: "/nexus-repair-ai" },
    { id: "nexus-business-ai", name: "NEXUS BUSINESS AI", status: "EN COURS", proven: 9, absent: 1, toVerify: 4, next: "quote", branch: "nexus" , path: "/nexus-business-ai" },
    { id: "proofflow", name: "PROOFFLOW", status: "EN COURS", proven: 8, absent: 1, toVerify: 5, next: "first-sale", branch: "business" , path: "/proofflow" },
    { id: "trust-passport", name: "DAHKA TRUST PASSPORT", status: "EN COURS", proven: 8, absent: 3, toVerify: 3, next: "first-sale", branch: "business" , path: "/trust-passport" },
    { id: "aura-automation-hub", name: "AURA AUTOMATION HUB", status: "EN COURS", proven: 9, absent: 2, toVerify: 3, next: "decision", branch: "aura" , path: "/aura-automation-hub" },
    { id: "boalem-ai", name: "BOALEM AI", status: "EN COURS", proven: 8, absent: 2, toVerify: 4, next: "verify", branch: "ai" , path: "/boalem-ai" },
    { id: "dreaming", name: "DREAMING", status: "EN COURS", proven: 6, absent: 2, toVerify: 6, next: "verify", branch: "business" , path: "/dreaming" },
    { id: "dahka-fin-log", name: "DAHKA FIN-LOG", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal", branch: "platform" , path: "/dahka-fin-log" },
    { id: "innovatepro", name: "INNOVATEPRO", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal", branch: "business" , path: "/innovatepro" },
    { id: "projectflow", name: "PROJECTFLOW", status: "EN COURS", proven: 9, absent: 3, toVerify: 2, next: "internal", branch: "business" , path: "/projectflow" },
    { id: "dzirigpt-infinity", name: "DZIRIGPT INFINITY", status: "EN COURS", proven: 4, absent: 2, toVerify: 8, next: "decision", branch: "ai" , path: "/dzirigpt-infinity" },
    { id: "dahka-os", name: "DAHKA OS", status: "EN COURS", proven: 4, absent: 4, toVerify: 6, next: "internal", branch: "platform" , path: "/dahka-os" },
    { id: "nexus-control-tower", name: "NEXUS CONTROL TOWER", status: "EN COURS", proven: 9, absent: 1, toVerify: 4, next: "verify", branch: "nexus" , path: "/nexus-control-tower" },
    { id: "clic-dino", name: "CLIC DINO", status: "BLOQUÉ", proven: 0, absent: 3, toVerify: 11, next: "blocked", branch: "business" , path: null },
  ]),
});

const COPY = {
  fr: {
    title: "Registre prouvé — instantané du 27/12/2026",
    lead: "15 applications : 1 en production, 13 en cours, 1 bloquée assumée. Critères prouvés 110, absents 35, à vérifier 65, sur 210. Revenus prouvés : 0,00 €. Instantané daté, pas des données en direct.",
    proven: "critères prouvés",
    functional: "Test de bon fonctionnement par application",
    functionalNote: "Chaque application non bloquée a une route publique à tester en production (HTTP 200 attendu) ; CLIC DINO gelée n'a aucune route testable. Le plan est déterministe, le résultat daté est consigné dans le rapport.",
    organisation: "Organisation totale — branches du groupe et file de réparation",
    branch: { nexus: "NEXUS — intelligence et orchestration", platform: "DAHKA PLATFORM — infrastructure et services", ai: "AI ECOSYSTEM — intelligence artificielle", aura: "AURA ECOSYSTEM — automatisation et finance", business: "BUSINESS ECOSYSTEM — produits commerciaux" },
    owner: { agent: "action agent", owner: "décision propriétaire", market: "preuve marché à obtenir" },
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
    lead: "15 applications: 1 in production, 13 in progress, 1 blocked by decision. Proven criteria 110, absent 35, to verify 65, out of 210. Proven revenue: €0.00. Dated snapshot, not live data.",
    proven: "proven criteria",
    functional: "Functional test per application",
    functionalNote: "Every non-blocked application has a public route to test in production (HTTP 200 expected); frozen CLIC DINO has no testable route. The plan is deterministic, the dated result is recorded in the report.",
    organisation: "Total organisation — group branches and repair queue",
    branch: { nexus: "NEXUS — intelligence and orchestration", platform: "DAHKA PLATFORM — infrastructure and services", ai: "AI ECOSYSTEM — artificial intelligence", aura: "AURA ECOSYSTEM — automation and finance", business: "BUSINESS ECOSYSTEM — commercial products" },
    owner: { agent: "agent action", owner: "owner decision", market: "market evidence to win" },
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
    lead: "15 تطبيقًا: واحد في الإنتاج، و13 قيد التطوير، وواحد متوقف بقرار. المعايير المثبتة 110، والغائبة 35، والتي تحتاج تحققًا 65، من أصل 210. الدخل المثبت: 0,00 €. لقطة مؤرخة، وليست بيانات مباشرة.",
    proven: "معيارًا مثبتًا",
    functional: "اختبار الأداء لكل تطبيق",
    functionalNote: "لكل تطبيق غير متوقف مسار عام لاختباره في الإنتاج (HTTP 200 متوقع)؛ CLIC DINO المتوقف ليس له مسار قابل للاختبار. الخطة حتمية والنتيجة المؤرخة مسجلة في التقرير.",
    organisation: "التنظيم الكامل — فروع المجموعة وقائمة الإصلاح",
    branch: { nexus: "NEXUS — الذكاء والتنسيق", platform: "DAHKA PLATFORM — البنية التحتية والخدمات", ai: "AI ECOSYSTEM — الذكاء الاصطناعي", aura: "AURA ECOSYSTEM — الأتمتة والمالية", business: "BUSINESS ECOSYSTEM — المنتجات التجارية" },
    owner: { agent: "إجراء الوكيل", owner: "قرار المالك", market: "دليل سوق يجب الحصول عليه" },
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
