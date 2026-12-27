// DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — phase 2 : les 10 produits
// prioritaires mappés sur l'existant prouvé, sans doublon. Un produit
// « live » a une route publique et une offre tarifée prouvée ; « prepared »
// a une route publique mais une monétisation conditionnée ; « gated »
// n'est pas vendable en l'état. Revenus prouvés au 27/12/2026 : 0,00 €,
// 0 vente. Aucun produit n'est déclaré terminé ou rentable.

import { FLUX_CHANNEL_IDS, PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const GMM_PATH = "/global-money-making";
export const GMM_ES_PATH = "/es/tecnologia-global-ingresos";
export const GMM_PT_PATH = "/pt/tecnologia-global-receitas";

// channels: sous-ensemble des 7 canaux fonds réels, jamais un canal inventé.
// priced: offre tarifée prouvée (pilote 149 €, surveillance 9/19/29 €,
// ProofFlow 49 €) ou devis uniquement quand priced=false.
export const GMM_PRODUCTS = Object.freeze([
  Object.freeze({
    id: "diagnostic_saas",
    priority: 1,
    status: "live",
    href: "/commerce-guardian",
    assets: Object.freeze(["/commerce-guardian", "/nexus-repair-ai", "/checklist-catalogue"]),
    channels: Object.freeze(["pilot", "subscriptions"]),
    priced: true,
    gates: Object.freeze(["first_response", "invoicing_framework", "first_sale"]),
  }),
  Object.freeze({
    id: "ai_agents",
    priority: 2,
    status: "prepared",
    href: "/dahka-ai",
    assets: Object.freeze(["/dahka-ai", "/boalem-ai", "/dzirigpt-infinity"]),
    channels: Object.freeze(["pilot"]),
    priced: false,
    gates: Object.freeze(["model_generation", "first_quote", "first_sale"]),
  }),
  Object.freeze({
    id: "ai_api",
    priority: 3,
    status: "gated",
    href: "/entreprises",
    assets: Object.freeze(["/entreprises"]),
    channels: Object.freeze([]),
    priced: false,
    gates: Object.freeze(["public_api_access", "auth_billing", "first_sale"]),
  }),
  Object.freeze({
    id: "automation",
    priority: 4,
    status: "prepared",
    href: "/aura-automation-hub",
    assets: Object.freeze(["/aura-automation-hub", "/nexus-business-ai", "/projectflow"]),
    channels: Object.freeze(["pilot", "subscriptions"]),
    priced: false,
    gates: Object.freeze(["live_execution_approval", "first_quote", "first_sale"]),
  }),
  Object.freeze({
    id: "cybersecurity",
    priority: 5,
    status: "gated",
    href: "/trust-passport",
    assets: Object.freeze(["/trust-passport", "/badge-dahka-score"]),
    channels: Object.freeze(["pilot"]),
    priced: false,
    gates: Object.freeze(["dedicated_mvp", "security_review", "first_sale"]),
  }),
  Object.freeze({
    id: "affiliation",
    priority: 6,
    status: "prepared",
    href: "/affiliation",
    assets: Object.freeze(["/affiliation", "/partenaires"]),
    channels: Object.freeze(["affiliation"]),
    priced: false,
    gates: Object.freeze(["first_sale", "written_terms", "invoicing_framework"]),
  }),
  Object.freeze({
    id: "marketplace",
    priority: 7,
    status: "prepared",
    href: "/dahka-exchange",
    assets: Object.freeze(["/dahka-exchange", "/dreaming"]),
    channels: Object.freeze(["exchange"]),
    priced: false,
    gates: Object.freeze(["transactional_flow", "consent_both_sides", "first_sale"]),
  }),
  Object.freeze({
    id: "content",
    priority: 8,
    status: "prepared",
    href: "/guides",
    assets: Object.freeze(["/guides", "/en/guides", "/es/guides", "/boalem-ai"]),
    channels: Object.freeze(["adsense", "pilot"]),
    priced: false,
    gates: Object.freeze(["adsense_approval", "native_review", "first_sale"]),
  }),
  Object.freeze({
    id: "seo",
    priority: 9,
    status: "prepared",
    href: "/guides",
    assets: Object.freeze(["/guides", "/checklist-catalogue", "/badge-dahka-score"]),
    channels: Object.freeze(["pilot", "adsense"]),
    priced: false,
    gates: Object.freeze(["measured_traffic", "first_response", "first_sale"]),
  }),
  Object.freeze({
    id: "analytics",
    priority: 10,
    status: "prepared",
    href: "/nexus-control-tower",
    assets: Object.freeze(["/nexus-control-tower", "/flux-financier", "/revenus-international"]),
    channels: Object.freeze(["subscriptions"]),
    priced: false,
    gates: Object.freeze(["durable_funnel_storage", "first_quote", "first_sale"]),
  }),
]);

const STATUS_WEIGHT = Object.freeze({ live: 100, prepared: 60, gated: 25 });

export function summarizeGmm(products = GMM_PRODUCTS) {
  const byStatus = { live: 0, prepared: 0, gated: 0 };
  let totalAssets = 0;
  let totalGates = 0;
  let readiness = 0;
  const channelSet = new Set();
  for (const product of products) {
    byStatus[product.status] += 1;
    totalAssets += product.assets.length;
    totalGates += product.gates.length;
    readiness += STATUS_WEIGHT[product.status];
    for (const channel of product.channels) {
      if (FLUX_CHANNEL_IDS.includes(channel)) channelSet.add(channel);
    }
  }
  return {
    totalProducts: products.length,
    byStatus,
    totalAssets,
    totalGates,
    // Moyenne déterministe des statuts, jamais une promesse de revenu.
    readinessPercent: products.length ? Math.round(readiness / products.length) : 0,
    pricedProducts: products.filter((p) => p.priced).map((p) => p.id),
    coveredChannels: [...channelSet].sort(),
    uncoveredChannels: FLUX_CHANNEL_IDS.filter((id) => !channelSet.has(id)).sort(),
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    // File de développement : priorité de la mission, pas un calendrier.
    buildQueue: [...products].sort((a, b) => a.priority - b.priority).map((p) => p.id),
    nextProduct: products.find((p) => p.status !== "live")?.id ?? null,
  };
}

const p = (name, proof, gate) => ({ name, proof, gate });

export const GMM_COPY = Object.freeze({
  fr: {
    metaTitle: "DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — 10 produits sur preuves | DAHKA",
    metaDescription:
      "Les 10 produits prioritaires DAHKA mappés sur l'existant prouvé : statut, actifs, portes de preuve et monétisation préparée. Revenus prouvés : 0,00 €.",
    eyebrow: "Global Money-Making Technology · État honnête au 27 décembre 2026",
    title: "Dix produits, aucun doublon, la preuve avant la vente",
    lead: "Chaque produit de la phase 2 est rattaché à des routes déjà en production, jamais recréé en double. Le pilote Commerce Guardian coûte 149 € sur devis, la surveillance 9/19/29 € par mois après pilote, ProofFlow 49 €. Revenus prouvés aujourd'hui : 0,00 €, 0 vente, aucun paiement réel activé sur cette page.",
    summaryTitle: "État du portefeuille",
    productsLabel: "produits",
    liveLabel: "en ligne avec offre tarifée",
    preparedLabel: "préparés, monétisation conditionnée",
    gatedLabel: "non vendables en l'état",
    assetsLabel: "actifs prouvés",
    gatesLabel: "portes de preuve restantes",
    readinessLabel: "préparation moyenne",
    provenLabel: "revenus prouvés",
    tableTitle: "Les 10 produits prioritaires",
    status: { live: "En ligne", prepared: "Préparé", gated: "Conditionné" },
    proofLabel: "Preuve existante",
    gateLabel: "Porte avant vente",
    ruleTitle: "La règle de la mission",
    ruleBody:
      "Construire, tester, sécuriser, préparer la monétisation, puis vendre seulement sur preuve : une réponse, un devis, une première vente encaissée. Aucune API payante, aucune commission et aucun abonnement ne sont présentés comme actifs avant leur porte de preuve.",
    products: {
      diagnostic_saas: p("1. SaaS de diagnostic technique", "Commerce Guardian en production, Repair AI et checklist", "Première réponse, facturation tranchée, première vente"),
      ai_agents: p("2. Plateforme d'agents IA", "DAHKA AI local déterministe, BOALEM et DziriGPT étiquetés gabarits", "Génération modèle prouvée ou devis assumé sans elle, première vente"),
      ai_api: p("3. API IA commercialisable", "9 API documentées, 0/9 lisible en externe au test du 27/12", "Accès public, authentification et facturation avant toute vente d'API"),
      automation: p("4. Automatisation pour entreprises", "AURA en simulation dry-run, Business AI et ProjectFlow", "Approbation d'exécution réelle, premier devis, première vente"),
      cybersecurity: p("5. Outil de cybersécurité", "Trust Passport auto-déclaré et badge, pas un audit de sécurité", "MVP dédié et revue de sécurité avant toute promesse"),
      affiliation: p("6. Plateforme d'affiliation", "Page affiliation et partenaires, divulgation écrite", "Première vente, conditions écrites, facturation tranchée"),
      marketplace: p("7. Marketplace de services numériques", "DAHKA Exchange préparé, DREAMING non transactionnel", "Flux transactionnel et consentement des deux parties"),
      content: p("8. Génération de contenu", "Guides FR/EN/ES publiés, brouillons BOALEM étiquetés", "Approbation AdSense et relectures locuteur"),
      seo: p("9. SEO et référencement", "Guides, checklist téléchargeable et badge DAHKA Score", "Trafic mesuré puis première réponse qualifiée"),
      analytics: p("10. Tableau de bord analytique commercial", "CONTROL TOWER, flux financier et funnel agrégé sans cookie", "Stockage funnel durable prouvé, premier devis"),
    },
    ctaQuote: "Demander un devis pilote",
    ctaTest: "Tester gratuitement",
    ctaFlux: "Voir le flux financier",
    honestTitle: "Ce que cette page ne promet pas",
    honestBody:
      "Aucun montant, aucun délai, aucune rentabilité. Un produit préparé n'est pas un revenu, un produit conditionné n'est pas vendable. Chaque euro futur sera annoncé sur preuve datée.",
    footerNote: "Portefeuille préparé, aucun revenu promis sur cette page.",
    backHome: "Accueil",
  },
  en: {
    metaTitle: "DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — 10 proof-based products | DAHKA",
    metaDescription:
      "The 10 priority DAHKA products mapped to proven assets: status, assets, proof gates and prepared monetisation. Proven revenue: €0.00.",
    eyebrow: "Global Money-Making Technology · Honest state on 27 December 2026",
    title: "Ten products, no duplicates, proof before sales",
    lead: "Every phase-2 product maps to routes already in production, never rebuilt twice. The Commerce Guardian pilot is €149 on quote, monitoring €9/19/29 per month after the pilot, ProofFlow €49. Proven revenue today: €0.00, 0 sales, no real payment activated on this page.",
    summaryTitle: "Portfolio state",
    productsLabel: "products",
    liveLabel: "live with a priced offer",
    preparedLabel: "prepared, monetisation gated",
    gatedLabel: "not sellable as-is",
    assetsLabel: "proven assets",
    gatesLabel: "proof gates remaining",
    readinessLabel: "average readiness",
    provenLabel: "proven revenue",
    tableTitle: "The 10 priority products",
    status: { live: "Live", prepared: "Prepared", gated: "Gated" },
    proofLabel: "Existing proof",
    gateLabel: "Gate before sales",
    ruleTitle: "The mission rule",
    ruleBody:
      "Build, test, secure, prepare monetisation, then sell only on proof: a reply, a quote, a first received sale. No paid API, commission or subscription is presented as active before its proof gate.",
    products: {
      diagnostic_saas: p("1. Technical diagnostic SaaS", "Commerce Guardian in production, Repair AI and checklist", "First reply, settled invoicing, first sale"),
      ai_agents: p("2. AI agent platform", "Deterministic local DAHKA AI, BOALEM and DziriGPT labelled templates", "Proven model generation or a quote that assumes none, first sale"),
      ai_api: p("3. Sellable AI API", "9 documented APIs, 0/9 externally readable on 27/12", "Public access, authentication and billing before any API sale"),
      automation: p("4. Business automation", "AURA dry-run simulation, Business AI and ProjectFlow", "Real-execution approval, first quote, first sale"),
      cybersecurity: p("5. Cybersecurity tool", "Self-declared Trust Passport and badge, not a security audit", "Dedicated MVP and security review before any claim"),
      affiliation: p("6. Affiliation platform", "Affiliation and partners pages, written disclosure", "First sale, written terms, settled invoicing"),
      marketplace: p("7. Digital services marketplace", "DAHKA Exchange prepared, DREAMING non-transactional", "Transactional flow and consent from both sides"),
      content: p("8. Content generation", "Published FR/EN/ES guides, labelled BOALEM drafts", "AdSense approval and native-speaker reviews"),
      seo: p("9. SEO and discoverability", "Guides, downloadable checklist and DAHKA Score badge", "Measured traffic, then a first qualified reply"),
      analytics: p("10. Commercial analytics dashboard", "CONTROL TOWER, financial flow and cookieless aggregate funnel", "Proven durable funnel storage, first quote"),
    },
    ctaQuote: "Request a pilot quote",
    ctaTest: "Test for free",
    ctaFlux: "See the financial flow",
    honestTitle: "What this page does not promise",
    honestBody:
      "No amount, no timeline, no profitability. A prepared product is not revenue, a gated product is not sellable. Every future euro will be announced on dated proof.",
    footerNote: "Portfolio prepared, no revenue promised on this page.",
    backHome: "Home",
  },
  ar: {
    metaTitle: "DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — 10 منتجات على الأدلة | DAHKA",
    metaDescription:
      "المنتجات العشرة ذات الأولوية في DAHKA مرتبطة بالأصول المثبتة: الحالة والأصول وبوابات الدليل وتحقيق الدخل المُحضّر. الدخل المثبت: 0,00 €.",
    eyebrow: "Global Money-Making Technology · حالة صادقة في 27 ديسمبر 2026",
    title: "عشرة منتجات، بلا تكرار، الدليل قبل البيع",
    lead: "كل منتج في المرحلة 2 مرتبط بصفحات منشورة أصلًا، لا يُعاد بناؤه. العرض التجريبي Commerce Guardian بسعر 149 € بعرض سعر، والمراقبة 9/19/29 € شهريًا بعد التجريبي، وProofFlow بسعر 49 €. الدخل المثبت اليوم: 0,00 €، 0 مبيعات، لا دفع حقيقي مفعّل في هذه الصفحة.",
    summaryTitle: "حالة المحفظة",
    productsLabel: "منتجات",
    liveLabel: "منشورة بعرض مسعّر",
    preparedLabel: "مُحضّرة، تحقيق الدخل مشروط",
    gatedLabel: "غير قابلة للبيع حاليًا",
    assetsLabel: "أصول مثبتة",
    gatesLabel: "بوابات دليل متبقية",
    readinessLabel: "متوسط الجاهزية",
    provenLabel: "دخل مثبت",
    tableTitle: "المنتجات العشرة ذات الأولوية",
    status: { live: "منشور", prepared: "مُحضّر", gated: "مشروط" },
    proofLabel: "الدليل الموجود",
    gateLabel: "البوابة قبل البيع",
    ruleTitle: "قاعدة المهمة",
    ruleBody:
      "البناء والاختبار والتأمين وتحضير تحقيق الدخل، ثم البيع فقط على دليل: رد، عرض سعر، أول بيع مستلم. لا تُقدّم أي API مدفوعة أو عمولة أو اشتراك كنشطة قبل بوابة دليلها.",
    products: {
      diagnostic_saas: p("1. SaaS للتشخيص التقني", "Commerce Guardian منشور، Repair AI وقائمة التحقق", "أول رد، فوترة محسومة، أول بيع"),
      ai_agents: p("2. منصة وكلاء ذكاء اصطناعي", "DAHKA AI محلي حتمي، BOALEM وDziriGPT قوالب مُعلّمة", "توليد نموذج مثبت أو عرض سعر بدونه، أول بيع"),
      ai_api: p("3. API ذكاء اصطناعي قابلة للبيع", "9 API موثقة، 0/9 قابلة للقراءة خارجيًا في 27/12", "وصول عام ومصادقة وفوترة قبل أي بيع API"),
      automation: p("4. أتمتة للشركات", "AURA محاكاة dry-run، Business AI وProjectFlow", "موافقة تنفيذ حقيقي، أول عرض سعر، أول بيع"),
      cybersecurity: p("5. أداة أمن سيبراني", "Trust Passport مُعلن ذاتيًا وشارة، ليس تدقيق أمن", "MVP مخصص ومراجعة أمن قبل أي ادعاء"),
      affiliation: p("6. منصة عمولة", "صفحتا العمولة والشركاء، إفصاح مكتوب", "أول بيع، شروط مكتوبة، فوترة محسومة"),
      marketplace: p("7. سوق خدمات رقمية", "DAHKA Exchange مُحضّر، DREAMING غير معاملاتي", "تدفق معاملاتي وموافقة الطرفين"),
      content: p("8. توليد المحتوى", "أدلة FR/EN/ES منشورة، مسودات BOALEM مُعلّمة", "موافقة AdSense ومراجعات ناطقين أصليين"),
      seo: p("9. SEO وقابلية الاكتشاف", "أدلة وقائمة قابلة للتنزيل وشارة DAHKA Score", "حركة مقاسة ثم أول رد مؤهل"),
      analytics: p("10. لوحة تحليلات تجارية", "CONTROL TOWER وتدفق مالي وقمع مجمّع بلا ملفات تعريف", "تخزين قمع دائم مثبت، أول عرض سعر"),
    },
    ctaQuote: "اطلب عرض سعر تجريبيًا",
    ctaTest: "اختبر مجانًا",
    ctaFlux: "اطّلع على التدفق المالي",
    honestTitle: "ما لا تعد به هذه الصفحة",
    honestBody:
      "لا مبلغ، لا أجل، لا ربحية. المنتج المُحضّر ليس دخلًا، والمنتج المشروط غير قابل للبيع. كل يورو مستقبلي سيُعلن بدليل مؤرخ.",
    footerNote: "محفظة مُحضّرة، لا دخل موعود في هذه الصفحة.",
    backHome: "الرئيسية",
  },
  es: {
    metaTitle: "DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — 10 productos con pruebas | DAHKA",
    metaDescription:
      "Los 10 productos prioritarios DAHKA vinculados a activos probados: estado, activos, puertas de prueba y monetización preparada. Ingresos probados: 0,00 €.",
    eyebrow: "Global Money-Making Technology · Estado honesto el 27 de diciembre de 2026",
    title: "Diez productos, sin duplicados, la prueba antes de vender",
    lead: "Cada producto de la fase 2 se vincula a rutas ya en producción, nunca se reconstruye. El piloto Commerce Guardian cuesta 149 € con presupuesto, la vigilancia 9/19/29 € al mes tras el piloto, ProofFlow 49 €. Ingresos probados hoy: 0,00 €, 0 ventas, ningún pago real activado en esta página.",
    summaryTitle: "Estado de la cartera",
    productsLabel: "productos",
    liveLabel: "en línea con oferta con precio",
    preparedLabel: "preparados, monetización condicionada",
    gatedLabel: "no vendibles tal cual",
    assetsLabel: "activos probados",
    gatesLabel: "puertas de prueba restantes",
    readinessLabel: "preparación media",
    provenLabel: "ingresos probados",
    tableTitle: "Los 10 productos prioritarios",
    status: { live: "En línea", prepared: "Preparado", gated: "Condicionado" },
    proofLabel: "Prueba existente",
    gateLabel: "Puerta antes de vender",
    ruleTitle: "La regla de la misión",
    ruleBody:
      "Construir, probar, asegurar, preparar la monetización y vender solo con pruebas: una respuesta, un presupuesto, una primera venta cobrada. Ninguna API de pago, comisión o suscripción se presenta como activa antes de su puerta de prueba.",
    products: {
      diagnostic_saas: p("1. SaaS de diagnóstico técnico", "Commerce Guardian en producción, Repair AI y lista", "Primera respuesta, facturación definida, primera venta"),
      ai_agents: p("2. Plataforma de agentes IA", "DAHKA AI local determinista, BOALEM y DziriGPT plantillas etiquetadas", "Generación de modelo probada o presupuesto sin ella, primera venta"),
      ai_api: p("3. API IA vendible", "9 API documentadas, 0/9 legibles externamente el 27/12", "Acceso público, autenticación y facturación antes de vender API"),
      automation: p("4. Automatización para empresas", "AURA simulación dry-run, Business AI y ProjectFlow", "Aprobación de ejecución real, primer presupuesto, primera venta"),
      cybersecurity: p("5. Herramienta de ciberseguridad", "Trust Passport autodeclarado e insignia, no una auditoría", "MVP dedicado y revisión de seguridad antes de afirmar nada"),
      affiliation: p("6. Plataforma de afiliación", "Páginas de afiliación y socios, divulgación escrita", "Primera venta, condiciones escritas, facturación definida"),
      marketplace: p("7. Marketplace de servicios digitales", "DAHKA Exchange preparado, DREAMING no transaccional", "Flujo transaccional y consentimiento de ambas partes"),
      content: p("8. Generación de contenido", "Guías FR/EN/ES publicadas, borradores BOALEM etiquetados", "Aprobación AdSense y revisiones nativas"),
      seo: p("9. SEO y visibilidad", "Guías, lista descargable e insignia DAHKA Score", "Tráfico medido y primera respuesta cualificada"),
      analytics: p("10. Panel analítico comercial", "CONTROL TOWER, flujo financiero y embudo agregado sin cookies", "Almacenamiento duradero del embudo probado, primer presupuesto"),
    },
    ctaQuote: "Pedir presupuesto piloto",
    ctaTest: "Probar gratis",
    ctaFlux: "Ver el flujo financiero",
    honestTitle: "Lo que esta página no promete",
    honestBody:
      "Ningún importe, ningún plazo, ninguna rentabilidad. Un producto preparado no es un ingreso, un producto condicionado no es vendible. Cada euro futuro se anunciará con prueba fechada.",
    footerNote: "Cartera preparada, ningún ingreso prometido en esta página.",
    backHome: "Inicio",
  },
  pt: {
    metaTitle: "DAHKA GLOBAL MONEY-MAKING TECHNOLOGY — 10 produtos com provas | DAHKA",
    metaDescription:
      "Os 10 produtos prioritários DAHKA ligados a ativos provados: estado, ativos, portas de prova e monetização preparada. Receita provada: 0,00 €.",
    eyebrow: "Global Money-Making Technology · Estado honesto em 27 de dezembro de 2026",
    title: "Dez produtos, sem duplicados, a prova antes de vender",
    lead: "Cada produto da fase 2 liga-se a rotas já em produção, nunca é reconstruído. O piloto Commerce Guardian custa 149 € com orçamento, a monitorização 9/19/29 € por mês após o piloto, ProofFlow 49 €. Receita provada hoje: 0,00 €, 0 vendas, nenhum pagamento real ativado nesta página.",
    summaryTitle: "Estado da carteira",
    productsLabel: "produtos",
    liveLabel: "em linha com oferta com preço",
    preparedLabel: "preparados, monetização condicionada",
    gatedLabel: "não vendáveis como estão",
    assetsLabel: "ativos provados",
    gatesLabel: "portas de prova restantes",
    readinessLabel: "preparação média",
    provenLabel: "receita provada",
    tableTitle: "Os 10 produtos prioritários",
    status: { live: "Em linha", prepared: "Preparado", gated: "Condicionado" },
    proofLabel: "Prova existente",
    gateLabel: "Porta antes de vender",
    ruleTitle: "A regra da missão",
    ruleBody:
      "Construir, testar, proteger, preparar a monetização e vender só com provas: uma resposta, um orçamento, uma primeira venda recebida. Nenhuma API paga, comissão ou subscrição é apresentada como ativa antes da sua porta de prova.",
    products: {
      diagnostic_saas: p("1. SaaS de diagnóstico técnico", "Commerce Guardian em produção, Repair AI e lista", "Primeira resposta, faturação definida, primeira venda"),
      ai_agents: p("2. Plataforma de agentes IA", "DAHKA AI local determinístico, BOALEM e DziriGPT modelos etiquetados", "Geração de modelo provada ou orçamento sem ela, primeira venda"),
      ai_api: p("3. API IA vendável", "9 API documentadas, 0/9 legíveis externamente em 27/12", "Acesso público, autenticação e faturação antes de vender API"),
      automation: p("4. Automatização para empresas", "AURA simulação dry-run, Business AI e ProjectFlow", "Aprovação de execução real, primeiro orçamento, primeira venda"),
      cybersecurity: p("5. Ferramenta de cibersegurança", "Trust Passport autodeclarado e distintivo, não uma auditoria", "MVP dedicado e revisão de segurança antes de afirmar algo"),
      affiliation: p("6. Plataforma de afiliação", "Páginas de afiliação e parceiros, divulgação escrita", "Primeira venda, condições escritas, faturação definida"),
      marketplace: p("7. Marketplace de serviços digitais", "DAHKA Exchange preparado, DREAMING não transacional", "Fluxo transacional e consentimento de ambas as partes"),
      content: p("8. Geração de conteúdo", "Guias FR/EN/ES publicados, rascunhos BOALEM etiquetados", "Aprovação AdSense e revisões nativas"),
      seo: p("9. SEO e visibilidade", "Guias, lista transferível e distintivo DAHKA Score", "Tráfego medido e primeira resposta qualificada"),
      analytics: p("10. Painel analítico comercial", "CONTROL TOWER, fluxo financeiro e funil agregado sem cookies", "Armazenamento duradouro do funil provado, primeiro orçamento"),
    },
    ctaQuote: "Pedir orçamento piloto",
    ctaTest: "Testar grátis",
    ctaFlux: "Ver o fluxo financeiro",
    honestTitle: "O que esta página não promete",
    honestBody:
      "Nenhum valor, nenhum prazo, nenhuma rentabilidade. Um produto preparado não é receita, um produto condicionado não é vendável. Cada euro futuro será anunciado com prova datada.",
    footerNote: "Carteira preparada, nenhuma receita prometida nesta página.",
    backHome: "Início",
  },
});

export function getGmmCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return GMM_COPY[locale];
  if (locale === "ar" || locale === "dz") return GMM_COPY.ar;
  return GMM_COPY.fr;
}
