// FULL DEVELOPMENT — DAHKA ONE UNIVERSE sur preuves datées du
// 27/12/2026 : 15 applications au registre (1 en production, 13 en
// cours, 1 bloquée), revenus prouvés 0,00 €, 0 vente. Les 13
// règles obligatoires de la mission classées sur preuves, rapport
// par projet réutilisé sans doublon. Aucune application déclarée
// terminée sans tests et preuves.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";
import { DEV_PROJECTS } from "./developpement-integral.js";

export const FULLDEV_PATH = "/full-development";
export const FULLDEV_ES_PATH = "/es/desarrollo-completo";
export const FULLDEV_PT_PATH = "/pt/desenvolvimento-completo";

const rule = (id, status, path) => Object.freeze({ id, status, path });

// Les 13 règles obligatoires, statuts sur preuves uniquement.
export const FULLDEV_RULES = Object.freeze([
  rule("inventory", "confirmed", "/nexus-control-tower"),
  rule("existing", "confirmed", "/dahka-one-universe"),
  rule("sources", "prepared", "/centre-unifie"),
  rule("incomplete", "confirmed", "/developpement-integral"),
  rule("backup", "confirmed", "/audit-finalisation"),
  rule("branchPerProject", "prepared", "/developpement-integral"),
  rule("fixErrors", "confirmed", "/audit-finalisation"),
  rule("missingFeatures", "prepared", "/plateforme-one-universe"),
  rule("tests", "confirmed", "/finition-experte"),
  rule("security", "confirmed", "/ingenierie-globale"),
  rule("document", "confirmed", "/organisation-totale"),
  rule("prepareDeploy", "prepared", "/systemes-mise-en-oeuvre"),
  rule("verifyProof", "confirmed", "/schema-architecture"),
]);

export const FULLDEV_PROJECTS = DEV_PROJECTS;

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function fullDevReadiness(list = FULLDEV_RULES) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum +
      (entry.status === "confirmed"
        ? 1
        : entry.status === "prepared"
          ? 0.5
          : entry.status === "toVerify"
            ? 0.25
            : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeFullDev() {
  return {
    rules: FULLDEV_RULES.length,
    byStatus: countByStatus(FULLDEV_RULES),
    readinessPct: fullDevReadiness(),
    projects: FULLDEV_PROJECTS.length,
    projectsByStatus: countByStatus(FULLDEV_PROJECTS),
    checklistProven: FULLDEV_PROJECTS.reduce((sum, e) => sum + e.checklist, 0),
    checklistTotal: FULLDEV_PROJECTS.length * 14,
    linkedProjects: FULLDEV_PROJECTS.filter((e) => e.path).length,
    applications: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstReply", passed: false, owner: "market" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "monitoringWeek", passed: false, owner: "proof" },
      { id: "workflowsPermission", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés ; aucun signal
// ne déclenche envoi, facture, paiement ou déploiement.
export function nextFullDevAction(signals = {}) {
  if (!signals.billingSettled) {
    return { ruleId: "missingFeatures", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { ruleId: "verifyProof", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { ruleId: "tests", gate: "monitoringWeek", owner: "proof" };
  }
  if (!signals.workflowsPermission) {
    return { ruleId: "branchPerProject", gate: "workflowsPermission", owner: "owner" };
  }
  return { ruleId: "missingFeatures", gate: null, owner: "agent" };
}

const ruleNames = (names) =>
  Object.fromEntries(FULLDEV_RULES.map((entry, index) => [entry.id, names[index]]));

export const FULLDEV_COPY = Object.freeze({
  fr: {
    metaTitle: "FULL DEVELOPMENT — développement complet | DAHKA",
    metaDescription: "Développement complet DAHKA ONE UNIVERSE : 13 règles obligatoires et rapport par projet, sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "FULL DEVELOPMENT — développement complet sur preuves",
    lead: "Équipe complète : architecture, DevOps, full stack, IA, cybersécurité, cloud, SaaS, automatisation, monétisation internationale, QA. Treize règles obligatoires classées sur preuves et rapport technique pour les 15 projets. Revenus prouvés : 0,00 €, 0 vente, 0 application déclarée terminée.",
    summaryTitle: "État du développement complet",
    rulesLabel: "règles", projectsLabel: "projets", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmées", preparedLabel: "préparées", toVerifyLabel: "à vérifier", blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés", checklistLabel: "checklist prouvée",
    rulesTitle: "Les 13 règles obligatoires",
    projectsTitle: "Rapport technique par projet",
    projectsBody: "Chaque projet garde son statut, sa checklist prouvée sur 14, sa prochaine porte et ses revenus réellement constatés : 0,00 € partout. CLIC DINO reste bloqué par le gel assumé, sans lien.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Trancher le statut de facturation, obtenir la première réponse puis la première vente dès les lots du 28 décembre, prouver une semaine de monitoring, accorder la permission Workflows et décider du sort de CLIC DINO.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaSchema: "Schéma d'architecture",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Finaliser sans perdre les travaux ne veut pas dire terminé : 0,00 € de revenus prouvés, 0 vente, 0 client payant. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Développement complet classé sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    ruleNames: ruleNames(["Inventorier projets et dépôts", "Identifier les applications existantes", "Récupérer les codes sources", "Identifier les projets incomplets", "Sauvegarder avant modification", "Branche indépendante par projet", "Corriger les erreurs techniques", "Développer les fonctionnalités manquantes", "Ajouter les tests automatisés", "Vérifier la sécurité", "Documenter les modifications", "Préparer les déploiements", "Vérifier chaque résultat avec preuves"]),
  },
  en: {
    metaTitle: "FULL DEVELOPMENT — complete development | DAHKA",
    metaDescription: "Complete DAHKA ONE UNIVERSE development: 13 mandatory rules and per-project report, on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "FULL DEVELOPMENT — complete development on evidence",
    lead: "Complete team: architecture, DevOps, full stack, AI, cybersecurity, cloud, SaaS, automation, international monetization, QA. Thirteen mandatory rules classified on evidence and a technical report for all 15 projects. Proven revenue: €0.00, 0 sales, 0 apps declared finished.",
    summaryTitle: "Complete development state",
    rulesLabel: "rules", projectsLabel: "projects", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", toVerifyLabel: "to verify", blockedLabel: "blocked",
    revenueLabel: "proven revenue", checklistLabel: "proven checklist",
    rulesTitle: "The 13 mandatory rules",
    projectsTitle: "Technical report per project",
    projectsBody: "Each project keeps its status, proven checklist out of 14, next gate and actually observed revenue: €0.00 everywhere. CLIC DINO stays blocked by the accepted freeze, without a link.",
    gatesTitle: "Gates to pass",
    gatesBody: "Settle the billing status, get the first reply then the first sale from the 28 December batches, prove a monitoring week, grant the Workflows permission and decide CLIC DINO's fate.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaSchema: "Architecture diagram",
    honestTitle: "What honestly remains",
    honestBody: "Finalizing without losing work does not mean finished: €0.00 proven revenue, 0 sales, 0 paying customers. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Complete development classified on dated evidence, without deletion or overwrite.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    ruleNames: ruleNames(["Inventory projects and repositories", "Identify existing applications", "Recover source code", "Identify incomplete projects", "Back up before changes", "Independent branch per project", "Fix technical errors", "Build missing features", "Add automated tests", "Verify security", "Document changes", "Prepare deployments", "Verify every result with evidence"]),
  },
  ar: {
    metaTitle: "FULL DEVELOPMENT — تطوير كامل | DAHKA",
    metaDescription: "تطوير كامل DAHKA ONE UNIVERSE: 13 قاعدة إلزامية وتقرير لكل مشروع، على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "FULL DEVELOPMENT — تطوير كامل على الأدلة",
    lead: "فريق كامل: هندسة، DevOps، تطوير شامل، ذكاء اصطناعي، أمن سيبراني، سحابة، SaaS، أتمتة، تحقيق دخل دولي، جودة. ثلاث عشرة قاعدة إلزامية مصنفة على الأدلة وتقرير تقني للمشاريع الخمسة عشر. الدخل المثبت: 0,00 €، 0 مبيعات، 0 تطبيقات تعلن منتهية.",
    summaryTitle: "حالة التطوير الكامل",
    rulesLabel: "قاعدة", projectsLabel: "مشروعًا", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", toVerifyLabel: "للتحقق", blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت", checklistLabel: "قائمة مثبتة",
    rulesTitle: "القواعد الإلزامية الثلاث عشرة",
    projectsTitle: "تقرير تقني لكل مشروع",
    projectsBody: "كل مشروع يحتفظ بحالته وقائمته المثبتة من 14 وبوابته التالية ودخله المرصود فعلًا: 0,00 € في كل مكان. CLIC DINO يبقى محجوبًا بالتجميد المقبول، دون رابط.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، الحصول على أول رد ثم أول عملية بيع من دفعات 28 ديسمبر، إثبات أسبوع مراقبة، منح إذن Workflows وحسم مصير CLIC DINO.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaSchema: "مخطط الهندسة",
    honestTitle: "ما يبقى بصدق",
    honestBody: "الإنهاء دون فقدان الأعمال لا يعني الانتهاء: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "تطوير كامل مصنف على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    ruleNames: ruleNames(["جرد المشاريع والمستودعات", "تحديد التطبيقات الموجودة", "استرجاع الشيفرات المصدرية", "تحديد المشاريع غير المكتملة", "النسخ الاحتياطي قبل التعديل", "فرع مستقل لكل مشروع", "إصلاح الأخطاء التقنية", "تطوير الوظائف المفقودة", "إضافة الاختبارات الآلية", "التحقق من الأمن", "توثيق التعديلات", "تحضير عمليات النشر", "التحقق من كل نتيجة بالأدلة"]),
  },
  es: {
    metaTitle: "FULL DEVELOPMENT — desarrollo completo | DAHKA",
    metaDescription: "Desarrollo completo DAHKA ONE UNIVERSE: 13 reglas obligatorias e informe por proyecto, sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "FULL DEVELOPMENT — desarrollo completo sobre pruebas",
    lead: "Equipo completo: arquitectura, DevOps, full stack, IA, ciberseguridad, nube, SaaS, automatización, monetización internacional, QA. Trece reglas obligatorias clasificadas sobre pruebas e informe técnico de los 15 proyectos. Ingresos probados: 0,00 €, 0 ventas, 0 aplicaciones declaradas terminadas.",
    summaryTitle: "Estado del desarrollo completo",
    rulesLabel: "reglas", projectsLabel: "proyectos", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados", checklistLabel: "lista probada",
    rulesTitle: "Las 13 reglas obligatorias",
    projectsTitle: "Informe técnico por proyecto",
    projectsBody: "Cada proyecto mantiene su estado, lista probada de 14, próxima puerta e ingresos realmente observados: 0,00 € en todas partes. CLIC DINO sigue bloqueado por la congelación aceptada, sin enlace.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Decidir el estado de facturación, lograr la primera respuesta y la primera venta desde los lotes del 28 de diciembre, probar una semana de monitoreo, conceder el permiso Workflows y decidir el destino de CLIC DINO.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaSchema: "Esquema de arquitectura",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Finalizar sin perder el trabajo no significa terminado: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. La preparación calculada no es valoración ni promesa.",
    footerNote: "Desarrollo completo clasificado sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    ruleNames: ruleNames(["Inventariar proyectos y repositorios", "Identificar aplicaciones existentes", "Recuperar códigos fuente", "Identificar proyectos incompletos", "Respaldar antes de modificar", "Rama independiente por proyecto", "Corregir errores técnicos", "Desarrollar funciones faltantes", "Añadir pruebas automatizadas", "Verificar la seguridad", "Documentar modificaciones", "Preparar despliegues", "Verificar cada resultado con pruebas"]),
  },
  pt: {
    metaTitle: "FULL DEVELOPMENT — desenvolvimento completo | DAHKA",
    metaDescription: "Desenvolvimento completo DAHKA ONE UNIVERSE: 13 regras obrigatórias e relatório por projeto, sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "FULL DEVELOPMENT — desenvolvimento completo sobre provas",
    lead: "Equipa completa: arquitetura, DevOps, full stack, IA, cibersegurança, nuvem, SaaS, automação, monetização internacional, QA. Treze regras obrigatórias classificadas sobre provas e relatório técnico dos 15 projetos. Receita provada: 0,00 €, 0 vendas, 0 aplicações declaradas terminadas.",
    summaryTitle: "Estado do desenvolvimento completo",
    rulesLabel: "regras", projectsLabel: "projetos", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "receita provada", checklistLabel: "lista provada",
    rulesTitle: "As 13 regras obrigatórias",
    projectsTitle: "Relatório técnico por projeto",
    projectsBody: "Cada projeto mantém o seu estado, lista provada de 14, próxima porta e receita realmente observada: 0,00 € em todo o lado. CLIC DINO continua bloqueado pelo congelamento aceite, sem ligação.",
    gatesTitle: "Portas por passar",
    gatesBody: "Decidir o estado de faturação, conseguir a primeira resposta e a primeira venda desde os lotes de 28 de dezembro, provar uma semana de monitorização, conceder a permissão Workflows e decidir o destino de CLIC DINO.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaSchema: "Esquema de arquitetura",
    honestTitle: "O que honestamente resta",
    honestBody: "Finalizar sem perder o trabalho não significa terminado: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Desenvolvimento completo classificado sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    ruleNames: ruleNames(["Inventariar projetos e repositórios", "Identificar aplicações existentes", "Recuperar códigos-fonte", "Identificar projetos incompletos", "Guardar antes de modificar", "Ramo independente por projeto", "Corrigir erros técnicos", "Desenvolver funções em falta", "Adicionar testes automatizados", "Verificar a segurança", "Documentar modificações", "Preparar implementações", "Verificar cada resultado com provas"]),
  },
});

export function getFullDevCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return FULLDEV_COPY[locale];
  if (locale === "ar" || locale === "dz") return FULLDEV_COPY.ar;
  return FULLDEV_COPY.fr;
}
