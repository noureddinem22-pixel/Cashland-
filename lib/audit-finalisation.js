// AUDIT, RÉPARATION, DÉVELOPPEMENT ET FINALISATION — DAHKA sur
// preuves datées du 27/12/2026 : 15 applications au registre (1 en
// production, 13 en cours, 1 bloquée), revenus prouvés 0,00 €,
// 0 vente. Statuts obligatoires uniquement : CONFIRMÉ, À VÉRIFIER,
// PRÉPARÉ, BLOQUÉ. Aucun paiement réel, aucun secret, aucun résultat
// inventé. Rien ici n'envoie, ne facture, ne dépense ni ne supprime.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const AUDIT_PATH = "/audit-finalisation";
export const AUDIT_ES_PATH = "/es/auditoria-finalizacion";
export const AUDIT_PT_PATH = "/pt/auditoria-finalizacao";

const phase = (id, status, items, documented, path) =>
  Object.freeze({ id, status, items, documented, path });

// Les 10 phases de la mission, statuts sur preuves uniquement.
// Éléments = points de la mission ; documentés = points couverts
// par une preuve datée ou un livrable existant, sans doublon.
export const AUDIT_PHASES = Object.freeze([
  phase("inventory", "confirmed", 6, 5, "/nexus-control-tower"),
  phase("backup", "confirmed", 5, 5, "/construire-one-universe"),
  phase("repair", "prepared", 8, 5, "/developpement-integral"),
  phase("development", "prepared", 8, 5, "/plateforme-one-universe"),
  phase("ai", "prepared", 7, 4, "/dahka-ai"),
  phase("security", "confirmed", 9, 7, "/ingenierie-globale"),
  phase("monetization", "blocked", 8, 3, "/flux-financier"),
  phase("tests", "confirmed", 9, 7, "/finition-experte"),
  phase("deployment", "confirmed", 7, 6, "/organisation-totale"),
  phase("delivery", "confirmed", 10, 8, "/centre-unifie"),
]);

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function auditReadiness(list = AUDIT_PHASES) {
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

export function summarizeAudit() {
  return {
    phases: AUDIT_PHASES.length,
    byStatus: countByStatus(AUDIT_PHASES),
    readinessPct: auditReadiness(),
    itemsTotal: AUDIT_PHASES.reduce((sum, entry) => sum + entry.items, 0),
    itemsDocumented: AUDIT_PHASES.reduce(
      (sum, entry) => sum + entry.documented,
      0,
    ),
    applications: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    checklistProven: 110,
    checklistTotal: 210,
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
export function nextAuditAction(signals = {}) {
  if (!signals.billingSettled) {
    return { phaseId: "monetization", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { phaseId: "monetization", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { phaseId: "tests", gate: "monitoringWeek", owner: "proof" };
  }
  if (!signals.workflowsPermission) {
    return { phaseId: "deployment", gate: "workflowsPermission", owner: "owner" };
  }
  return { phaseId: "development", gate: null, owner: "agent" };
}

const phaseNames = (names) =>
  Object.fromEntries(AUDIT_PHASES.map((entry, index) => [entry.id, names[index]]));

export const AUDIT_COPY = Object.freeze({
  fr: {
    metaTitle: "Audit et finalisation | DAHKA",
    metaDescription: "Dix phases d'audit, réparation, développement et finalisation cartographiées sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Audit, réparation, développement et finalisation",
    lead: "Inventaire, sauvegarde, réparation, développement, intelligence artificielle, sécurité, monétisation, tests, déploiement et livraison. Quinze applications, une en production, treize en cours, une bloquée, zéro déclarée terminée sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la finalisation",
    phasesLabel: "phases", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmées", preparedLabel: "préparées", blockedLabel: "bloquées",
    itemsLabel: "éléments documentés", revenueLabel: "revenus prouvés",
    phasesTitle: "Les 10 phases de la mission",
    methodTitle: "Interdictions respectées",
    methodBody: "Pas de suppression de données, pas de force-push, pas de secrets exposés, pas de déploiement non autorisé, pas de paiement réel, pas de modification DNS non autorisée, pas de résultats inventés. Branche indépendante et checkpoint avant intervention, données existantes jamais écrasées.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Statut de facturation à trancher, première réponse prospect dès les lots du 28 décembre, première vente, semaine de monitoring datée, permission Workflows GitHub et décision CLIC DINO. La monétisation reste bloquée tant que ces portes ne sont pas franchies sur preuves.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaDev: "Développement intégral",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Pas encore une application rentable : 0,00 € de revenus prouvés, 0 vente, 0 client payant. Authentification commune, base durable, agents autonomes et monitoring daté restent préparés, pas confirmés. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Cartographie sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    phaseNames: phaseNames(["Inventaire", "Sauvegarde", "Réparation", "Développement", "Intelligence artificielle", "Sécurité", "Monétisation", "Tests", "Déploiement", "Livraison"]),
  },
  en: {
    metaTitle: "Audit and finalization | DAHKA",
    metaDescription: "Ten phases of audit, repair, development and finalization mapped on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Audit, repair, development and finalization",
    lead: "Inventory, backup, repair, development, artificial intelligence, security, monetization, tests, deployment and delivery. Fifteen apps, one in production, thirteen in progress, one blocked, zero declared finished without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Finalization state",
    phasesLabel: "phases", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", blockedLabel: "blocked",
    itemsLabel: "documented items", revenueLabel: "proven revenue",
    phasesTitle: "The 10 mission phases",
    methodTitle: "Prohibitions respected",
    methodBody: "No data deletion, no force-push, no exposed secrets, no unauthorized deployment, no real payment, no unauthorized DNS change, no invented results. Independent branch and checkpoint before intervention, existing data never overwritten.",
    gatesTitle: "Gates to pass",
    gatesBody: "Billing status to settle, first prospect reply from the 28 December batches, first sale, a dated monitoring week, GitHub Workflows permission and the CLIC DINO decision. Monetization stays blocked until these gates pass on evidence.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaDev: "Integral development",
    honestTitle: "What honestly remains",
    honestBody: "Not yet a profitable app: €0.00 proven revenue, 0 sales, 0 paying customers. Common authentication, durable database, autonomous agents and dated monitoring stay prepared, not confirmed. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Evidence-dated mapping, no result promised on this page.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    phaseNames: phaseNames(["Inventory", "Backup", "Repair", "Development", "Artificial intelligence", "Security", "Monetization", "Tests", "Deployment", "Delivery"]),
  },
  ar: {
    metaTitle: "التدقيق والإنهاء | DAHKA",
    metaDescription: "عشر مراحل من التدقيق والإصلاح والتطوير والإنهاء مرسومة على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "التدقيق والإصلاح والتطوير والإنهاء",
    lead: "الجرد، الحفظ، الإصلاح، التطوير، الذكاء الاصطناعي، الأمن، تحقيق الدخل، الاختبارات، النشر والتسليم. خمسة عشر تطبيقًا، واحد في الإنتاج، ثلاثة عشر قيد العمل، واحد محجوب، صفر يعلن منتهيًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الإنهاء",
    phasesLabel: "مراحل", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", blockedLabel: "محجوبة",
    itemsLabel: "عنصرًا موثقًا", revenueLabel: "دخل مثبت",
    phasesTitle: "مراحل المهمة العشر",
    methodTitle: "الممنوعات محترمة",
    methodBody: "لا حذف بيانات، لا دفع قسري، لا أسرار معروضة، لا نشر غير مأذون، لا دفع مالي حقيقي، لا تغيير DNS غير مأذون، لا نتائج مخترعة. فرع مستقل ونقطة حفظ قبل التدخل، البيانات الموجودة لا تمسح أبدًا.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، أول رد من زبون محتمل من دفعات 28 ديسمبر، أول عملية بيع، أسبوع مراقبة مؤرخ، إذن Workflows في GitHub وقرار CLIC DINO. يبقى تحقيق الدخل محجوبًا حتى تعبر هذه البوابات بالأدلة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaDev: "التطوير الشامل",
    honestTitle: "ما يبقى بصدق",
    honestBody: "ليس بعد تطبيقًا رابحًا: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. المصادقة المشتركة والقاعدة الدائمة والوكلاء المستقلون والمراقبة المؤرخة تبقى محضرة، لا مؤكدة. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "رسم على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    phaseNames: phaseNames(["الجرد", "الحفظ", "الإصلاح", "التطوير", "الذكاء الاصطناعي", "الأمن", "تحقيق الدخل", "الاختبارات", "النشر", "التسليم"]),
  },
  es: {
    metaTitle: "Auditoría y finalización | DAHKA",
    metaDescription: "Diez fases de auditoría, reparación, desarrollo y finalización mapeadas sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Auditoría, reparación, desarrollo y finalización",
    lead: "Inventario, copia de seguridad, reparación, desarrollo, inteligencia artificial, seguridad, monetización, pruebas, despliegue y entrega. Quince aplicaciones, una en producción, trece en curso, una bloqueada, cero declaradas terminadas sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la finalización",
    phasesLabel: "fases", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", blockedLabel: "bloqueadas",
    itemsLabel: "elementos documentados", revenueLabel: "ingresos probados",
    phasesTitle: "Las 10 fases de la misión",
    methodTitle: "Prohibiciones respetadas",
    methodBody: "Sin borrado de datos, sin force-push, sin secretos expuestos, sin despliegue no autorizado, sin pago real, sin cambio DNS no autorizado, sin resultados inventados. Rama independiente y checkpoint antes de intervenir, datos existentes nunca sobrescritos.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Estado de facturación por decidir, primera respuesta de prospecto desde los lotes del 28 de diciembre, primera venta, semana de monitoreo fechada, permiso Workflows de GitHub y decisión CLIC DINO. La monetización sigue bloqueada hasta pasar estas puertas con pruebas.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaDev: "Desarrollo integral",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Aún no una aplicación rentable: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. Autenticación común, base duradera, agentes autónomos y monitoreo fechado quedan preparados, no confirmados. La preparación calculada no es valoración ni promesa.",
    footerNote: "Mapeo sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    phaseNames: phaseNames(["Inventario", "Copia de seguridad", "Reparación", "Desarrollo", "Inteligencia artificial", "Seguridad", "Monetización", "Pruebas", "Despliegue", "Entrega"]),
  },
  pt: {
    metaTitle: "Auditoria e finalização | DAHKA",
    metaDescription: "Dez fases de auditoria, reparação, desenvolvimento e finalização mapeadas sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Auditoria, reparação, desenvolvimento e finalização",
    lead: "Inventário, cópia de segurança, reparação, desenvolvimento, inteligência artificial, segurança, monetização, testes, implantação e entrega. Quinze aplicações, uma em produção, treze em curso, uma bloqueada, zero declaradas terminadas sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da finalização",
    phasesLabel: "fases", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmadas", preparedLabel: "preparadas", blockedLabel: "bloqueadas",
    itemsLabel: "elementos documentados", revenueLabel: "receita provada",
    phasesTitle: "As 10 fases da missão",
    methodTitle: "Proibições respeitadas",
    methodBody: "Sem eliminação de dados, sem force-push, sem segredos expostos, sem implantação não autorizada, sem pagamento real, sem mudança DNS não autorizada, sem resultados inventados. Ramo independente e checkpoint antes de intervir, dados existentes nunca sobrescritos.",
    gatesTitle: "Portas por passar",
    gatesBody: "Estado de faturação por decidir, primeira resposta de prospeto desde os lotes de 28 de dezembro, primeira venda, semana de monitorização datada, permissão Workflows do GitHub e decisão CLIC DINO. A monetização continua bloqueada até estas portas passarem com provas.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaDev: "Desenvolvimento integral",
    honestTitle: "O que honestamente resta",
    honestBody: "Ainda não uma aplicação rentável: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. Autenticação comum, base duradoura, agentes autónomos e monitorização datada ficam preparados, não confirmados. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Mapeamento sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    phaseNames: phaseNames(["Inventário", "Cópia de segurança", "Reparação", "Desenvolvimento", "Inteligência artificial", "Segurança", "Monetização", "Testes", "Implantação", "Entrega"]),
  },
});

export function getAuditCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return AUDIT_COPY[locale];
  if (locale === "ar" || locale === "dz") return AUDIT_COPY.ar;
  return AUDIT_COPY.fr;
}
