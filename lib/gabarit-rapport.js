// Gabarit de rapport par projet DAHKA, fourni par le propriétaire le
// 27/12/2026 : 8 sections, statut final CONFIRMÉ / À VÉRIFIER /
// PRÉPARÉ / BLOQUÉ, production non autorisée sans accord. État
// prouvé : 15 applications, revenus 0,00 €, 0 vente. Le générateur
// remplit uniquement les faits prouvés ; le reste reste « à
// compléter », jamais inventé.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";
import { DEV_PROJECTS } from "./developpement-integral.js";

export const TEMPLATE_PATH = "/gabarit-rapport-projet";
export const TEMPLATE_ES_PATH = "/es/plantilla-informe-proyecto";
export const TEMPLATE_PT_PATH = "/pt/modelo-relatorio-projeto";

// En-tête du gabarit : 6 champs d'identification.
export const TEMPLATE_HEADER_FIELDS = Object.freeze([
  "project",
  "version",
  "repository",
  "branch",
  "initialCommit",
  "finalCommit",
]);

const section = (id, status, path, fields) =>
  Object.freeze({ id, status, path, fields: Object.freeze(fields) });

// Les 8 sections du gabarit, statuts sur preuves uniquement.
export const TEMPLATE_SECTIONS = Object.freeze([
  section("initialState", "confirmed", "/developpement-integral", [
    "filesIdentified",
    "workingFeatures",
    "errors",
    "blockers",
  ]),
  section("backup", "confirmed", "/audit-finalisation", [
    "branchCreated",
    "restorePoint",
    "historyPreserved",
  ]),
  section("repairs", "confirmed", "/audit-finalisation", [
    "filesFixed",
    "featuresBuilt",
    "dependencies",
    "security",
  ]),
  section("tests", "confirmed", "/finition-experte", [
    "compilation",
    "unitTests",
    "integrationTests",
    "apiTests",
    "securityTests",
  ]),
  section("monetization", "blocked", "/generer-fonds", [
    "businessModel",
    "commercialFeatures",
    "costs",
    "remainingConditions",
  ]),
  section("deployment", "prepared", "/systemes-mise-en-oeuvre", [
    "build",
    "staging",
    "checks",
    "production",
  ]),
  section("finalStatus", "confirmed", "/nexus-control-tower", [
    "confirmed",
    "toVerify",
    "prepared",
    "blocked",
  ]),
  section("nextActions", "prepared", "/centre-unifie", [
    "remainingTasks",
    "owner",
    "priority",
    "expectedProof",
  ]),
]);

export const TEMPLATE_PROJECTS = DEV_PROJECTS;

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function templateReadiness(list = TEMPLATE_SECTIONS) {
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

export function summarizeTemplate() {
  return {
    sections: TEMPLATE_SECTIONS.length,
    byStatus: countByStatus(TEMPLATE_SECTIONS),
    readinessPct: templateReadiness(),
    headerFields: TEMPLATE_HEADER_FIELDS.length,
    sectionFields: TEMPLATE_SECTIONS.reduce((sum, e) => sum + e.fields.length, 0),
    projects: TEMPLATE_PROJECTS.length,
    projectsByStatus: countByStatus(TEMPLATE_PROJECTS),
    checklistProven: TEMPLATE_PROJECTS.reduce((sum, e) => sum + e.checklist, 0),
    checklistTotal: TEMPLATE_PROJECTS.length * 14,
    linkedProjects: TEMPLATE_PROJECTS.filter((e) => e.path).length,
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

const STATUS_FR = {
  confirmed: "CONFIRMÉ",
  toVerify: "À VÉRIFIER",
  prepared: "PRÉPARÉ",
  blocked: "BLOQUÉ",
};

// Générateur déterministe : remplit le gabarit avec les seuls faits
// prouvés du projet ; tout champ non prouvé reste « à compléter ».
// Aucun envoi, aucun déploiement, aucune facture.
export function buildProjectReport(projectId, facts = {}) {
  const project = TEMPLATE_PROJECTS.find((e) => e.id === projectId);
  if (!project) return null;
  const todo = "à compléter";
  const value = (key) =>
    typeof facts[key] === "string" && facts[key].trim() ? facts[key].trim() : todo;
  return [
    `PROJET : ${project.name}`,
    `VERSION : ${value("version")}`,
    `DEPOT GITHUB : ${value("repository")}`,
    `BRANCHE : ${value("branch")}`,
    `COMMIT INITIAL : ${value("initialCommit")}`,
    `COMMIT FINAL : ${value("finalCommit")}`,
    "",
    "1. ETAT INITIAL",
    `- Fichiers identifiés : ${value("filesIdentified")}`,
    `- Fonctionnalités opérationnelles : ${project.path ?? "aucune page publique prouvée"}`,
    `- Erreurs : ${value("errors")}`,
    `- Blocages : ${project.status === "blocked" ? "gel assumé, décision propriétaire" : value("blockers")}`,
    "",
    "2. SAUVEGARDE",
    `- Branche créée : ${value("branch")}`,
    `- Point de restauration : ${value("restorePoint")}`,
    "- Historique préservé : oui, aucune suppression ni écrasement",
    "",
    "3. REPARATIONS",
    `- Fichiers corrigés : ${value("filesFixed")}`,
    `- Fonctionnalités développées : ${value("featuresBuilt")}`,
    `- Dépendances : ${value("dependencies")}`,
    `- Sécurité : ${value("security")}`,
    "",
    "4. TESTS",
    `- Compilation : ${value("compilation")}`,
    `- Tests unitaires : ${value("unitTests")}`,
    `- Tests intégration : ${value("integrationTests")}`,
    `- Tests API : ${value("apiTests")}`,
    `- Tests sécurité : ${value("securityTests")}`,
    `- Checklist prouvée : ${project.checklist}/14`,
    "",
    "5. MONETISATION",
    `- Modèle économique : ${value("businessModel")}`,
    `- Fonctionnalités commerciales : ${value("commercialFeatures")}`,
    `- Coûts : ${value("costs")}`,
    "- Revenus réellement constatés : 0,00 €",
    `- Conditions restantes : ${value("remainingConditions")}`,
    "",
    "6. DEPLOIEMENT",
    `- Build : ${value("build")}`,
    `- Staging : ${value("staging")}`,
    `- Vérifications : ${value("checks")}`,
    "- Production : non autorisée sans accord",
    "",
    `7. STATUT FINAL : ${STATUS_FR[project.status]}`,
    "",
    "8. PROCHAINES ACTIONS",
    `- Prochaine porte : ${project.nextGate}`,
    `- Responsable : ${value("owner")}`,
    `- Priorité : ${value("priority")}`,
    `- Preuve attendue : ${value("expectedProof")}`,
  ].join("\n");
}

// Prochaine action déterministe sur signaux déclarés.
export function nextTemplateAction(signals = {}) {
  if (!signals.billingSettled) {
    return { sectionId: "monetization", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { sectionId: "finalStatus", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { sectionId: "tests", gate: "monitoringWeek", owner: "proof" };
  }
  if (!signals.workflowsPermission) {
    return { sectionId: "backup", gate: "workflowsPermission", owner: "owner" };
  }
  return { sectionId: "nextActions", gate: null, owner: "agent" };
}

const sectionNames = (names) =>
  Object.fromEntries(TEMPLATE_SECTIONS.map((entry, index) => [entry.id, names[index]]));

export const TEMPLATE_COPY = Object.freeze({
  fr: {
    metaTitle: "Gabarit de rapport par projet | DAHKA",
    metaDescription: "Gabarit DAHKA en 8 sections : état initial, sauvegarde, réparations, tests, monétisation, déploiement, statut final, prochaines actions. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Gabarit de rapport par projet — 8 sections sur preuves",
    lead: "Chaque projet se rapporte dans le même gabarit : en-tête d'identification, état initial, sauvegarde, réparations, tests, monétisation, déploiement, statut final CONFIRMÉ / À VÉRIFIER / PRÉPARÉ / BLOQUÉ et prochaines actions. Production non autorisée sans accord. Revenus prouvés : 0,00 €, 0 vente, 0 application déclarée terminée.",
    summaryTitle: "État du gabarit",
    sectionsLabel: "sections", projectsLabel: "projets", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmées", preparedLabel: "préparées", toVerifyLabel: "à vérifier", blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés", checklistLabel: "checklist prouvée", fieldsLabel: "champs",
    sectionsTitle: "Les 8 sections du gabarit",
    projectsTitle: "Statut final par projet",
    projectsBody: "Chaque projet garde son statut final, sa checklist prouvée sur 14 et ses revenus réellement constatés : 0,00 € partout. CLIC DINO reste bloqué par le gel assumé, sans lien. Tout champ non prouvé du rapport reste « à compléter », jamais inventé.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Trancher le statut de facturation, obtenir la première réponse puis la première vente dès les lots du 28 décembre, prouver une semaine de monitoring, accorder la permission Workflows et décider du sort de CLIC DINO.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaFullDev: "Full development",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Un gabarit ne termine rien : 0,00 € de revenus prouvés, 0 vente, 0 client payant. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Gabarit classé sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    sectionNames: sectionNames(["État initial", "Sauvegarde", "Réparations", "Tests", "Monétisation", "Déploiement", "Statut final", "Prochaines actions"]),
  },
  en: {
    metaTitle: "Per-project report template | DAHKA",
    metaDescription: "DAHKA 8-section template: initial state, backup, repairs, tests, monetization, deployment, final status, next actions. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Per-project report template — 8 sections on evidence",
    lead: "Every project reports in the same template: identification header, initial state, backup, repairs, tests, monetization, deployment, final status CONFIRMED / TO VERIFY / PREPARED / BLOCKED and next actions. Production not authorized without agreement. Proven revenue: €0.00, 0 sales, 0 apps declared finished.",
    summaryTitle: "Template state",
    sectionsLabel: "sections", projectsLabel: "projects", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", toVerifyLabel: "to verify", blockedLabel: "blocked",
    revenueLabel: "proven revenue", checklistLabel: "proven checklist", fieldsLabel: "fields",
    sectionsTitle: "The 8 template sections",
    projectsTitle: "Final status per project",
    projectsBody: "Each project keeps its final status, proven checklist out of 14 and actually observed revenue: €0.00 everywhere. CLIC DINO stays blocked by the accepted freeze, without a link. Any unproven report field stays “to complete”, never invented.",
    gatesTitle: "Gates to pass",
    gatesBody: "Settle the billing status, get the first reply then the first sale from the 28 December batches, prove a monitoring week, grant the Workflows permission and decide CLIC DINO's fate.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaFullDev: "Full development",
    honestTitle: "What honestly remains",
    honestBody: "A template finishes nothing: €0.00 proven revenue, 0 sales, 0 paying customers. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Template classified on dated evidence, without deletion or overwrite.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    sectionNames: sectionNames(["Initial state", "Backup", "Repairs", "Tests", "Monetization", "Deployment", "Final status", "Next actions"]),
  },
  ar: {
    metaTitle: "قالب تقرير لكل مشروع | DAHKA",
    metaDescription: "قالب DAHKA من 8 أقسام: الحالة الأولية، النسخ الاحتياطي، الإصلاحات، الاختبارات، تحقيق الدخل، النشر، الحالة النهائية، الخطوات التالية. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "قالب تقرير لكل مشروع — 8 أقسام على الأدلة",
    lead: "كل مشروع يُبلَّغ في نفس القالب: ترويسة تعريف، حالة أولية، نسخ احتياطي، إصلاحات، اختبارات، تحقيق دخل، نشر، حالة نهائية مؤكد / للتحقق / محضر / محجوب وخطوات تالية. الإنتاج غير مسموح دون اتفاق. الدخل المثبت: 0,00 €، 0 مبيعات، 0 تطبيقات تعلن منتهية.",
    summaryTitle: "حالة القالب",
    sectionsLabel: "قسمًا", projectsLabel: "مشروعًا", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", toVerifyLabel: "للتحقق", blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت", checklistLabel: "قائمة مثبتة", fieldsLabel: "حقلًا",
    sectionsTitle: "أقسام القالب الثمانية",
    projectsTitle: "الحالة النهائية لكل مشروع",
    projectsBody: "كل مشروع يحتفظ بحالته النهائية وقائمته المثبتة من 14 ودخله المرصود فعلًا: 0,00 € في كل مكان. CLIC DINO يبقى محجوبًا بالتجميد المقبول، دون رابط. أي حقل غير مثبت يبقى «لإكماله»، لا يُخترع أبدًا.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، الحصول على أول رد ثم أول عملية بيع من دفعات 28 ديسمبر، إثبات أسبوع مراقبة، منح إذن Workflows وحسم مصير CLIC DINO.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaFullDev: "التطوير الكامل",
    honestTitle: "ما يبقى بصدق",
    honestBody: "القالب لا ينهي شيئًا: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "قالب مصنف على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    sectionNames: sectionNames(["الحالة الأولية", "النسخ الاحتياطي", "الإصلاحات", "الاختبارات", "تحقيق الدخل", "النشر", "الحالة النهائية", "الخطوات التالية"]),
  },
  es: {
    metaTitle: "Plantilla de informe por proyecto | DAHKA",
    metaDescription: "Plantilla DAHKA de 8 secciones: estado inicial, respaldo, reparaciones, pruebas, monetización, despliegue, estado final, próximas acciones. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Plantilla de informe por proyecto — 8 secciones sobre pruebas",
    lead: "Cada proyecto se informa en la misma plantilla: encabezado de identificación, estado inicial, respaldo, reparaciones, pruebas, monetización, despliegue, estado final CONFIRMADO / POR VERIFICAR / PREPARADO / BLOQUEADO y próximas acciones. Producción no autorizada sin acuerdo. Ingresos probados: 0,00 €, 0 ventas, 0 aplicaciones declaradas terminadas.",
    summaryTitle: "Estado de la plantilla",
    sectionsLabel: "secciones", projectsLabel: "proyectos", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados", checklistLabel: "lista probada", fieldsLabel: "campos",
    sectionsTitle: "Las 8 secciones de la plantilla",
    projectsTitle: "Estado final por proyecto",
    projectsBody: "Cada proyecto mantiene su estado final, lista probada de 14 e ingresos realmente observados: 0,00 € en todas partes. CLIC DINO sigue bloqueado por la congelación aceptada, sin enlace. Todo campo no probado queda «por completar», nunca inventado.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Decidir el estado de facturación, lograr la primera respuesta y la primera venta desde los lotes del 28 de diciembre, probar una semana de monitoreo, conceder el permiso Workflows y decidir el destino de CLIC DINO.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaFullDev: "Desarrollo completo",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Una plantilla no termina nada: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. La preparación calculada no es valoración ni promesa.",
    footerNote: "Plantilla clasificada sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    sectionNames: sectionNames(["Estado inicial", "Respaldo", "Reparaciones", "Pruebas", "Monetización", "Despliegue", "Estado final", "Próximas acciones"]),
  },
  pt: {
    metaTitle: "Modelo de relatório por projeto | DAHKA",
    metaDescription: "Modelo DAHKA de 8 secções: estado inicial, cópia de segurança, reparações, testes, monetização, implementação, estado final, próximas ações. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Modelo de relatório por projeto — 8 secções sobre provas",
    lead: "Cada projeto relata no mesmo modelo: cabeçalho de identificação, estado inicial, cópia de segurança, reparações, testes, monetização, implementação, estado final CONFIRMADO / POR VERIFICAR / PREPARADO / BLOQUEADO e próximas ações. Produção não autorizada sem acordo. Receita provada: 0,00 €, 0 vendas, 0 aplicações declaradas terminadas.",
    summaryTitle: "Estado do modelo",
    sectionsLabel: "secções", projectsLabel: "projetos", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "receita provada", checklistLabel: "lista provada", fieldsLabel: "campos",
    sectionsTitle: "As 8 secções do modelo",
    projectsTitle: "Estado final por projeto",
    projectsBody: "Cada projeto mantém o seu estado final, lista provada de 14 e receita realmente observada: 0,00 € em todo o lado. CLIC DINO continua bloqueado pelo congelamento aceite, sem ligação. Qualquer campo não provado fica «por completar», nunca inventado.",
    gatesTitle: "Portas por passar",
    gatesBody: "Decidir o estado de faturação, conseguir a primeira resposta e a primeira venda desde os lotes de 28 de dezembro, provar uma semana de monitorização, conceder a permissão Workflows e decidir o destino de CLIC DINO.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaFullDev: "Desenvolvimento completo",
    honestTitle: "O que honestamente resta",
    honestBody: "Um modelo não termina nada: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Modelo classificado sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    sectionNames: sectionNames(["Estado inicial", "Cópia de segurança", "Reparações", "Testes", "Monetização", "Implementação", "Estado final", "Próximas ações"]),
  },
});

export function getTemplateCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return TEMPLATE_COPY[locale];
  if (locale === "ar" || locale === "dz") return TEMPLATE_COPY.ar;
  return TEMPLATE_COPY.fr;
}
