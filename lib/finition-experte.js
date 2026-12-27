// FINITION EXPERTE — tableau de finition de DAHKA ONE UNIVERSE sur
// preuves datées du 27/12/2026 : 15 applications au registre (1 en
// production, 13 en cours, 1 bloquée), revenus prouvés 0,00 €, 0 vente.
// Finir comme un expert ne veut pas dire déclarer terminé : chaque
// domaine garde son statut prouvé, préparé ou bloqué. Rien ici
// n'envoie, ne facture, ne dépense, ne supprime ni ne promet.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const FINISH_PATH = "/finition-experte";
export const FINISH_ES_PATH = "/es/acabado-experto";
export const FINISH_PT_PATH = "/pt/acabamento-especialista";

const domain = (id, status, items, documented, path) =>
  Object.freeze({ id, status, items, documented, path });

// 10 domaines de finition, statuts sur preuves uniquement.
export const FINISH_DOMAINS = Object.freeze([
  domain("codeQuality", "proven", 6, 5, "/centre-unifie"),
  domain("tests", "proven", 6, 5, "/nexus-control-tower"),
  domain("security", "proven", 6, 4, "/ingenierie-globale"),
  domain("accessibility", "prepared", 5, 4, "/construire-one-universe"),
  domain("languages", "prepared", 6, 4, "/revenus-international"),
  domain("seo", "proven", 5, 5, "/guides"),
  domain("performance", "prepared", 5, 2, "/plateforme-one-universe"),
  domain("reliability", "prepared", 6, 3, "/systemes-mise-en-oeuvre"),
  domain("commercial", "blocked", 7, 2, "/flux-financier"),
  domain("documentation", "proven", 6, 5, "/organisation-totale"),
]);

function countByStatus(list) {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, absent: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : prouvé = 1, préparé = 0,5, bloqué = 0.
// Ce n'est ni une valorisation ni une promesse de revenu.
export function finishReadiness(list = FINISH_DOMAINS) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum + (entry.status === "proven" ? 1 : entry.status === "prepared" ? 0.5 : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeFinish() {
  return {
    domains: FINISH_DOMAINS.length,
    byStatus: countByStatus(FINISH_DOMAINS),
    readinessPct: finishReadiness(),
    itemsTotal: FINISH_DOMAINS.reduce((sum, entry) => sum + entry.items, 0),
    itemsDocumented: FINISH_DOMAINS.reduce(
      (sum, entry) => sum + entry.documented,
      0,
    ),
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
      { id: "nativeReview", passed: false, owner: "proof" },
      { id: "workflowsPermission", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés : le commercial
// reste bloqué tant que facturation et première vente ne sont pas
// prouvées ; aucun signal ne déclenche envoi, facture ou déploiement.
export function nextFinishAction(signals = {}) {
  if (!signals.billingSettled) {
    return { domainId: "commercial", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { domainId: "commercial", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { domainId: "reliability", gate: "monitoringWeek", owner: "proof" };
  }
  if (!signals.nativeReview) {
    return { domainId: "languages", gate: "nativeReview", owner: "proof" };
  }
  return { domainId: "performance", gate: null, owner: "agent" };
}

const domainNames = (names) =>
  Object.fromEntries(
    FINISH_DOMAINS.map((entry, index) => [entry.id, names[index]]),
  );

export const FINISH_COPY = Object.freeze({
  fr: {
    metaTitle: "Finition experte | DAHKA",
    metaDescription: "Dix domaines de finition cartographiés sur preuves. Revenus prouvés : 0,00 €, aucune application déclarée terminée sans preuve.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Finir comme un expert, sans déclarer terminé",
    lead: "Dix domaines de finition : qualité du code, tests, sécurité, accessibilité, langues, référencement, performance, fiabilité, commercial et documentation. Quinze applications au registre, une en production, treize en cours, une bloquée, zéro déclarée terminée sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la finition",
    domainsLabel: "domaines", readinessLabel: "préparation calculée",
    provenLabel: "prouvés", preparedLabel: "préparés", blockedLabel: "bloqués",
    itemsLabel: "éléments documentés", revenueLabel: "revenus prouvés",
    domainsTitle: "Les 10 domaines de finition",
    methodTitle: "La méthode experte",
    methodBody: "Détecter, diagnostiquer, sauvegarder, corriger, tester, valider, documenter la preuve, passer au suivant. Aucune suppression, aucun écrasement, aucune dépense, aucun DNS, aucun paiement et aucune production sans autorisation. Un domaine préparé n'est jamais présenté comme prouvé.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Statut de facturation à trancher, première réponse prospect, première vente, semaine de monitoring datée, relecture native des traductions, permission Workflows GitHub et décision CLIC DINO. Le commercial reste bloqué tant que ces portes ne sont pas franchies sur preuves.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaBuild: "Construire ONE UNIVERSE",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Pas encore un groupe rentable : 0,00 € de revenus prouvés, 0 vente, 0 client payant. Accessibilité auditée statiquement sans lecteur d'écran réel, traductions non relues par un locuteur natif, performance sans mesure laboratoire publiée. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Cartographie sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ", absent: "ABSENT" },
    domainNames: domainNames(["Qualité du code", "Tests", "Sécurité", "Accessibilité", "Langues", "Référencement", "Performance", "Fiabilité", "Commercial", "Documentation"]),
  },
  en: {
    metaTitle: "Expert finish | DAHKA",
    metaDescription: "Ten finish domains mapped on evidence. Proven revenue: €0.00, no app declared finished without proof.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Finish like an expert, without declaring finished",
    lead: "Ten finish domains: code quality, tests, security, accessibility, languages, search visibility, performance, reliability, commercial and documentation. Fifteen registered apps, one in production, thirteen in progress, one blocked, zero declared finished without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Finish state",
    domainsLabel: "domains", readinessLabel: "computed readiness",
    provenLabel: "proven", preparedLabel: "prepared", blockedLabel: "blocked",
    itemsLabel: "documented items", revenueLabel: "proven revenue",
    domainsTitle: "The 10 finish domains",
    methodTitle: "The expert method",
    methodBody: "Detect, diagnose, back up, fix, test, validate, document the proof, move on. No deletion, no overwrite, no spending, no DNS, no payment and no production change without authorization. A prepared domain is never presented as proven.",
    gatesTitle: "Gates to pass",
    gatesBody: "Billing status to settle, first prospect reply, first sale, a dated monitoring week, native review of translations, GitHub Workflows permission and the CLIC DINO decision. Commercial stays blocked until these gates pass on evidence.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaBuild: "Build ONE UNIVERSE",
    honestTitle: "What honestly remains",
    honestBody: "Not yet a profitable group: €0.00 proven revenue, 0 sales, 0 paying customers. Accessibility audited statically without a real screen reader, translations not native-reviewed, performance without a published lab measurement. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Evidence-dated mapping, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED", absent: "ABSENT" },
    domainNames: domainNames(["Code quality", "Tests", "Security", "Accessibility", "Languages", "Search visibility", "Performance", "Reliability", "Commercial", "Documentation"]),
  },
  ar: {
    metaTitle: "إنهاء خبير | DAHKA",
    metaDescription: "عشرة مجالات إنهاء مرسومة على الأدلة. الدخل المثبت: 0,00 €، لا تطبيق يعلن منتهيًا دون دليل.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "الإنهاء كخبير دون إعلان الانتهاء",
    lead: "عشرة مجالات إنهاء: جودة الكود، الاختبارات، الأمن، إمكانية الوصول، اللغات، الظهور في البحث، الأداء، الموثوقية، التجاري والتوثيق. خمسة عشر تطبيقًا مسجلًا، واحد في الإنتاج، ثلاثة عشر قيد العمل، واحد محجوب، صفر يعلن منتهيًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الإنهاء",
    domainsLabel: "مجالات", readinessLabel: "جاهزية محسوبة",
    provenLabel: "مثبتة", preparedLabel: "محضرة", blockedLabel: "محجوبة",
    itemsLabel: "عنصرًا موثقًا", revenueLabel: "دخل مثبت",
    domainsTitle: "مجالات الإنهاء العشرة",
    methodTitle: "طريقة الخبير",
    methodBody: "اكتشف، شخّص، انسخ احتياطيًا، أصلح، اختبر، تحقق، وثّق الدليل، انتقل للتالي. لا حذف، لا كتابة فوق، لا إنفاق، لا DNS، لا دفع ولا إنتاج دون إذن. المجال المحضر لا يقدم أبدًا كمثبت.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، أول رد من زبون محتمل، أول عملية بيع، أسبوع مراقبة مؤرخ، مراجعة ناطق أصلي للترجمات، إذن Workflows في GitHub وقرار CLIC DINO. يبقى التجاري محجوبًا حتى تعبر هذه البوابات بالأدلة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaBuild: "بناء ONE UNIVERSE",
    honestTitle: "ما يبقى بصدق",
    honestBody: "ليست بعد مجموعة رابحة: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. إمكانية الوصول مدققة ساكنًا دون قارئ شاشة حقيقي، الترجمات دون مراجعة ناطق أصلي، الأداء دون قياس مختبر منشور. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "رسم على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", blocked: "محجوب", absent: "غائب" },
    domainNames: domainNames(["جودة الكود", "الاختبارات", "الأمن", "إمكانية الوصول", "اللغات", "الظهور في البحث", "الأداء", "الموثوقية", "التجاري", "التوثيق"]),
  },
  es: {
    metaTitle: "Acabado experto | DAHKA",
    metaDescription: "Diez dominios de acabado mapeados sobre pruebas. Ingresos probados: 0,00 €, ninguna app declarada terminada sin prueba.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Terminar como un experto, sin declarar terminado",
    lead: "Diez dominios de acabado: calidad del código, pruebas, seguridad, accesibilidad, idiomas, visibilidad en buscadores, rendimiento, fiabilidad, comercial y documentación. Quince aplicaciones registradas, una en producción, trece en curso, una bloqueada, cero declaradas terminadas sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del acabado",
    domainsLabel: "dominios", readinessLabel: "preparación calculada",
    provenLabel: "probados", preparedLabel: "preparados", blockedLabel: "bloqueados",
    itemsLabel: "elementos documentados", revenueLabel: "ingresos probados",
    domainsTitle: "Los 10 dominios de acabado",
    methodTitle: "El método experto",
    methodBody: "Detectar, diagnosticar, respaldar, corregir, probar, validar, documentar la prueba, seguir. Sin borrado, sin sobrescritura, sin gasto, sin DNS, sin pago ni producción sin autorización. Un dominio preparado nunca se presenta como probado.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Estado de facturación por decidir, primera respuesta de prospecto, primera venta, semana de monitoreo fechada, revisión nativa de traducciones, permiso Workflows de GitHub y decisión CLIC DINO. Lo comercial sigue bloqueado hasta pasar estas puertas con pruebas.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaBuild: "Construir ONE UNIVERSE",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Aún no un grupo rentable: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. Accesibilidad auditada estáticamente sin lector de pantalla real, traducciones sin revisión nativa, rendimiento sin medición de laboratorio publicada. La preparación calculada no es valoración ni promesa.",
    footerNote: "Mapeo sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    domainNames: domainNames(["Calidad del código", "Pruebas", "Seguridad", "Accesibilidad", "Idiomas", "Visibilidad en buscadores", "Rendimiento", "Fiabilidad", "Comercial", "Documentación"]),
  },
  pt: {
    metaTitle: "Acabamento especialista | DAHKA",
    metaDescription: "Dez domínios de acabamento mapeados sobre provas. Receita provada: 0,00 €, nenhuma app declarada terminada sem prova.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Terminar como especialista, sem declarar terminado",
    lead: "Dez domínios de acabamento: qualidade do código, testes, segurança, acessibilidade, línguas, visibilidade em pesquisa, desempenho, fiabilidade, comercial e documentação. Quinze aplicações registadas, uma em produção, treze em curso, uma bloqueada, zero declaradas terminadas sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do acabamento",
    domainsLabel: "domínios", readinessLabel: "preparação calculada",
    provenLabel: "provados", preparedLabel: "preparados", blockedLabel: "bloqueados",
    itemsLabel: "elementos documentados", revenueLabel: "receita provada",
    domainsTitle: "Os 10 domínios de acabamento",
    methodTitle: "O método especialista",
    methodBody: "Detetar, diagnosticar, salvaguardar, corrigir, testar, validar, documentar a prova, seguir. Sem eliminação, sem sobrescrita, sem gasto, sem DNS, sem pagamento nem produção sem autorização. Um domínio preparado nunca é apresentado como provado.",
    gatesTitle: "Portas por passar",
    gatesBody: "Estado de faturação por decidir, primeira resposta de prospeto, primeira venda, semana de monitorização datada, revisão nativa das traduções, permissão Workflows do GitHub e decisão CLIC DINO. O comercial continua bloqueado até estas portas passarem com provas.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaBuild: "Construir ONE UNIVERSE",
    honestTitle: "O que honestamente resta",
    honestBody: "Ainda não um grupo rentável: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. Acessibilidade auditada estaticamente sem leitor de ecrã real, traduções sem revisão nativa, desempenho sem medição de laboratório publicada. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Mapeamento sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    domainNames: domainNames(["Qualidade do código", "Testes", "Segurança", "Acessibilidade", "Línguas", "Visibilidade em pesquisa", "Desempenho", "Fiabilidade", "Comercial", "Documentação"]),
  },
});

export function getFinishCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return FINISH_COPY[locale];
  if (locale === "ar" || locale === "dz") return FINISH_COPY.ar;
  return FINISH_COPY.fr;
}
