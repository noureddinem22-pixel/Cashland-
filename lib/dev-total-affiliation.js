// Développement technique total DAHKA : chaque application avec son
// site web et l'affiliation, sur preuves datées du 27/12/2026.
// 14 applications reliées par une page publique testable, CLIC DINO
// gelée sans lien. Affiliation préparée sans commission promise :
// seul le modèle pilote Commerce Guardian est défini ; les autres
// applications restent à vérifier, aucun lien partenaire émis.
// Revenus prouvés : 0,00 €, 0 vente.

import { CONTROL_TOWER_SNAPSHOT } from "./control-tower/snapshot.js";
import { AFFILIATION_PATH } from "./affiliation.js";
import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const DEV_TOTAL_PATH = "/developpement-total-affiliation";
export const DEV_TOTAL_ES_PATH = "/es/desarrollo-total-afiliacion";
export const DEV_TOTAL_PT_PATH = "/pt/desenvolvimento-total-afiliacao";
export { AFFILIATION_PATH };

// Affiliation par application, honnêtement classée : "prepared" only
// where a written model exists (Commerce Guardian pilot), "blocked"
// for the frozen shop, "toVerify" everywhere else.
export const APP_WEBSITES = Object.freeze(
  CONTROL_TOWER_SNAPSHOT.apps.map((app) =>
    Object.freeze({
      id: app.id,
      name: app.name,
      status: app.status,
      path: app.path,
      proven: app.proven,
      affiliation:
        app.id === "commerce-guardian"
          ? "prepared"
          : app.path
            ? "toVerify"
            : "blocked",
    }),
  ),
);

function countBy(list, key, values) {
  const by = Object.fromEntries(values.map((v) => [v, 0]));
  for (const entry of list) by[entry[key]] += 1;
  return by;
}

// Préparation déterministe : site public prouvé = 0,5 point,
// affiliation préparée = 0,5, à vérifier = 0,125, bloqué = 0.
// Ni valorisation ni promesse de commission.
export function devTotalReadiness(list = APP_WEBSITES) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum +
      (entry.path ? 0.5 : 0) +
      (entry.affiliation === "prepared"
        ? 0.5
        : entry.affiliation === "toVerify"
          ? 0.125
          : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeDevTotal() {
  return {
    applications: APP_WEBSITES.length,
    linkedWebsites: APP_WEBSITES.filter((e) => e.path).length,
    blockedWebsites: APP_WEBSITES.filter((e) => !e.path).length,
    byStatus: countBy(APP_WEBSITES, "status", [
      "EN PRODUCTION",
      "EN COURS",
      "BLOQUÉ",
    ]),
    affiliationByStatus: countBy(APP_WEBSITES, "affiliation", [
      "prepared",
      "toVerify",
      "blocked",
    ]),
    readinessPct: devTotalReadiness(),
    provenCriteria: APP_WEBSITES.reduce((s, e) => s + e.proven, 0),
    totalCriteria: APP_WEBSITES.length * 14,
    affiliationActive: false,
    partnerLinksIssued: 0,
    commissionsPromised: 0,
    commissionsPaidCents: 0,
    finishedApps: 0,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "signedTerms", passed: false, owner: "owner" },
      { id: "disclosureReady", passed: true, owner: "agent" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe : activer l'affiliation seulement
// après statut de facturation, première vente et conditions signées.
// N'émet aucun lien, ne promet aucune commission.
export function nextDevTotalAction(signals = {}) {
  if (!signals.billingSettled) {
    return { appId: "commerce-guardian", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { appId: "commerce-guardian", gate: "firstSale", owner: "market" };
  }
  if (!signals.signedTerms) {
    return { appId: "commerce-guardian", gate: "signedTerms", owner: "owner" };
  }
  if (!signals.clicDinoDecision) {
    return { appId: "clic-dino", gate: "clicDinoDecision", owner: "owner" };
  }
  return { appId: "proofflow", gate: null, owner: "agent" };
}

const base = {
  statuses: {},
  affiliationStatuses: {},
};

export const DEV_TOTAL_COPY = Object.freeze({
  fr: {
    ...base,
    metaTitle: "Développement total et affiliation par application | DAHKA",
    metaDescription: "15 applications DAHKA, 14 sites publics testables, affiliation préparée sans commission promise. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Chaque application, son site web et l'affiliation — sur preuves",
    lead: "Quinze applications au registre : quatorze reliées par une page publique testable, CLIC DINO gelée sans lien. L'affiliation est préparée pour le pilote Commerce Guardian, à vérifier pour les autres, sans lien partenaire émis ni commission promise. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du développement total",
    appsLabel: "applications", websitesLabel: "sites publics",
    readinessLabel: "préparation calculée", criteriaLabel: "critères prouvés",
    revenueLabel: "revenus prouvés",
    appsTitle: "Les 15 applications et leurs sites",
    appsBody: "Chaque application garde son statut prouvé et ses critères sur 14. Aucune n'est déclarée terminée ni parfaitement fonctionnelle sans preuve : le test de fonctionnement daté reste la référence.",
    affiliationTitle: "Affiliation par application",
    affiliationBody: "Seul le modèle pilote Commerce Guardian à 149 € est défini par écrit : commission future définie avant activation, divulgation des deux côtés, aucun lien émis. Les autres applications restent à vérifier avant tout modèle ; CLIC DINO est bloquée.",
    gatesTitle: "Portes avant activation",
    gatesBody: "Trancher le statut de facturation, prouver la première vente dès les lots du 28 décembre, signer les conditions d'affiliation, puis décider du sort de CLIC DINO. La divulgation est déjà publiée.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaAffiliation: "Programme d'affiliation", ctaTower: "Tour de contrôle",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Un site public n'est pas une vente et une affiliation préparée n'est pas un revenu : 0,00 € prouvés, 0 vente, 0 lien partenaire, 0 commission promise ou versée. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Applications classées sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil", criteriaWord: "critères prouvés",
    statuses: { "EN PRODUCTION": "EN PRODUCTION", "EN COURS": "EN COURS", "BLOQUÉ": "BLOQUÉ" },
    affiliationStatuses: { prepared: "affiliation PRÉPARÉE", toVerify: "affiliation À VÉRIFIER", blocked: "affiliation BLOQUÉE" },
  },
  en: {
    ...base,
    metaTitle: "Total development and affiliation per application | DAHKA",
    metaDescription: "15 DAHKA applications, 14 testable public websites, affiliation prepared with no commission promised. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Every application, its website and affiliation — on evidence",
    lead: "Fifteen applications in the registry: fourteen linked by a testable public page, CLIC DINO frozen without a link. Affiliation is prepared for the Commerce Guardian pilot, to verify for the others, with no partner link issued and no commission promised. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Total development state",
    appsLabel: "applications", websitesLabel: "public websites",
    readinessLabel: "computed readiness", criteriaLabel: "proven criteria",
    revenueLabel: "proven revenue",
    appsTitle: "The 15 applications and their websites",
    appsBody: "Each application keeps its proven status and criteria out of 14. None is declared finished or perfectly working without evidence: the dated functional test stays the reference.",
    affiliationTitle: "Affiliation per application",
    affiliationBody: "Only the €149 Commerce Guardian pilot model is defined in writing: future commission set before activation, disclosure on both sides, no link issued. Other applications stay to verify before any model; CLIC DINO is blocked.",
    gatesTitle: "Gates before activation",
    gatesBody: "Settle the billing status, prove the first sale from the 28 December batches, sign the affiliation terms, then decide CLIC DINO's fate. Disclosure is already published.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaAffiliation: "Affiliate programme", ctaTower: "Control tower",
    honestTitle: "What honestly remains",
    honestBody: "A public website is not a sale and prepared affiliation is not revenue: €0.00 proven, 0 sales, 0 partner links, 0 commission promised or paid. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Applications classified on dated evidence, without deletion or overwrite.",
    backHome: "Home", criteriaWord: "proven criteria",
    statuses: { "EN PRODUCTION": "IN PRODUCTION", "EN COURS": "IN PROGRESS", "BLOQUÉ": "BLOCKED" },
    affiliationStatuses: { prepared: "affiliation PREPARED", toVerify: "affiliation TO VERIFY", blocked: "affiliation BLOCKED" },
  },
  ar: {
    ...base,
    metaTitle: "التطوير الكلي والشراكة بالعمولة لكل تطبيق | DAHKA",
    metaDescription: "15 تطبيق DAHKA، 14 موقعًا عامًا قابلًا للاختبار، شراكة بالعمولة محضرة دون عمولة موعودة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "كل تطبيق وموقعه والشراكة بالعمولة — على الأدلة",
    lead: "خمسة عشر تطبيقًا في السجل: أربعة عشر مرتبطة بصفحة عامة قابلة للاختبار، وCLIC DINO مجمّد دون رابط. الشراكة بالعمولة محضرة للعرض التجريبي Commerce Guardian، وللتحقق للبقية، دون رابط شريك مُصدر ولا عمولة موعودة. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التطوير الكلي",
    appsLabel: "تطبيقات", websitesLabel: "مواقع عامة",
    readinessLabel: "جاهزية محسوبة", criteriaLabel: "معايير مثبتة",
    revenueLabel: "دخل مثبت",
    appsTitle: "التطبيقات الخمسة عشر ومواقعها",
    appsBody: "كل تطبيق يحتفظ بحالته المثبتة ومعاييره من 14. لا يُعلن أي منها منتهيًا أو يعمل تمامًا دون دليل: اختبار التشغيل المؤرخ يبقى المرجع.",
    affiliationTitle: "الشراكة بالعمولة لكل تطبيق",
    affiliationBody: "نموذج العرض التجريبي Commerce Guardian بـ 149 € وحده محدد كتابةً: عمولة مستقبلية تُحدَّد قبل التفعيل، إفصاح من الجانبين، لا رابط مُصدر. التطبيقات الأخرى تبقى للتحقق قبل أي نموذج؛ CLIC DINO محجوب.",
    gatesTitle: "بوابات قبل التفعيل",
    gatesBody: "حسم وضع الفوترة، إثبات أول عملية بيع من دفعات 28 ديسمبر، توقيع شروط الشراكة، ثم تقرير مصير CLIC DINO. الإفصاح منشور أصلًا.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaAffiliation: "برنامج الشراكة بالعمولة", ctaTower: "برج المراقبة",
    honestTitle: "ما يبقى بصدق",
    honestBody: "الموقع العام ليس عملية بيع والشراكة المحضرة ليست دخلًا: 0,00 € مثبت، 0 مبيعات، 0 روابط شركاء، 0 عمولة موعودة أو مدفوعة. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "تطبيقات مصنفة على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية", criteriaWord: "معايير مثبتة",
    statuses: { "EN PRODUCTION": "في الإنتاج", "EN COURS": "قيد التطوير", "BLOQUÉ": "محجوب" },
    affiliationStatuses: { prepared: "شراكة محضرة", toVerify: "شراكة للتحقق", blocked: "شراكة محجوبة" },
  },
  es: {
    ...base,
    metaTitle: "Desarrollo total y afiliación por aplicación | DAHKA",
    metaDescription: "15 aplicaciones DAHKA, 14 sitios públicos comprobables, afiliación preparada sin comisión prometida. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Cada aplicación, su sitio web y la afiliación — sobre pruebas",
    lead: "Quince aplicaciones en el registro: catorce enlazadas por una página pública comprobable, CLIC DINO congelada sin enlace. La afiliación está preparada para el piloto Commerce Guardian, por verificar para las demás, sin enlace de socio emitido ni comisión prometida. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del desarrollo total",
    appsLabel: "aplicaciones", websitesLabel: "sitios públicos",
    readinessLabel: "preparación calculada", criteriaLabel: "criterios probados",
    revenueLabel: "ingresos probados",
    appsTitle: "Las 15 aplicaciones y sus sitios",
    appsBody: "Cada aplicación mantiene su estado probado y sus criterios sobre 14. Ninguna se declara terminada ni perfectamente funcional sin prueba: la prueba de funcionamiento fechada sigue siendo la referencia.",
    affiliationTitle: "Afiliación por aplicación",
    affiliationBody: "Solo el modelo piloto Commerce Guardian de 149 € está definido por escrito: comisión futura fijada antes de la activación, divulgación en ambos lados, ningún enlace emitido. Las demás aplicaciones quedan por verificar antes de cualquier modelo; CLIC DINO está bloqueada.",
    gatesTitle: "Puertas antes de la activación",
    gatesBody: "Decidir el estado de facturación, probar la primera venta desde los lotes del 28 de diciembre, firmar las condiciones de afiliación y decidir el destino de CLIC DINO. La divulgación ya está publicada.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaAffiliation: "Programa de afiliación", ctaTower: "Torre de control",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Un sitio público no es una venta y una afiliación preparada no es un ingreso: 0,00 € probados, 0 ventas, 0 enlaces de socio, 0 comisión prometida o pagada. La preparación calculada no es valoración ni promesa.",
    footerNote: "Aplicaciones clasificadas sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio", criteriaWord: "criterios probados",
    statuses: { "EN PRODUCTION": "EN PRODUCCIÓN", "EN COURS": "EN CURSO", "BLOQUÉ": "BLOQUEADA" },
    affiliationStatuses: { prepared: "afiliación PREPARADA", toVerify: "afiliación POR VERIFICAR", blocked: "afiliación BLOQUEADA" },
  },
  pt: {
    ...base,
    metaTitle: "Desenvolvimento total e afiliação por aplicação | DAHKA",
    metaDescription: "15 aplicações DAHKA, 14 sítios públicos testáveis, afiliação preparada sem comissão prometida. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Cada aplicação, o seu sítio web e a afiliação — sobre provas",
    lead: "Quinze aplicações no registo: catorze ligadas por uma página pública testável, CLIC DINO congelada sem ligação. A afiliação está preparada para o piloto Commerce Guardian, por verificar para as outras, sem ligação de parceiro emitida nem comissão prometida. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do desenvolvimento total",
    appsLabel: "aplicações", websitesLabel: "sítios públicos",
    readinessLabel: "preparação calculada", criteriaLabel: "critérios provados",
    revenueLabel: "receita provada",
    appsTitle: "As 15 aplicações e os seus sítios",
    appsBody: "Cada aplicação mantém o seu estado provado e os seus critérios sobre 14. Nenhuma é declarada terminada nem perfeitamente funcional sem prova: o teste de funcionamento datado continua a ser a referência.",
    affiliationTitle: "Afiliação por aplicação",
    affiliationBody: "Só o modelo piloto Commerce Guardian de 149 € está definido por escrito: comissão futura fixada antes da ativação, divulgação dos dois lados, nenhuma ligação emitida. As outras aplicações ficam por verificar antes de qualquer modelo; CLIC DINO está bloqueada.",
    gatesTitle: "Portas antes da ativação",
    gatesBody: "Decidir o estado de faturação, provar a primeira venda desde os lotes de 28 de dezembro, assinar as condições de afiliação e decidir o destino de CLIC DINO. A divulgação já está publicada.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaAffiliation: "Programa de afiliação", ctaTower: "Torre de controlo",
    honestTitle: "O que honestamente resta",
    honestBody: "Um sítio público não é uma venda e uma afiliação preparada não é receita: 0,00 € provados, 0 vendas, 0 ligações de parceiro, 0 comissão prometida ou paga. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Aplicações classificadas sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início", criteriaWord: "critérios provados",
    statuses: { "EN PRODUCTION": "EM PRODUÇÃO", "EN COURS": "EM CURSO", "BLOQUÉ": "BLOQUEADA" },
    affiliationStatuses: { prepared: "afiliação PREPARADA", toVerify: "afiliação POR VERIFICAR", blocked: "afiliação BLOQUEADA" },
  },
});

export function getDevTotalCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return DEV_TOTAL_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return DEV_TOTAL_COPY.ar;
  return DEV_TOTAL_COPY.fr;
}
