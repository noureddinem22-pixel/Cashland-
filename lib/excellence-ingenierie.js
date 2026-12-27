// EXCELLENCE D'INGÉNIERIE DAHKA — développement technique total
// comme les grandes plateformes, classé sur preuves datées.
// 12 principes : produit, mesure, qualité, sécurité,
// international, déploiement, fiabilité, performance,
// accessibilité, coûts, expérimentation, monétisation.
// Aucun principe déclaré prouvé sans preuve ; revenus 0,00 €.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const EXCELLENCE_PATH = "/excellence-ingenierie";
export const EXCELLENCE_ES_PATH = "/es/excelencia-ingenieria";
export const EXCELLENCE_PT_PATH = "/pt/excelencia-engenharia";

const principle = (id, status, owner, href = null) =>
  Object.freeze({ id, status, owner, href });

// 12 principes, statuts sur preuves du 27/12/2026.
export const EXCELLENCE_PRINCIPLES = Object.freeze([
  principle("product", "proven", "agent", "/commerce-guardian"),
  principle("measurement", "proven", "agent", "/flux-one-universe"),
  principle("quality", "proven", "agent", "/revue-experte-finale"),
  principle("security", "proven", "agent", "/ingenierie-totale"),
  principle("international", "proven", "agent", "/revenus-international"),
  principle("deployment", "proven", "agent", "/prompt-maitre"),
  principle("reliability", "prepared", "proof", "/nexus-control-tower"),
  principle("performance", "prepared", "agent", "/finition-totale"),
  principle("accessibility", "prepared", "agent", "/developpement-total-affiliation"),
  principle("costs", "prepared", "owner", "/developper-revenus"),
  principle("experimentation", "unknown", "proof"),
  principle("monetization", "blocked", "owner"),
]);

export function summarizeExcellence() {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, unknown: 0 };
  const byOwner = { agent: 0, owner: 0, proof: 0 };
  for (const entry of EXCELLENCE_PRINCIPLES) {
    byStatus[entry.status] += 1;
    byOwner[entry.owner] += 1;
  }
  const total = EXCELLENCE_PRINCIPLES.length;
  return {
    steps: total,
    byStatus,
    byOwner,
    linkedSteps: EXCELLENCE_PRINCIPLES.filter((entry) => entry.href).length,
    // Préparation calculée : prouvé 1, préparé 0,5, inconnu/bloqué 0.
    readinessPct:
      Math.round(((byStatus.proven + byStatus.prepared * 0.5) / total) * 1000) / 10,
    registryApps: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    checklistProven: 110,
    checklistAbsent: 35,
    checklistToVerify: 65,
    checklistTotal: 210,
    baselineTests: 1193,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
  };
}

// Prochaine porte déterministe : fiabilité datée d'abord, puis
// expérimentation, coûts, monétisation. Aucun signal ne
// déclenche envoi, facture, paiement, DNS ni déploiement
// sans autorisation.
export function nextExcellenceGate(signals = {}) {
  const order = [
    "reliability",
    "experimentation",
    "costs",
    "monetization",
    "performance",
    "accessibility",
  ];
  for (const id of order) {
    if (!signals[id]) {
      const entry = EXCELLENCE_PRINCIPLES.find((item) => item.id === id);
      return { step: id, status: entry.status, owner: entry.owner };
    }
  }
  return { step: null, status: null, owner: null };
}

const copy = (fields) => Object.freeze(fields);

export const EXCELLENCE_COPY = Object.freeze({
  fr: copy({
    metaTitle: "Excellence d'ingénierie DAHKA | DAHKA",
    metaDescription:
      "12 principes d'ingénierie : 6 prouvés, 4 préparés, 1 inconnu, 1 bloqué. 15 applications, revenus prouvés 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Développement technique total",
    title: "L'excellence d'ingénierie, principe par principe",
    lead: "Douze principes inspirés des grandes plateformes, classés sur preuves : 6 prouvés, 4 préparés, 1 inconnu (expérimentation), 1 bloqué (monétisation). Registre : 15 applications, 1 en production, 13 en cours, 1 bloquée, 0 terminée, 110 critères prouvés sur 210. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État d'excellence",
    stepsLabel: "principes",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    stepsTitle: "Les 12 principes",
    stepsBody:
      "Produit d'abord, mesure, qualité, sécurité, international et déploiement vérifié sont prouvés. Fiabilité, performance, accessibilité et coûts sont préparés. L'expérimentation reste inconnue et la monétisation bloquée par le statut de facturation et la première vente, sans lien ni promesse.",
    gateTitle: "La porte suivante",
    gateBody:
      "Prouver une semaine de monitoring datée et un staging réel, puis trancher le statut de facturation avant tout encaissement. Aucune modification de production sans autorisation, aucun revenu promis.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaUniverse: "Index des applications",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "S'inspirer des grandes plateformes ne fait pas de DAHKA l'une d'elles : la chaîne technique avance, la chaîne commerciale attend sa première preuve, 0,00 € de revenus prouvés. La préparation calculée n'est ni une valorisation ni une promesse de vente.",
    footerNote: "Principes classés sur preuves datées, sans doublon.",
    backHome: "Accueil",
    statuses: {
      proven: "PROUVÉ",
      prepared: "PRÉPARÉ",
      blocked: "BLOQUÉ",
      unknown: "INCONNU",
    },
    steps: {
      product: "Produit d'abord",
      measurement: "Mesure avant opinion",
      quality: "Qualité et tests",
      security: "Sécurité par défaut",
      international: "International 5 langues",
      deployment: "Déploiement vérifié",
      reliability: "Fiabilité et monitoring",
      performance: "Performance mobile",
      accessibility: "Accessibilité",
      costs: "Coûts maîtrisés",
      experimentation: "Expérimentation",
      monetization: "Monétisation",
    },
  }),
  en: copy({
    metaTitle: "DAHKA engineering excellence | DAHKA",
    metaDescription:
      "12 engineering principles: 6 proven, 4 prepared, 1 unknown, 1 blocked. 15 applications, proven revenue €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Total technical development",
    title: "Engineering excellence, principle by principle",
    lead: "Twelve principles inspired by large platforms, classified on evidence: 6 proven, 4 prepared, 1 unknown (experimentation), 1 blocked (monetization). Registry: 15 applications, 1 in production, 13 in progress, 1 blocked, 0 finished, 110 proven criteria out of 210. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Excellence state",
    stepsLabel: "principles",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    stepsTitle: "The 12 principles",
    stepsBody:
      "Product first, measurement, quality, security, international and verified deployment are proven. Reliability, performance, accessibility and costs are prepared. Experimentation remains unknown and monetization blocked by billing status and the first sale, with no link and no promise.",
    gateTitle: "The next gate",
    gateBody:
      "Prove a dated week of monitoring and a real staging environment, then settle the billing status before any collection. No production change without authorization, no revenue promised.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaUniverse: "Application index",
    honestTitle: "What honestly remains",
    honestBody:
      "Being inspired by large platforms does not make DAHKA one of them: the technical chain moves forward, the commercial chain awaits its first proof, €0.00 proven revenue. Computed readiness is neither a valuation nor a sales promise.",
    footerNote: "Principles classified on dated evidence, without duplication.",
    backHome: "Home",
    statuses: {
      proven: "PROVEN",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      product: "Product first",
      measurement: "Measure before opinion",
      quality: "Quality and tests",
      security: "Security by default",
      international: "International, 5 languages",
      deployment: "Verified deployment",
      reliability: "Reliability and monitoring",
      performance: "Mobile performance",
      accessibility: "Accessibility",
      costs: "Controlled costs",
      experimentation: "Experimentation",
      monetization: "Monetization",
    },
  }),
  ar: copy({
    metaTitle: "تميّز هندسة DAHKA | DAHKA",
    metaDescription:
      "12 مبدأ هندسيًا: 6 مثبتة، 4 مُعدّة، 1 غير معروف، 1 محظور. 15 تطبيقًا، إيرادات مثبتة 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · تطوير تقني شامل",
    title: "التميّز الهندسي، مبدأً بعد مبدأ",
    lead: "اثنا عشر مبدأً مستوحى من المنصات الكبرى، مصنّفة بالأدلة: 6 مثبتة، 4 مُعدّة، 1 غير معروف (التجريب)، 1 محظور (تحقيق الدخل). السجل: 15 تطبيقًا، 1 في الإنتاج، 13 قيد التطوير، 1 محظور، 0 منتهٍ، 110 معايير مثبتة من 210. الإيرادات المثبتة: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التميّز",
    stepsLabel: "مبدأً",
    readinessLabel: "جاهزية محسوبة",
    revenueLabel: "إيرادات مثبتة",
    stepsTitle: "المبادئ الاثنا عشر",
    stepsBody:
      "المنتج أولًا والقياس والجودة والأمن والدولية والنشر المتحقق منه مثبتة. الموثوقية والأداء وإمكانية الوصول والتكاليف مُعدّة. يبقى التجريب غير معروف وتحقيق الدخل محظورًا بوضع الفوترة وأول عملية بيع، دون رابط أو وعد.",
    gateTitle: "البوابة التالية",
    gateBody:
      "إثبات أسبوع مراقبة مؤرخ وبيئة staging حقيقية، ثم حسم وضع الفوترة قبل أي تحصيل. لا تغيير في الإنتاج دون إذن، ولا إيراد موعود.",
    ctaQuote: "طلب عرض سعر",
    ctaTest: "تجربة Commerce Guardian",
    ctaTower: "برج التحكم",
    ctaUniverse: "فهرس التطبيقات",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "الاستلهام من المنصات الكبرى لا يجعل DAHKA واحدة منها: السلسلة التقنية تتقدم، والسلسلة التجارية تنتظر أول دليل، 0,00 € إيرادات مثبتة. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا بالبيع.",
    footerNote: "مبادئ مصنّفة بأدلة مؤرخة، دون تكرار.",
    backHome: "الرئيسية",
    statuses: {
      proven: "مثبت",
      prepared: "مُعدّ",
      blocked: "محظور",
      unknown: "غير معروف",
    },
    steps: {
      product: "المنتج أولًا",
      measurement: "القياس قبل الرأي",
      quality: "الجودة والاختبارات",
      security: "الأمن افتراضيًا",
      international: "دولي، 5 لغات",
      deployment: "نشر متحقق منه",
      reliability: "الموثوقية والمراقبة",
      performance: "أداء الجوال",
      accessibility: "إمكانية الوصول",
      costs: "تكاليف مضبوطة",
      experimentation: "التجريب",
      monetization: "تحقيق الدخل",
    },
  }),
  es: copy({
    metaTitle: "Excelencia de ingeniería DAHKA | DAHKA",
    metaDescription:
      "12 principios de ingeniería: 6 probados, 4 preparados, 1 desconocido, 1 bloqueado. 15 aplicaciones, ingresos probados 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Desarrollo técnico total",
    title: "Excelencia de ingeniería, principio a principio",
    lead: "Doce principios inspirados en las grandes plataformas, clasificados con pruebas: 6 probados, 4 preparados, 1 desconocido (experimentación), 1 bloqueado (monetización). Registro: 15 aplicaciones, 1 en producción, 13 en curso, 1 bloqueada, 0 terminadas, 110 criterios probados de 210. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de excelencia",
    stepsLabel: "principios",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    stepsTitle: "Los 12 principios",
    stepsBody:
      "Producto primero, medición, calidad, seguridad, internacional y despliegue verificado están probados. Fiabilidad, rendimiento, accesibilidad y costes están preparados. La experimentación sigue desconocida y la monetización bloqueada por el estado de facturación y la primera venta, sin enlace ni promesa.",
    gateTitle: "La siguiente puerta",
    gateBody:
      "Probar una semana de monitoreo fechada y un staging real, luego resolver el estado de facturación antes de cualquier cobro. Sin cambios de producción sin autorización, sin ingresos prometidos.",
    ctaQuote: "Solicitar presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaUniverse: "Índice de aplicaciones",
    honestTitle: "Lo que queda honestamente",
    honestBody:
      "Inspirarse en las grandes plataformas no convierte a DAHKA en una de ellas: la cadena técnica avanza, la comercial espera su primera prueba, 0,00 € de ingresos probados. La preparación calculada no es una valoración ni una promesa de venta.",
    footerNote: "Principios clasificados con pruebas fechadas, sin duplicados.",
    backHome: "Inicio",
    statuses: {
      proven: "PROBADO",
      prepared: "PREPARADO",
      blocked: "BLOQUEADO",
      unknown: "DESCONOCIDO",
    },
    steps: {
      product: "Producto primero",
      measurement: "Medir antes de opinar",
      quality: "Calidad y pruebas",
      security: "Seguridad por defecto",
      international: "Internacional, 5 idiomas",
      deployment: "Despliegue verificado",
      reliability: "Fiabilidad y monitoreo",
      performance: "Rendimiento móvil",
      accessibility: "Accesibilidad",
      costs: "Costes controlados",
      experimentation: "Experimentación",
      monetization: "Monetización",
    },
  }),
  pt: copy({
    metaTitle: "Excelência de engenharia DAHKA | DAHKA",
    metaDescription:
      "12 princípios de engenharia: 6 provados, 4 preparados, 1 desconhecido, 1 bloqueado. 15 aplicações, receitas provadas 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Desenvolvimento técnico total",
    title: "Excelência de engenharia, princípio a princípio",
    lead: "Doze princípios inspirados nas grandes plataformas, classificados com provas: 6 provados, 4 preparados, 1 desconhecido (experimentação), 1 bloqueado (monetização). Registo: 15 aplicações, 1 em produção, 13 em curso, 1 bloqueada, 0 terminadas, 110 critérios provados de 210. Receitas provadas: 0,00 €, 0 vendas.",
    summaryTitle: "Estado de excelência",
    stepsLabel: "princípios",
    readinessLabel: "preparação calculada",
    revenueLabel: "receitas provadas",
    stepsTitle: "Os 12 princípios",
    stepsBody:
      "Produto primeiro, medição, qualidade, segurança, internacional e implantação verificada estão provados. Fiabilidade, desempenho, acessibilidade e custos estão preparados. A experimentação continua desconhecida e a monetização bloqueada pelo estado de faturação e pela primeira venda, sem ligação nem promessa.",
    gateTitle: "A próxima porta",
    gateBody:
      "Provar uma semana de monitorização datada e um staging real, depois resolver o estado de faturação antes de qualquer cobrança. Sem alterações de produção sem autorização, sem receitas prometidas.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaUniverse: "Índice de aplicações",
    honestTitle: "O que resta honestamente",
    honestBody:
      "Inspirar-se nas grandes plataformas não faz da DAHKA uma delas: a cadeia técnica avança, a comercial espera a primeira prova, 0,00 € de receitas provadas. A preparação calculada não é uma avaliação nem uma promessa de venda.",
    footerNote: "Princípios classificados com provas datadas, sem duplicados.",
    backHome: "Início",
    statuses: {
      proven: "PROVADO",
      prepared: "PREPARADO",
      blocked: "BLOQUEADO",
      unknown: "DESCONHECIDO",
    },
    steps: {
      product: "Produto primeiro",
      measurement: "Medir antes de opinar",
      quality: "Qualidade e testes",
      security: "Segurança por defeito",
      international: "Internacional, 5 línguas",
      deployment: "Implantação verificada",
      reliability: "Fiabilidade e monitorização",
      performance: "Desempenho móvel",
      accessibility: "Acessibilidade",
      costs: "Custos controlados",
      experimentation: "Experimentação",
      monetization: "Monetização",
    },
  }),
});

export function getExcellenceCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return EXCELLENCE_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return EXCELLENCE_COPY.ar;
  return EXCELLENCE_COPY.fr;
}
