// DÉVELOPPEMENT INTÉGRAL — DAHKA ONE UNIVERSE sur preuves datées du
// 27/12/2026 : 15 applications au registre (1 en production, 13 en
// cours, 1 bloquée), revenus prouvés 0,00 €, 0 vente. Statuts
// autorisés uniquement : CONFIRMÉ, À VÉRIFIER, PRÉPARÉ, BLOQUÉ.
// Aucune application déclarée terminée sans preuve technique. Rien
// ici n'envoie, ne facture, ne dépense, ne supprime ni ne promet.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const DEV_PATH = "/developpement-integral";
export const DEV_ES_PATH = "/es/desarrollo-integral";
export const DEV_PT_PATH = "/pt/desenvolvimento-integral";

const section = (id, status, items, documented, path) =>
  Object.freeze({ id, status, items, documented, path });

// 9 sections de la mission, statuts sur preuves uniquement.
export const DEV_SECTIONS = Object.freeze([
  section("inventory", "confirmed", 6, 5, "/nexus-control-tower"),
  section("architecture", "prepared", 5, 4, "/centre-unifie"),
  section("repair", "prepared", 6, 4, "/construire-one-universe"),
  section("development", "prepared", 6, 4, "/plateforme-one-universe"),
  section("security", "confirmed", 5, 4, "/ingenierie-globale"),
  section("tests", "confirmed", 7, 5, "/finition-experte"),
  section("monetization", "blocked", 8, 3, "/flux-financier"),
  section("delivery", "confirmed", 7, 6, "/organisation-totale"),
  section("report", "confirmed", 10, 8, "/systemes-mise-en-oeuvre"),
]);

const project = (id, name, status, checklist, path, nextGate) =>
  Object.freeze({ id, name, status, checklist, path, nextGate, revenueCents: 0 });

// Rapport par projet : état, checklist prouvée /14, prochaine porte,
// revenus réellement constatés 0,00 € pour chacun.
export const DEV_PROJECTS = Object.freeze([
  project("commerceGuardian", "Commerce Guardian", "confirmed", 8, "/commerce-guardian", "firstSale"),
  project("repairAi", "NEXUS REPAIR AI", "confirmed", 10, "/nexus-repair-ai", "firstQuote"),
  project("businessAi", "NEXUS BUSINESS AI", "prepared", 9, "/nexus-business-ai", "firstQuote"),
  project("boalem", "BOALEM AI", "prepared", 8, "/boalem-ai", "modelProof"),
  project("dzirigpt", "DZIRIGPT INFINITY", "toVerify", 4, "/dzirigpt-infinity", "mergeDecision"),
  project("aura", "AURA AUTOMATION HUB", "prepared", 9, "/aura-automation-hub", "identityDecision"),
  project("dahkaOs", "DAHKA OS", "toVerify", 4, "/dahka-os", "internalProof"),
  project("dreaming", "DREAMING", "prepared", 6, "/dreaming", "catalogProof"),
  project("finLog", "DAHKA FIN-LOG", "prepared", 9, "/dahka-fin-log", "firstSale"),
  project("innovatepro", "INNOVATEPRO", "prepared", 9, "/innovatepro", "firstQuote"),
  project("proofflow", "PROOFFLOW", "prepared", 8, "/proofflow", "firstSale"),
  project("projectflow", "PROJECTFLOW", "prepared", 9, "/projectflow", "firstQuote"),
  project("controlTower", "NEXUS CONTROL TOWER", "confirmed", 9, "/nexus-control-tower", "monitoringWeek"),
  project("trustPassport", "Trust Passport", "prepared", 8, "/trust-passport", "firstQuote"),
  project("clicDino", "CLIC DINO", "blocked", 0, null, "ownerDecision"),
]);

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function devReadiness(list = DEV_SECTIONS) {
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

export function summarizeDev() {
  return {
    sections: DEV_SECTIONS.length,
    byStatus: countByStatus(DEV_SECTIONS),
    readinessPct: devReadiness(),
    itemsTotal: DEV_SECTIONS.reduce((sum, entry) => sum + entry.items, 0),
    itemsDocumented: DEV_SECTIONS.reduce((sum, entry) => sum + entry.documented, 0),
    projects: DEV_PROJECTS.length,
    projectsByStatus: countByStatus(DEV_PROJECTS),
    checklistProven: DEV_PROJECTS.reduce((sum, entry) => sum + entry.checklist, 0),
    checklistTotal: DEV_PROJECTS.length * 14,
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
export function nextDevAction(signals = {}) {
  if (!signals.billingSettled) {
    return { sectionId: "monetization", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { sectionId: "monetization", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { sectionId: "tests", gate: "monitoringWeek", owner: "proof" };
  }
  if (!signals.workflowsPermission) {
    return { sectionId: "delivery", gate: "workflowsPermission", owner: "owner" };
  }
  return { sectionId: "development", gate: null, owner: "agent" };
}

const sectionNames = (names) =>
  Object.fromEntries(DEV_SECTIONS.map((entry, index) => [entry.id, names[index]]));

export const DEV_COPY = Object.freeze({
  fr: {
    metaTitle: "Développement intégral | DAHKA",
    metaDescription: "Neuf sections et quinze projets cartographiés sur preuves. Revenus prouvés : 0,00 €, aucune application déclarée terminée sans preuve.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Développement intégral, statuts prouvés",
    lead: "Inventaire, architecture, réparation, développement, sécurité, tests, monétisation, livraison et rapport par projet. Quinze applications, une en production, treize en cours, une bloquée, zéro déclarée terminée sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du développement intégral",
    sectionsLabel: "sections", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmées", preparedLabel: "préparées", blockedLabel: "bloquées",
    itemsLabel: "éléments documentés", revenueLabel: "revenus prouvés",
    sectionsTitle: "Les 9 sections de la mission",
    projectsTitle: "Rapport par projet",
    projectsBody: "Chaque projet garde son statut autorisé, sa checklist prouvée sur 14, sa prochaine porte et ses revenus réellement constatés : 0,00 € partout. Aucun projet n'est déclaré terminé.",
    methodTitle: "Garde-fous",
    methodBody: "Pas de force-push, suppression, modification DNS, paiement ou production sans autorisation explicite. Branche isolée et checkpoint avant intervention, historique préservé, secrets jamais exposés, résultats jamais inventés.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Statut de facturation à trancher, première réponse prospect, première vente, semaine de monitoring datée, permission Workflows GitHub et décision CLIC DINO. La monétisation reste bloquée tant que ces portes ne sont pas franchies sur preuves.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaFinish: "Finition experte",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Pas encore un groupe rentable : 0,00 € de revenus prouvés, 0 vente, 0 client payant. Authentification commune, base durable et monitoring daté restent préparés, pas confirmés. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Cartographie sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil", checklistLabel: "checklist prouvée",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    sectionNames: sectionNames(["Inventaire", "Architecture", "Réparation", "Développement", "Sécurité", "Tests", "Monétisation", "Livraison", "Rapport par projet"]),
  },
  en: {
    metaTitle: "Integral development | DAHKA",
    metaDescription: "Nine sections and fifteen projects mapped on evidence. Proven revenue: €0.00, no app declared finished without proof.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Integral development, proven statuses",
    lead: "Inventory, architecture, repair, development, security, tests, monetization, delivery and per-project report. Fifteen apps, one in production, thirteen in progress, one blocked, zero declared finished without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Integral development state",
    sectionsLabel: "sections", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", blockedLabel: "blocked",
    itemsLabel: "documented items", revenueLabel: "proven revenue",
    sectionsTitle: "The 9 mission sections",
    projectsTitle: "Per-project report",
    projectsBody: "Each project keeps its allowed status, proven checklist out of 14, next gate and actually observed revenue: €0.00 everywhere. No project is declared finished.",
    methodTitle: "Guardrails",
    methodBody: "No force-push, deletion, DNS change, payment or production change without explicit authorization. Isolated branch and checkpoint before intervention, history preserved, secrets never exposed, results never invented.",
    gatesTitle: "Gates to pass",
    gatesBody: "Billing status to settle, first prospect reply, first sale, a dated monitoring week, GitHub Workflows permission and the CLIC DINO decision. Monetization stays blocked until these gates pass on evidence.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaFinish: "Expert finish",
    honestTitle: "What honestly remains",
    honestBody: "Not yet a profitable group: €0.00 proven revenue, 0 sales, 0 paying customers. Common authentication, durable database and dated monitoring stay prepared, not confirmed. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Evidence-dated mapping, no result promised on this page.",
    backHome: "Home", checklistLabel: "proven checklist",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    sectionNames: sectionNames(["Inventory", "Architecture", "Repair", "Development", "Security", "Tests", "Monetization", "Delivery", "Per-project report"]),
  },
  ar: {
    metaTitle: "التطوير الشامل | DAHKA",
    metaDescription: "تسعة أقسام وخمسة عشر مشروعًا مرسومة على الأدلة. الدخل المثبت: 0,00 €، لا تطبيق يعلن منتهيًا دون دليل.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "التطوير الشامل، حالات مثبتة",
    lead: "الجرد، البنية، الإصلاح، التطوير، الأمن، الاختبارات، تحقيق الدخل، التسليم وتقرير لكل مشروع. خمسة عشر تطبيقًا، واحد في الإنتاج، ثلاثة عشر قيد العمل، واحد محجوب، صفر يعلن منتهيًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التطوير الشامل",
    sectionsLabel: "أقسام", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", blockedLabel: "محجوبة",
    itemsLabel: "عنصرًا موثقًا", revenueLabel: "دخل مثبت",
    sectionsTitle: "أقسام المهمة التسعة",
    projectsTitle: "تقرير لكل مشروع",
    projectsBody: "يحتفظ كل مشروع بحالته المسموحة وقائمته المثبتة من 14 وبوابته التالية ودخله المرصود فعليًا: 0,00 € في كل مكان. لا مشروع يعلن منتهيًا.",
    methodTitle: "الحواجز",
    methodBody: "لا دفع قسري، لا حذف، لا تغيير DNS، لا دفع مالي ولا إنتاج دون إذن صريح. فرع معزول ونقطة حفظ قبل التدخل، التاريخ محفوظ، الأسرار لا تعرض أبدًا، النتائج لا تخترع أبدًا.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، أول رد من زبون محتمل، أول عملية بيع، أسبوع مراقبة مؤرخ، إذن Workflows في GitHub وقرار CLIC DINO. يبقى تحقيق الدخل محجوبًا حتى تعبر هذه البوابات بالأدلة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaFinish: "إنهاء خبير",
    honestTitle: "ما يبقى بصدق",
    honestBody: "ليست بعد مجموعة رابحة: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. المصادقة المشتركة والقاعدة الدائمة والمراقبة المؤرخة تبقى محضرة، لا مؤكدة. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "رسم على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية", checklistLabel: "قائمة مثبتة",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    sectionNames: sectionNames(["الجرد", "البنية", "الإصلاح", "التطوير", "الأمن", "الاختبارات", "تحقيق الدخل", "التسليم", "تقرير لكل مشروع"]),
  },
  es: {
    metaTitle: "Desarrollo integral | DAHKA",
    metaDescription: "Nueve secciones y quince proyectos mapeados sobre pruebas. Ingresos probados: 0,00 €, ninguna app declarada terminada sin prueba.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Desarrollo integral, estados probados",
    lead: "Inventario, arquitectura, reparación, desarrollo, seguridad, pruebas, monetización, entrega e informe por proyecto. Quince aplicaciones, una en producción, trece en curso, una bloqueada, cero declaradas terminadas sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del desarrollo integral",
    sectionsLabel: "secciones", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", blockedLabel: "bloqueadas",
    itemsLabel: "elementos documentados", revenueLabel: "ingresos probados",
    sectionsTitle: "Las 9 secciones de la misión",
    projectsTitle: "Informe por proyecto",
    projectsBody: "Cada proyecto conserva su estado permitido, su lista probada sobre 14, su próxima puerta y sus ingresos realmente observados: 0,00 € en todas partes. Ningún proyecto se declara terminado.",
    methodTitle: "Protecciones",
    methodBody: "Sin force-push, borrado, cambio DNS, pago ni producción sin autorización explícita. Rama aislada y checkpoint antes de intervenir, historial preservado, secretos nunca expuestos, resultados nunca inventados.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Estado de facturación por decidir, primera respuesta de prospecto, primera venta, semana de monitoreo fechada, permiso Workflows de GitHub y decisión CLIC DINO. La monetización sigue bloqueada hasta pasar estas puertas con pruebas.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaFinish: "Acabado experto",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Aún no un grupo rentable: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. Autenticación común, base duradera y monitoreo fechado quedan preparados, no confirmados. La preparación calculada no es valoración ni promesa.",
    footerNote: "Mapeo sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio", checklistLabel: "lista probada",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    sectionNames: sectionNames(["Inventario", "Arquitectura", "Reparación", "Desarrollo", "Seguridad", "Pruebas", "Monetización", "Entrega", "Informe por proyecto"]),
  },
  pt: {
    metaTitle: "Desenvolvimento integral | DAHKA",
    metaDescription: "Nove secções e quinze projetos mapeados sobre provas. Receita provada: 0,00 €, nenhuma app declarada terminada sem prova.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Desenvolvimento integral, estados provados",
    lead: "Inventário, arquitetura, reparação, desenvolvimento, segurança, testes, monetização, entrega e relatório por projeto. Quinze aplicações, uma em produção, treze em curso, uma bloqueada, zero declaradas terminadas sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do desenvolvimento integral",
    sectionsLabel: "secções", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", blockedLabel: "bloqueadas",
    itemsLabel: "elementos documentados", revenueLabel: "receita provada",
    sectionsTitle: "As 9 secções da missão",
    projectsTitle: "Relatório por projeto",
    projectsBody: "Cada projeto mantém o seu estado permitido, a lista provada sobre 14, a próxima porta e a receita realmente observada: 0,00 € em todo o lado. Nenhum projeto é declarado terminado.",
    methodTitle: "Proteções",
    methodBody: "Sem force-push, eliminação, mudança DNS, pagamento nem produção sem autorização explícita. Ramo isolado e checkpoint antes de intervir, histórico preservado, segredos nunca expostos, resultados nunca inventados.",
    gatesTitle: "Portas por passar",
    gatesBody: "Estado de faturação por decidir, primeira resposta de prospeto, primeira venda, semana de monitorização datada, permissão Workflows do GitHub e decisão CLIC DINO. A monetização continua bloqueada até estas portas passarem com provas.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaFinish: "Acabamento especialista",
    honestTitle: "O que honestamente resta",
    honestBody: "Ainda não um grupo rentável: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. Autenticação comum, base duradoura e monitorização datada ficam preparados, não confirmados. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Mapeamento sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início", checklistLabel: "lista provada",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    sectionNames: sectionNames(["Inventário", "Arquitetura", "Reparação", "Desenvolvimento", "Segurança", "Testes", "Monetização", "Entrega", "Relatório por projeto"]),
  },
});

export function getDevCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return DEV_COPY[locale];
  if (locale === "ar" || locale === "dz") return DEV_COPY.ar;
  return DEV_COPY.fr;
}
