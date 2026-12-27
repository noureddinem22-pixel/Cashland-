// Revenus internationaux DAHKA — organisation totale par cercle, sur preuves.
// Doctrine « comme Google » : produit gratuit d'abord, mesure agrégée,
// expansion cercle par cercle uniquement quand la preuve du cercle
// précédent existe. Revenus prouvés au 27/12/2026 : 0,00 €, 0 vente.
// Aucun cercle ne promet un montant, un délai ni un encaissement.

import { FLUX_CHANNEL_IDS, PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const INTL_PATH = "/revenus-international";
export const INTL_ES_PATH = "/es/ingresos-internacionales";
export const INTL_PT_PATH = "/pt/receitas-internacionais";

// status: active = prospection en cours sur ce cercle ;
// prepared = actifs en ligne, expansion conditionnée à une preuve.
// assets: routes publiques déjà en production (preuves datées du registre).
// gates: preuves manquantes avant d'élargir l'effort commercial.
// channels: sous-ensemble des 7 canaux fonds, jamais un canal inventé.
export const INTL_CIRCLES = Object.freeze([
  Object.freeze({
    id: "francophone",
    priority: 1,
    status: "active",
    locales: Object.freeze(["fr"]),
    assets: Object.freeze([
      "/commerce-guardian",
      "/guides",
      "/checklist-catalogue",
      "/partenaires",
      "/tarifs-commerce-guardian",
      "/flux-financier",
    ]),
    gates: Object.freeze(["first_response", "invoicing_framework", "first_sale"]),
    channels: Object.freeze(["pilot", "proofflow", "subscriptions", "affiliation", "exchange"]),
    href: "/commerce-guardian",
  }),
  Object.freeze({
    id: "maghreb",
    priority: 2,
    status: "prepared",
    locales: Object.freeze(["ar", "dz"]),
    assets: Object.freeze(["/commerce-guardian", "/dahka-ai", "/boalem-ai", "/systeme-revenus"]),
    gates: Object.freeze(["native_review", "payment_by_country", "first_sale"]),
    channels: Object.freeze(["pilot", "subscriptions", "exchange"]),
    href: "/dahka-ai",
  }),
  Object.freeze({
    id: "english",
    priority: 3,
    status: "prepared",
    locales: Object.freeze(["en"]),
    assets: Object.freeze([
      "/commerce-guardian",
      "/en/guides",
      "/tarifs-commerce-guardian",
      "/systeme-revenus",
    ]),
    gates: Object.freeze(["circle1_conversion", "first_sale"]),
    channels: Object.freeze(["pilot", "proofflow", "subscriptions", "affiliation"]),
    href: "/en/guides",
  }),
  Object.freeze({
    id: "spanish",
    priority: 4,
    status: "prepared",
    locales: Object.freeze(["es"]),
    assets: Object.freeze([
      "/es/commerce-guardian",
      "/es/guides",
      "/es/precios-commerce-guardian",
      "/es/sistema-ingresos",
      "/es/flujo-financiero",
    ]),
    gates: Object.freeze(["native_review", "quote_form", "first_sale"]),
    channels: Object.freeze(["pilot", "subscriptions"]),
    href: "/es/commerce-guardian",
  }),
  Object.freeze({
    id: "portuguese",
    priority: 5,
    status: "prepared",
    locales: Object.freeze(["pt"]),
    assets: Object.freeze([
      "/pt/commerce-guardian",
      "/pt/precos-commerce-guardian",
      "/pt/sistema-receitas",
      "/pt/fluxo-financeiro",
    ]),
    gates: Object.freeze(["native_review", "guides", "first_sale"]),
    channels: Object.freeze(["pilot", "subscriptions"]),
    href: "/pt/commerce-guardian",
  }),
]);

export function summarizeIntl(circles = INTL_CIRCLES) {
  const byStatus = { active: 0, prepared: 0 };
  let totalAssets = 0;
  let totalGates = 0;
  const channelSet = new Set();
  for (const circle of circles) {
    byStatus[circle.status] += 1;
    totalAssets += circle.assets.length;
    totalGates += circle.gates.length;
    for (const channel of circle.channels) channelSet.add(channel);
  }
  return {
    totalCircles: circles.length,
    byStatus,
    totalAssets,
    totalGates,
    // Canaux fonds réellement rattachés à au moins un cercle.
    coveredChannels: [...channelSet].sort(),
    uncoveredChannels: FLUX_CHANNEL_IDS.filter((id) => !channelSet.has(id)).sort(),
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    // Ordre d'expansion : priorité, jamais un calendrier promis.
    expansionQueue: [...circles].sort((a, b) => a.priority - b.priority).map((c) => c.id),
    // Le prochain cercle à activer est le premier « prepared » de la file,
    // et seulement après la preuve de vente du cercle actif.
    nextCircle: circles.find((c) => c.status === "prepared")?.id ?? null,
  };
}

const circleCopy = (name, assets, gates, next) => ({ name, assets, gates, next });

export const INTL_COPY = Object.freeze({
  fr: {
    metaTitle: "Revenus internationaux DAHKA — cercles sur preuves | DAHKA",
    metaDescription:
      "Organisation totale des revenus DAHKA par cercle international : actifs en ligne, portes de preuve et prochain geste. Revenus prouvés : 0,00 €, aucun montant promis.",
    eyebrow: "Revenus internationaux · État honnête au 27 décembre 2026",
    title: "Cinq cercles, une règle : la preuve avant l'expansion",
    lead: "Comme Google : produit gratuit d'abord, mesure agrégée, monétisation sur preuves, expansion cercle par cercle. Le pilote Commerce Guardian coûte 149 € sur devis, la surveillance 9/19/29 € par mois après pilote. Revenus prouvés aujourd'hui : 0,00 €, 0 vente.",
    summaryTitle: "État de l'organisation",
    circlesLabel: "cercles",
    activeLabel: "actif en prospection",
    preparedLabel: "préparés, expansion conditionnée",
    assetsLabel: "actifs en ligne",
    gatesLabel: "portes de preuve restantes",
    provenLabel: "revenus prouvés",
    tableTitle: "Cercles internationaux",
    status: { active: "Actif", prepared: "Préparé" },
    assetsLabel2: "Actifs prouvés",
    gatesLabel2: "Portes restantes",
    nextLabel: "Prochain geste",
    ruleTitle: "La règle d'expansion",
    ruleBody:
      "Aucun cercle ne reçoit d'effort commercial élargi tant que le cercle actif n'a pas produit sa preuve : une réponse, puis un devis, puis une première vente encaissée. Les canaux publicitaires et d'affiliation restent préparés, jamais présentés comme actifs.",
    circles: {
      francophone: circleCopy(
        "Cercle 1 — Francophone",
        "Produit, guides, checklist, partenaires, tarifs et flux financier en français",
        "Première réponse prospect, cadre de facturation tranché, première vente",
        "Lots prospects dès le 28/12, démo puis devis pilote 149 €",
      ),
      maghreb: circleCopy(
        "Cercle 2 — Maghreb arabe et darija",
        "Produit arabe RTL, DAHKA AI, BOALEM AI, système revenus",
        "Relecture locuteur des guides arabes, encaissement par pays prouvé, première vente",
        "Préparer la relecture, ne rien promettre avant preuve d'encaissement",
      ),
      english: circleCopy(
        "Cercle 3 — Anglophone",
        "Produit, guides anglais, tarifs, système revenus",
        "Conversion prouvée du cercle 1, première vente",
        "Mesurer le funnel, élargir seulement sur conversion réelle",
      ),
      spanish: circleCopy(
        "Cercle 4 — Hispanophone",
        "Produit, guides, tarifs, système revenus et flux financier en espagnol",
        "Relecture locuteur natif, formulaire devis espagnol, première vente",
        "Attendre les signaux réels avant d'investir davantage",
      ),
      portuguese: circleCopy(
        "Cercle 5 — Lusophone",
        "Produit, tarifs, système revenus et flux financier en portugais",
        "Relecture locuteur natif, guides portugais, première vente",
        "Attendre les signaux réels avant d'investir davantage",
      ),
    },
    ctaQuote: "Demander un devis pilote",
    ctaTest: "Tester gratuitement",
    ctaFlux: "Voir le flux financier",
    ctaFonds: "Voir les canaux fonds",
    honestTitle: "Ce que cette organisation ne promet pas",
    honestBody:
      "Aucun montant, aucun délai, aucune date d'encaissement, dans aucun cercle. Un actif en ligne n'est pas un revenu. Chaque euro futur sera annoncé sur preuve datée, cercle par cercle.",
    footerNote: "Organisation préparée, aucun revenu promis sur cette page.",
    backHome: "Accueil",
  },
  en: {
    metaTitle: "DAHKA international revenue — proof-gated circles | DAHKA",
    metaDescription:
      "Total DAHKA revenue organisation by international circle: live assets, proof gates and next step. Proven revenue: €0.00, no amount promised.",
    eyebrow: "International revenue · Honest state on 27 December 2026",
    title: "Five circles, one rule: proof before expansion",
    lead: "Like Google: free product first, aggregate measurement, monetisation on proof, expansion circle by circle. The Commerce Guardian pilot is €149 on quote, monitoring €9/19/29 per month after the pilot. Proven revenue today: €0.00, 0 sales.",
    summaryTitle: "Organisation state",
    circlesLabel: "circles",
    activeLabel: "active in outreach",
    preparedLabel: "prepared, expansion gated",
    assetsLabel: "live assets",
    gatesLabel: "proof gates remaining",
    provenLabel: "proven revenue",
    tableTitle: "International circles",
    status: { active: "Active", prepared: "Prepared" },
    assetsLabel2: "Proven assets",
    gatesLabel2: "Remaining gates",
    nextLabel: "Next step",
    ruleTitle: "The expansion rule",
    ruleBody:
      "No circle gets broader commercial effort until the active circle produces its proof: a reply, then a quote, then a first received sale. Advertising and affiliation channels stay prepared, never presented as active.",
    circles: {
      francophone: circleCopy(
        "Circle 1 — Francophone",
        "Product, guides, checklist, partners, pricing and financial flow in French",
        "First prospect reply, settled invoicing framework, first sale",
        "Prospect batches from 28/12, demo then €149 pilot quote",
      ),
      maghreb: circleCopy(
        "Circle 2 — Arabic and Darija Maghreb",
        "Arabic RTL product, DAHKA AI, BOALEM AI, revenue system",
        "Native review of Arabic guides, proven per-country collection, first sale",
        "Prepare the review, promise nothing before collection proof",
      ),
      english: circleCopy(
        "Circle 3 — English-speaking",
        "Product, English guides, pricing, revenue system",
        "Proven circle 1 conversion, first sale",
        "Measure the funnel, expand only on real conversion",
      ),
      spanish: circleCopy(
        "Circle 4 — Spanish-speaking",
        "Product, guides, pricing, revenue system and financial flow in Spanish",
        "Native-speaker review, Spanish quote form, first sale",
        "Wait for real signals before investing more",
      ),
      portuguese: circleCopy(
        "Circle 5 — Portuguese-speaking",
        "Product, pricing, revenue system and financial flow in Portuguese",
        "Native-speaker review, Portuguese guides, first sale",
        "Wait for real signals before investing more",
      ),
    },
    ctaQuote: "Request a pilot quote",
    ctaTest: "Test for free",
    ctaFlux: "See the financial flow",
    ctaFonds: "See the fund channels",
    honestTitle: "What this organisation does not promise",
    honestBody:
      "No amount, no timeline, no receipt date, in any circle. A live asset is not revenue. Every future euro will be announced on dated proof, circle by circle.",
    footerNote: "Organisation prepared, no revenue promised on this page.",
    backHome: "Home",
  },
  ar: {
    metaTitle: "الدخل الدولي DAHKA — دوائر على الأدلة | DAHKA",
    metaDescription:
      "تنظيم كامل لدخل DAHKA حسب الدائرة الدولية: أصول منشورة، بوابات دليل وخطوة تالية. الدخل المثبت: 0,00 €، لا مبلغ موعود.",
    eyebrow: "الدخل الدولي · حالة صادقة في 27 ديسمبر 2026",
    title: "خمس دوائر، قاعدة واحدة: الدليل قبل التوسع",
    lead: "مثل Google: منتج مجاني أولًا، قياس مجمّع، تحقيق دخل على الأدلة، توسع دائرة بعد دائرة. العرض التجريبي Commerce Guardian بسعر 149 € بعرض سعر، والمراقبة 9/19/29 € شهريًا بعد التجريبي. الدخل المثبت اليوم: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التنظيم",
    circlesLabel: "دوائر",
    activeLabel: "نشطة في الاستقطاب",
    preparedLabel: "مُحضّرة، التوسع مشروط",
    assetsLabel: "أصول منشورة",
    gatesLabel: "بوابات دليل متبقية",
    provenLabel: "دخل مثبت",
    tableTitle: "الدوائر الدولية",
    status: { active: "نشطة", prepared: "مُحضّرة" },
    assetsLabel2: "أصول مثبتة",
    gatesLabel2: "بوابات متبقية",
    nextLabel: "الخطوة التالية",
    ruleTitle: "قاعدة التوسع",
    ruleBody:
      "لا تحصل أي دائرة على جهد تجاري أوسع حتى تنتج الدائرة النشطة دليلها: رد، ثم عرض سعر، ثم أول بيع مستلم. قنوات الإعلان والعمولة تبقى مُحضّرة، لا تُقدّم أبدًا كنشطة.",
    circles: {
      francophone: circleCopy(
        "الدائرة 1 — الناطقة بالفرنسية",
        "منتج وأدلة وقائمة تحقق وشركاء وأسعار وتدفق مالي بالفرنسية",
        "أول رد من عميل محتمل، إطار فوترة محسوم، أول بيع",
        "دفعات عملاء محتملين من 28/12، عرض ثم عرض سعر تجريبي 149 €",
      ),
      maghreb: circleCopy(
        "الدائرة 2 — المغرب العربي والدارجة",
        "منتج عربي RTL، DAHKA AI، BOALEM AI، نظام الدخل",
        "مراجعة ناطق أصلي للأدلة العربية، تحصيل مثبت حسب البلد، أول بيع",
        "تحضير المراجعة، لا وعد قبل دليل التحصيل",
      ),
      english: circleCopy(
        "الدائرة 3 — الناطقة بالإنجليزية",
        "منتج وأدلة إنجليزية وأسعار ونظام دخل",
        "تحويل مثبت للدائرة 1، أول بيع",
        "قياس القمع، التوسع فقط على تحويل حقيقي",
      ),
      spanish: circleCopy(
        "الدائرة 4 — الناطقة بالإسبانية",
        "منتج وأدلة وأسعار ونظام دخل وتدفق مالي بالإسبانية",
        "مراجعة ناطق أصلي، نموذج عرض سعر إسباني، أول بيع",
        "انتظار إشارات حقيقية قبل استثمار إضافي",
      ),
      portuguese: circleCopy(
        "الدائرة 5 — الناطقة بالبرتغالية",
        "منتج وأسعار ونظام دخل وتدفق مالي بالبرتغالية",
        "مراجعة ناطق أصلي، أدلة برتغالية، أول بيع",
        "انتظار إشارات حقيقية قبل استثمار إضافي",
      ),
    },
    ctaQuote: "اطلب عرض سعر تجريبيًا",
    ctaTest: "اختبر مجانًا",
    ctaFlux: "اطّلع على التدفق المالي",
    ctaFonds: "اطّلع على قنوات الأموال",
    honestTitle: "ما لا يعد به هذا التنظيم",
    honestBody:
      "لا مبلغ، لا أجل، لا تاريخ استلام، في أي دائرة. الأصل المنشور ليس دخلًا. كل يورو مستقبلي سيُعلن بدليل مؤرخ، دائرة بعد دائرة.",
    footerNote: "تنظيم مُحضّر، لا دخل موعود في هذه الصفحة.",
    backHome: "الرئيسية",
  },
  es: {
    metaTitle: "Ingresos internacionales DAHKA — círculos con pruebas | DAHKA",
    metaDescription:
      "Organización total de ingresos DAHKA por círculo internacional: activos en línea, puertas de prueba y siguiente paso. Ingresos probados: 0,00 €, ningún importe prometido.",
    eyebrow: "Ingresos internacionales · Estado honesto el 27 de diciembre de 2026",
    title: "Cinco círculos, una regla: la prueba antes de expandirse",
    lead: "Como Google: producto gratuito primero, medición agregada, monetización con pruebas, expansión círculo a círculo. El piloto Commerce Guardian cuesta 149 € con presupuesto, la vigilancia 9/19/29 € al mes tras el piloto. Ingresos probados hoy: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la organización",
    circlesLabel: "círculos",
    activeLabel: "activo en prospección",
    preparedLabel: "preparados, expansión condicionada",
    assetsLabel: "activos en línea",
    gatesLabel: "puertas de prueba restantes",
    provenLabel: "ingresos probados",
    tableTitle: "Círculos internacionales",
    status: { active: "Activo", prepared: "Preparado" },
    assetsLabel2: "Activos probados",
    gatesLabel2: "Puertas restantes",
    nextLabel: "Siguiente paso",
    ruleTitle: "La regla de expansión",
    ruleBody:
      "Ningún círculo recibe más esfuerzo comercial hasta que el círculo activo produzca su prueba: una respuesta, luego un presupuesto, luego una primera venta cobrada. Publicidad y afiliación quedan preparados, nunca presentados como activos.",
    circles: {
      francophone: circleCopy(
        "Círculo 1 — Francófono",
        "Producto, guías, lista, socios, precios y flujo financiero en francés",
        "Primera respuesta, facturación definida, primera venta",
        "Lotes de prospectos desde el 28/12, demo y presupuesto piloto 149 €",
      ),
      maghreb: circleCopy(
        "Círculo 2 — Magreb árabe y darija",
        "Producto árabe RTL, DAHKA AI, BOALEM AI, sistema de ingresos",
        "Revisión nativa de guías árabes, cobro por país probado, primera venta",
        "Preparar la revisión, no prometer nada antes de probar el cobro",
      ),
      english: circleCopy(
        "Círculo 3 — Anglófono",
        "Producto, guías en inglés, precios, sistema de ingresos",
        "Conversión probada del círculo 1, primera venta",
        "Medir el embudo, expandirse solo con conversión real",
      ),
      spanish: circleCopy(
        "Círculo 4 — Hispanohablante",
        "Producto, guías, precios, sistema de ingresos y flujo financiero en español",
        "Revisión nativa, formulario de presupuesto en español, primera venta",
        "Esperar señales reales antes de invertir más",
      ),
      portuguese: circleCopy(
        "Círculo 5 — Lusófono",
        "Producto, precios, sistema de ingresos y flujo financiero en portugués",
        "Revisión nativa, guías en portugués, primera venta",
        "Esperar señales reales antes de invertir más",
      ),
    },
    ctaQuote: "Pedir presupuesto piloto",
    ctaTest: "Probar gratis",
    ctaFlux: "Ver el flujo financiero",
    ctaFonds: "Ver los canales de fondos",
    honestTitle: "Lo que esta organización no promete",
    honestBody:
      "Ningún importe, ningún plazo, ninguna fecha de cobro, en ningún círculo. Un activo en línea no es un ingreso. Cada euro futuro se anunciará con prueba fechada, círculo a círculo.",
    footerNote: "Organización preparada, ningún ingreso prometido en esta página.",
    backHome: "Inicio",
  },
  pt: {
    metaTitle: "Receitas internacionais DAHKA — círculos com provas | DAHKA",
    metaDescription:
      "Organização total das receitas DAHKA por círculo internacional: ativos em linha, portas de prova e próximo passo. Receita provada: 0,00 €, nenhum valor prometido.",
    eyebrow: "Receitas internacionais · Estado honesto em 27 de dezembro de 2026",
    title: "Cinco círculos, uma regra: a prova antes da expansão",
    lead: "Como a Google: produto gratuito primeiro, medição agregada, monetização com provas, expansão círculo a círculo. O piloto Commerce Guardian custa 149 € com orçamento, a monitorização 9/19/29 € por mês após o piloto. Receita provada hoje: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da organização",
    circlesLabel: "círculos",
    activeLabel: "ativo em prospeção",
    preparedLabel: "preparados, expansão condicionada",
    assetsLabel: "ativos em linha",
    gatesLabel: "portas de prova restantes",
    provenLabel: "receita provada",
    tableTitle: "Círculos internacionais",
    status: { active: "Ativo", prepared: "Preparado" },
    assetsLabel2: "Ativos provados",
    gatesLabel2: "Portas restantes",
    nextLabel: "Próximo passo",
    ruleTitle: "A regra de expansão",
    ruleBody:
      "Nenhum círculo recebe mais esforço comercial até o círculo ativo produzir a sua prova: uma resposta, depois um orçamento, depois uma primeira venda recebida. Publicidade e afiliação ficam preparadas, nunca apresentadas como ativas.",
    circles: {
      francophone: circleCopy(
        "Círculo 1 — Francófono",
        "Produto, guias, lista, parceiros, preços e fluxo financeiro em francês",
        "Primeira resposta, faturação definida, primeira venda",
        "Lotes de prospetos desde 28/12, demo e orçamento piloto 149 €",
      ),
      maghreb: circleCopy(
        "Círculo 2 — Magrebe árabe e darija",
        "Produto árabe RTL, DAHKA AI, BOALEM AI, sistema de receitas",
        "Revisão nativa dos guias árabes, cobrança por país provada, primeira venda",
        "Preparar a revisão, não prometer nada antes da prova de cobrança",
      ),
      english: circleCopy(
        "Círculo 3 — Anglófono",
        "Produto, guias em inglês, preços, sistema de receitas",
        "Conversão provada do círculo 1, primeira venda",
        "Medir o funil, expandir só com conversão real",
      ),
      spanish: circleCopy(
        "Círculo 4 — Hispanófono",
        "Produto, guias, preços, sistema de receitas e fluxo financeiro em espanhol",
        "Revisão nativa, formulário de orçamento em espanhol, primeira venda",
        "Esperar sinais reais antes de investir mais",
      ),
      portuguese: circleCopy(
        "Círculo 5 — Lusófono",
        "Produto, preços, sistema de receitas e fluxo financeiro em português",
        "Revisão nativa, guias em português, primeira venda",
        "Esperar sinais reais antes de investir mais",
      ),
    },
    ctaQuote: "Pedir orçamento piloto",
    ctaTest: "Testar grátis",
    ctaFlux: "Ver o fluxo financeiro",
    ctaFonds: "Ver os canais de fundos",
    honestTitle: "O que esta organização não promete",
    honestBody:
      "Nenhum valor, nenhum prazo, nenhuma data de recebimento, em nenhum círculo. Um ativo em linha não é receita. Cada euro futuro será anunciado com prova datada, círculo a círculo.",
    footerNote: "Organização preparada, nenhuma receita prometida nesta página.",
    backHome: "Início",
  },
});

export function getIntlCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return INTL_COPY[locale];
  if (locale === "ar" || locale === "dz") return INTL_COPY.ar;
  return INTL_COPY.fr;
}
