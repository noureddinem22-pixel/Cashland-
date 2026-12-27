// DAHKA ONE UNIVERSE — plateforme unique, sur preuves datées du
// 27/12/2026. Relie les 15 applications du registre, les 24 systèmes
// cartographiés (sur 37 déclarés non nommés, jamais inventés) et le
// premier moteur de revenus désigné : Commerce Guardian.
// Revenus prouvés : 0,00 €, 0 vente. Aucun montant promis.

import { CONTROL_TOWER_SNAPSHOT } from "./control-tower/snapshot.js";
import { summarizeControlTower } from "./control-tower/engine.js";
import { summarizeInfra } from "./revenue-infrastructure.js";
import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const PLATFORM_PATH = "/plateforme-one-universe";
export const PLATFORM_ES_PATH = "/es/plataforma-one-universe";
export const PLATFORM_PT_PATH = "/pt/plataforma-one-universe";

// Premier moteur désigné sur preuves, second produit B2B.
export const FIRST_ENGINE_ID = "commerce-guardian";
export const SECOND_PRODUCT_ID = "nexus-repair-ai";

export function summarizePlatform() {
  const tower = summarizeControlTower();
  const infra = summarizeInfra();
  const apps = CONTROL_TOWER_SNAPSHOT.apps;
  return {
    applications: apps.length,
    linkedApplications: apps.filter((app) => app.path).length,
    blockedApplications: apps.filter((app) => !app.path).length,
    provenCriteria: tower.criteria.proven,
    absentCriteria: tower.criteria.absent,
    toVerifyCriteria: tower.criteria.toVerify,
    totalCriteria: tower.criteria.total,
    mappedSystems: infra.mappedSystems,
    declaredSystems: infra.declaredSystems,
    unmappedDeclared: infra.unmappedDeclared,
    provenSystems: infra.byStatus.proven,
    preparedSystems: infra.byStatus.prepared,
    absentSystems: infra.byStatus.absent,
    firstEngineId: FIRST_ENGINE_ID,
    secondProductId: SECOND_PRODUCT_ID,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
  };
}

export const PLATFORM_COPY = Object.freeze({
  fr: {
    metaTitle: "Plateforme DAHKA ONE UNIVERSE — une seule tour de contrôle | DAHKA",
    metaDescription: "Plusieurs produits, plusieurs marchés, plusieurs sources de revenus, une seule tour de contrôle. 15 applications, premier moteur Commerce Guardian. Revenus prouvés : 0,00 €.",
    eyebrow: "Plateforme · État honnête au 27 décembre 2026",
    title: "Plusieurs produits, une seule tour de contrôle",
    lead: "DAHKA ONE UNIVERSE relie 15 applications, les systèmes d'infrastructure et de monétisation cartographiés, et un premier moteur de revenus désigné sur preuves : Commerce Guardian, pilote 149 € sur devis, surveillance 9/19/29 €. Revenus prouvés aujourd'hui : 0,00 €, 0 vente.",
    summaryTitle: "État de la plateforme",
    appsLabel: "applications au registre",
    linkedLabel: "reliées par une page publique",
    criteriaLabel: "critères prouvés",
    systemsLabel: "systèmes cartographiés sur",
    declaredLabel: "déclarés non nommés, jamais inventés",
    revenueLabel: "revenus prouvés",
    engineTitle: "Premier moteur de revenus",
    engineBody: "Commerce Guardian est la seule application en production : test gratuit, pilote 149 € sur devis, surveillance 9/19/29 € après pilote. NEXUS REPAIR AI est le second produit B2B, sur devis. Déclencheur maître : première vente du cercle francophone, après statut de facturation tranché. Réinvestissement seulement après cette preuve.",
    appsTitle: "Les 15 applications reliées",
    criteriaWord: "critères prouvés",
    blockedNote: "Gel assumé, aucune page publique, aucune dépense sans décision.",
    ctaQuote: "Demander un devis pilote",
    ctaTest: "Tester gratuitement",
    ctaTower: "Tour de contrôle",
    ctaInfra: "Infrastructure revenus",
    ruleTitle: "La règle de la plateforme",
    ruleBody: "Un premier moteur réellement fonctionnel d'abord, puis réinvestir dans les autres systèmes. Aucune application déclarée terminée, rentable ou déployée sans preuve datée ; aucun paiement réel sans autorisation ; aucune suppression ni écrasement.",
    honestTitle: "Ce que la plateforme ne promet pas",
    honestBody: "Aucun montant, aucun délai, aucune source de revenus active au-delà des offres prouvées. Les 37 systèmes et 5 capacités déclarés restent non nommés tant que leur liste n'est pas fournie.",
    footerNote: "Plateforme sur preuves, aucun revenu promis sur cette page.",
    backHome: "Accueil",
    statuses: { "EN PRODUCTION": "EN PRODUCTION", "EN COURS": "EN COURS", "BLOQUÉ": "BLOQUÉ" },
  },
  en: {
    metaTitle: "DAHKA ONE UNIVERSE platform — one control tower | DAHKA",
    metaDescription: "Several products, several markets, several revenue sources, one control tower. 15 applications, first engine Commerce Guardian. Proven revenue: €0.00.",
    eyebrow: "Platform · Honest state on 27 December 2026",
    title: "Several products, one control tower",
    lead: "DAHKA ONE UNIVERSE links 15 applications, the mapped infrastructure and monetisation systems, and a first revenue engine chosen on proof: Commerce Guardian, €149 pilot on quote, €9/19/29 monitoring. Proven revenue today: €0.00, 0 sales.",
    summaryTitle: "Platform state",
    appsLabel: "applications in the registry",
    linkedLabel: "linked by a public page",
    criteriaLabel: "proven criteria",
    systemsLabel: "systems mapped out of",
    declaredLabel: "declared unnamed, never invented",
    revenueLabel: "proven revenue",
    engineTitle: "First revenue engine",
    engineBody: "Commerce Guardian is the only application in production: free test, €149 pilot on quote, €9/19/29 monitoring after the pilot. NEXUS REPAIR AI is the second B2B product, on quote. Master trigger: first sale in the French-speaking circle, after billing status is settled. Reinvestment only after that proof.",
    appsTitle: "The 15 linked applications",
    criteriaWord: "proven criteria",
    blockedNote: "Frozen by decision, no public page, no spend without a new decision.",
    ctaQuote: "Request a pilot quote",
    ctaTest: "Test for free",
    ctaTower: "Control tower",
    ctaInfra: "Revenue infrastructure",
    ruleTitle: "The platform rule",
    ruleBody: "One truly working first engine, then reinvest in the other systems. No application declared finished, profitable or deployed without dated proof; no real payment without authorisation; no deletion or overwriting.",
    honestTitle: "What the platform does not promise",
    honestBody: "No amount, no timeline, no active revenue source beyond the proven offers. The 37 declared systems and 5 capabilities stay unnamed until their list is provided.",
    footerNote: "Proof-based platform, no revenue promised on this page.",
    backHome: "Home",
    statuses: { "EN PRODUCTION": "IN PRODUCTION", "EN COURS": "IN PROGRESS", "BLOQUÉ": "BLOCKED" },
  },
  ar: {
    metaTitle: "منصة DAHKA ONE UNIVERSE — برج تحكم واحد | DAHKA",
    metaDescription: "منتجات متعددة، أسواق متعددة، مصادر دخل متعددة، برج تحكم واحد. 15 تطبيقًا، المحرك الأول Commerce Guardian. الدخل المثبت: 0,00 €.",
    eyebrow: "المنصة · حالة صادقة في 27 ديسمبر 2026",
    title: "منتجات متعددة، برج تحكم واحد",
    lead: "تربط DAHKA ONE UNIVERSE 15 تطبيقًا وأنظمة البنية التحتية وتحقيق الدخل المرسومة ومحرك دخل أول مختار على الأدلة: Commerce Guardian، عرض تجريبي 149 € بعرض سعر، مراقبة 9/19/29 €. الدخل المثبت اليوم: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة المنصة",
    appsLabel: "تطبيقًا في السجل",
    linkedLabel: "مرتبطة بصفحة عامة",
    criteriaLabel: "معيارًا مثبتًا",
    systemsLabel: "نظامًا مرسومًا من",
    declaredLabel: "معلن دون أسماء، لا يُخترع أبدًا",
    revenueLabel: "دخل مثبت",
    engineTitle: "محرك الدخل الأول",
    engineBody: "Commerce Guardian هو التطبيق الوحيد في الإنتاج: اختبار مجاني، عرض تجريبي 149 € بعرض سعر، مراقبة 9/19/29 € بعد التجريبي. NEXUS REPAIR AI هو المنتج الثاني B2B، بعرض سعر. المحفز الرئيسي: أول بيع في الدائرة الفرنكوفونية، بعد حسم وضع الفوترة. إعادة الاستثمار فقط بعد هذا الدليل.",
    appsTitle: "التطبيقات الـ15 المرتبطة",
    criteriaWord: "معيارًا مثبتًا",
    blockedNote: "متوقف بقرار، لا صفحة عامة، لا إنفاق دون قرار جديد.",
    ctaQuote: "اطلب عرض سعر تجريبيًا",
    ctaTest: "اختبر مجانًا",
    ctaTower: "برج التحكم",
    ctaInfra: "البنية التحتية للدخل",
    ruleTitle: "قاعدة المنصة",
    ruleBody: "محرك أول يعمل فعلًا أولًا، ثم إعادة الاستثمار في الأنظمة الأخرى. لا تطبيق يُعلن منتهيًا أو مربحًا أو منشورًا دون دليل مؤرخ؛ لا دفع حقيقي دون إذن؛ لا حذف ولا كتابة فوق الموجود.",
    honestTitle: "ما لا تعد به المنصة",
    honestBody: "لا مبلغ، لا أجل، لا مصدر دخل نشط خارج العروض المثبتة. تبقى الأنظمة الـ37 والقدرات الخمس المعلنة دون أسماء حتى تُقدَّم قائمتها.",
    footerNote: "منصة على الأدلة، لا دخل موعود في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { "EN PRODUCTION": "في الإنتاج", "EN COURS": "قيد التطوير", "BLOQUÉ": "متوقف" },
  },
  es: {
    metaTitle: "Plataforma DAHKA ONE UNIVERSE — una sola torre de control | DAHKA",
    metaDescription: "Varios productos, varios mercados, varias fuentes de ingresos, una sola torre de control. 15 aplicaciones, primer motor Commerce Guardian. Ingresos probados: 0,00 €.",
    eyebrow: "Plataforma · Estado honesto el 27 de diciembre de 2026",
    title: "Varios productos, una sola torre de control",
    lead: "DAHKA ONE UNIVERSE enlaza 15 aplicaciones, los sistemas de infraestructura y monetización mapeados, y un primer motor de ingresos elegido con pruebas: Commerce Guardian, piloto 149 € con presupuesto, vigilancia 9/19/29 €. Ingresos probados hoy: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la plataforma",
    appsLabel: "aplicaciones en el registro",
    linkedLabel: "enlazadas por una página pública",
    criteriaLabel: "criterios probados",
    systemsLabel: "sistemas mapeados de",
    declaredLabel: "declarados sin nombres, nunca inventados",
    revenueLabel: "ingresos probados",
    engineTitle: "Primer motor de ingresos",
    engineBody: "Commerce Guardian es la única aplicación en producción: prueba gratuita, piloto 149 € con presupuesto, vigilancia 9/19/29 € tras el piloto. NEXUS REPAIR AI es el segundo producto B2B, con presupuesto. Disparador maestro: primera venta del círculo francófono, tras decidir el estado de facturación. Reinversión solo tras esa prueba.",
    appsTitle: "Las 15 aplicaciones enlazadas",
    criteriaWord: "criterios probados",
    blockedNote: "Congelada por decisión, sin página pública, sin gasto sin nueva decisión.",
    ctaQuote: "Pedir presupuesto piloto",
    ctaTest: "Probar gratis",
    ctaTower: "Torre de control",
    ctaInfra: "Infraestructura de ingresos",
    ruleTitle: "La regla de la plataforma",
    ruleBody: "Un primer motor realmente funcional, luego reinvertir en los demás sistemas. Ninguna aplicación declarada terminada, rentable o desplegada sin prueba fechada; ningún pago real sin autorización; ninguna eliminación ni sobrescritura.",
    honestTitle: "Lo que la plataforma no promete",
    honestBody: "Ningún importe, ningún plazo, ninguna fuente de ingresos activa más allá de las ofertas probadas. Los 37 sistemas y 5 capacidades declarados quedan sin nombres hasta que se facilite su lista.",
    footerNote: "Plataforma con pruebas, ningún ingreso prometido en esta página.",
    backHome: "Inicio",
    statuses: { "EN PRODUCTION": "EN PRODUCCIÓN", "EN COURS": "EN CURSO", "BLOQUÉ": "BLOQUEADA" },
  },
  pt: {
    metaTitle: "Plataforma DAHKA ONE UNIVERSE — uma só torre de controlo | DAHKA",
    metaDescription: "Vários produtos, vários mercados, várias fontes de receita, uma só torre de controlo. 15 aplicações, primeiro motor Commerce Guardian. Receita provada: 0,00 €.",
    eyebrow: "Plataforma · Estado honesto em 27 de dezembro de 2026",
    title: "Vários produtos, uma só torre de controlo",
    lead: "DAHKA ONE UNIVERSE liga 15 aplicações, os sistemas de infraestrutura e monetização mapeados, e um primeiro motor de receita escolhido com provas: Commerce Guardian, piloto 149 € com orçamento, vigilância 9/19/29 €. Receita provada hoje: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da plataforma",
    appsLabel: "aplicações no registo",
    linkedLabel: "ligadas por uma página pública",
    criteriaLabel: "critérios provados",
    systemsLabel: "sistemas mapeados de",
    declaredLabel: "declarados sem nomes, nunca inventados",
    revenueLabel: "receita provada",
    engineTitle: "Primeiro motor de receita",
    engineBody: "Commerce Guardian é a única aplicação em produção: teste gratuito, piloto 149 € com orçamento, vigilância 9/19/29 € após o piloto. NEXUS REPAIR AI é o segundo produto B2B, com orçamento. Gatilho principal: primeira venda do círculo francófono, após decidir o estado de faturação. Reinvestimento só após essa prova.",
    appsTitle: "As 15 aplicações ligadas",
    criteriaWord: "critérios provados",
    blockedNote: "Congelada por decisão, sem página pública, sem gasto sem nova decisão.",
    ctaQuote: "Pedir orçamento piloto",
    ctaTest: "Testar grátis",
    ctaTower: "Torre de controlo",
    ctaInfra: "Infraestrutura de receitas",
    ruleTitle: "A regra da plataforma",
    ruleBody: "Um primeiro motor realmente funcional, depois reinvestir nos outros sistemas. Nenhuma aplicação declarada terminada, rentável ou implantada sem prova datada; nenhum pagamento real sem autorização; nenhuma eliminação nem sobrescrita.",
    honestTitle: "O que a plataforma não promete",
    honestBody: "Nenhum valor, nenhum prazo, nenhuma fonte de receita ativa além das ofertas provadas. Os 37 sistemas e 5 capacidades declarados ficam sem nomes até a lista ser fornecida.",
    footerNote: "Plataforma com provas, nenhuma receita prometida nesta página.",
    backHome: "Início",
    statuses: { "EN PRODUCTION": "EM PRODUÇÃO", "EN COURS": "EM CURSO", "BLOQUÉ": "BLOQUEADA" },
  },
});

export function getPlatformCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return PLATFORM_COPY[locale];
  if (locale === "ar" || locale === "dz") return PLATFORM_COPY.ar;
  return PLATFORM_COPY.fr;
}
