// DAHKA Trust Passport — passeport de confiance marchand transfrontalier.
// Moteur local déterministe : il évalue, à partir de réponses déclarées par
// le marchand, la préparation d'une boutique à vendre à l'international
// (catalogue, prix et devises, langues, retours, preuves, conformité
// déclarée). Score auto-déclaré, jamais une certification, aucun appel
// réseau, aucune donnée envoyée. Seuls prix cités : offres prouvées
// (pilote Commerce Guardian 149 € sur devis, surveillance 9/19/29 € par
// mois après pilote, ProofFlow 49 €). Revenus prouvés au 27/12/2026 :
// 0,00 €.

export const TRUST_PASSPORT_PATH = "/trust-passport";
export const TRUST_PASSPORT_ES_PATH = "/es/pasaporte-confianza";
export const TRUST_PASSPORT_PT_PATH = "/pt/passaporte-confianca";

export const PASSPORT_DIMENSIONS = Object.freeze([
  "catalogue",
  "pricing",
  "languages",
  "returns",
  "evidence",
  "compliance",
]);

// Poids total 100. Catalogue et conformité pèsent le plus : sans eux,
// vendre à l'international expose le marchand et ses clients.
export const PASSPORT_WEIGHTS = Object.freeze({
  catalogue: 25,
  pricing: 15,
  languages: 15,
  returns: 15,
  evidence: 15,
  compliance: 15,
});

export const PASSPORT_LEVELS = Object.freeze([0, 1, 2]);
export const PASSPORT_MARKETS = Object.freeze([
  "france",
  "maghreb",
  "europe",
  "latam",
  "lusophone",
  "anglophone",
  "autre",
]);
export const PASSPORT_LANGUAGES = Object.freeze(["fr", "en", "ar", "es", "pt"]);

// Dimensions critiques : à 0, le score est plafonné et le niveau ne peut
// pas dépasser « en préparation », quel que soit le reste.
const CRITICAL = Object.freeze(["catalogue", "evidence", "compliance"]);
const CRITICAL_CAP = 59;

const PRODUCT_HREF_BY_LANGUAGE = Object.freeze({
  fr: "/commerce-guardian",
  en: "/commerce-guardian",
  ar: "/commerce-guardian",
  es: "/es/commerce-guardian",
  pt: "/pt/commerce-guardian",
});

function pickLevel(value) {
  const level = Number(value);
  return PASSPORT_LEVELS.includes(level) ? level : 0;
}

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

/**
 * Évaluation déterministe, sans effet de bord.
 * answers : { catalogue, pricing, languages, returns, evidence,
 * compliance } valant 0 (absent), 1 (partiel) ou 2 (prêt, déclaré).
 * Retourne score /100, niveau, dimensions faibles triées par impact
 * (poids × écart) et l'offre DAHKA existante la plus pertinente.
 */
export function assessTrustPassport(input = {}) {
  const answers = {};
  for (const dimension of PASSPORT_DIMENSIONS) {
    answers[dimension] = pickLevel(input.answers?.[dimension]);
  }
  const market = pick(input.market, PASSPORT_MARKETS, "autre");
  const language = pick(input.language, PASSPORT_LANGUAGES, "fr");

  let raw = 0;
  for (const dimension of PASSPORT_DIMENSIONS) {
    raw += (PASSPORT_WEIGHTS[dimension] * answers[dimension]) / 2;
  }
  const criticalMissing = CRITICAL.filter((d) => answers[d] === 0);
  const capped = criticalMissing.length > 0 && raw > CRITICAL_CAP;
  const score = Math.round(capped ? CRITICAL_CAP : raw);

  let levelId = "debut";
  if (score >= 90 && criticalMissing.length === 0) levelId = "pret-declare";
  else if (score >= 70) levelId = "presque-pret";
  else if (score >= 40) levelId = "en-preparation";

  const gaps = PASSPORT_DIMENSIONS.filter((d) => answers[d] < 2)
    .map((dimension) => ({
      dimension,
      level: answers[dimension],
      impact: (PASSPORT_WEIGHTS[dimension] * (2 - answers[dimension])) / 2,
      critical: CRITICAL.includes(dimension),
    }))
    .sort((a, b) => b.impact - a.impact || a.dimension.localeCompare(b.dimension));

  // Offre existante la plus pertinente selon la faiblesse dominante.
  let offerId = "pilot";
  if (gaps.length === 0) offerId = "surveillance";
  else if (gaps[0].dimension === "evidence") offerId = "proofflow";
  else if (gaps[0].dimension === "compliance") offerId = "quote";

  return Object.freeze({
    answers: Object.freeze(answers),
    market,
    language,
    score,
    rawScore: Math.round(raw),
    capped,
    criticalMissing: Object.freeze(criticalMissing),
    levelId,
    gaps: Object.freeze(gaps.map((gap) => Object.freeze(gap))),
    offerId,
    productHref: PRODUCT_HREF_BY_LANGUAGE[language],
    pricesEur: Object.freeze({ pilot: 149, proofflow: 49 }),
    selfDeclared: true,
    certification: false,
    generatedByModel: false,
    revenuePromised: false,
  });
}

const COPY = {
  fr: {
    metaTitle: "DAHKA Trust Passport — confiance transfrontalière | DAHKA",
    metaDescription:
      "Passeport de confiance marchand auto-déclaré : catalogue, prix et devises, langues, retours, preuves et conformité déclarée, score honnête et plan d'action par marché. Pas une certification, prix prouvés uniquement.",
    eyebrow: "DAHKA Trust Passport · Moteur local, aucune donnée envoyée",
    title: "Votre boutique est-elle prête à vendre à l'international ?",
    lead: "Répondez honnêtement sur six dimensions : le moteur, 100 % local et déterministe, calcule un score de préparation auto-déclaré, signale les faiblesses critiques et ordonne un plan d'action pour votre marché cible. Ce n'est pas une certification et rien n'est vérifié par un tiers ; les revenus prouvés de DAHKA sont de 0,00 € au 27 décembre 2026.",
    marketLabel: "Marché cible",
    languageLabel: "Langue du plan",
    resultTitle: "Votre passeport de confiance",
    scoreLabel: "Score de préparation auto-déclaré",
    levelLabel: "Niveau",
    gapsTitle: "À corriger en premier",
    noGaps: "Aucune faiblesse déclarée : maintenez les preuves à jour et mesurez les ventes réelles avant d'élargir.",
    cappedNote:
      "Score plafonné : une dimension critique (catalogue, preuves ou conformité) est déclarée absente. Aucun passeport ne peut être « prêt » dans ce cas.",
    offerLabel: "Offre DAHKA pertinente",
    honestTitle: "Ce que ce passeport n'est pas",
    honestBody:
      "Pas une certification, pas un audit juridique, pas une garantie de ventes. Les réponses sont déclarées par le marchand et ne sont pas vérifiées. La conformité réelle (TVA, douane, droit de la consommation du pays cible) exige un professionnel. Le modèle de monétisation est préparé sur les offres existantes ; aucun prix nouveau n'est inventé et aucun revenu n'est promis.",
    ctaTest: "Tester le catalogue gratuitement",
    ctaQuote: "Demander un devis",
    ctaFonds: "Voir les canaux de fonds",
    backHome: "Accueil",
    footerNote: "Score auto-déclaré, pas une certification.",
    markets: {
      france: "France",
      maghreb: "Maghreb francophone",
      europe: "Europe",
      latam: "Amérique latine",
      lusophone: "Pays lusophones",
      anglophone: "Pays anglophones",
      autre: "Autre marché",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    dimensions: {
      catalogue: "Catalogue propre (SKU, prix, stocks, fiches complètes)",
      pricing: "Prix et devises du marché cible affichés clairement",
      languages: "Fiches et support dans la langue du marché cible",
      returns: "Retours, délais et frais transfrontaliers écrits",
      evidence: "Preuves commerciales complètes (devis, livraison, facture)",
      compliance: "Conformité déclarée (statut, TVA, mentions, données)",
    },
    levels: { 0: "Absent", 1: "Partiel", 2: "Prêt, déclaré" },
    levelNames: {
      debut: "Début — ne pas encore vendre à l'international",
      "en-preparation": "En préparation",
      "presque-pret": "Presque prêt, déclaré",
      "pret-declare": "Prêt, déclaré — à prouver par les ventes",
    },
    offers: {
      pilot: "Pilote Commerce Guardian — 149 € sur devis, puis surveillance 9/19/29 € par mois",
      proofflow: "ProofFlow — 49 €, complétude des preuves commerciales",
      quote: "Devis spécifique — cadrage conformité et preuves avant encaissement",
      surveillance: "Surveillance Commerce Guardian — 9/19/29 € par mois après pilote",
    },
    actions: {
      catalogue: "Testez gratuitement un export de catalogue et corrigez les anomalies critiques.",
      pricing: "Affichez prix, devise, taxes et frais de livraison du marché cible avant le panier.",
      languages: "Traduisez fiches, retours et support ; faites relire par un locuteur.",
      returns: "Écrivez délais, frais de retour et adresse de retour transfrontalière.",
      evidence: "Complétez devis, bon de livraison et facture pour chaque commande.",
      compliance: "Tranchez statut, TVA et mentions avec un professionnel avant le premier encaissement.",
    },
  },
  en: {
    metaTitle: "DAHKA Trust Passport — cross-border trust | DAHKA",
    metaDescription:
      "Self-declared merchant trust passport: catalogue, pricing and currencies, languages, returns, evidence and declared compliance, honest score and action plan by market. Not a certification, proven prices only.",
    eyebrow: "DAHKA Trust Passport · Local engine, no data sent",
    title: "Is your shop ready to sell internationally?",
    lead: "Answer honestly on six dimensions: the engine, 100% local and deterministic, computes a self-declared readiness score, flags critical weaknesses and orders an action plan for your target market. This is not a certification and nothing is third-party verified; DAHKA proven revenue is €0.00 on 27 December 2026.",
    marketLabel: "Target market",
    languageLabel: "Plan language",
    resultTitle: "Your trust passport",
    scoreLabel: "Self-declared readiness score",
    levelLabel: "Level",
    gapsTitle: "Fix first",
    noGaps: "No declared weakness: keep evidence current and measure real sales before expanding.",
    cappedNote:
      "Score capped: a critical dimension (catalogue, evidence or compliance) is declared absent. No passport can be “ready” in that case.",
    offerLabel: "Relevant DAHKA offer",
    honestTitle: "What this passport is not",
    honestBody:
      "Not a certification, not a legal audit, not a sales guarantee. Answers are declared by the merchant and are not verified. Real compliance (VAT, customs, target-country consumer law) requires a professional. Monetisation is prepared on existing offers; no new price is invented and no revenue is promised.",
    ctaTest: "Test the catalogue for free",
    ctaQuote: "Request a quote",
    ctaFonds: "See the fund channels",
    backHome: "Home",
    footerNote: "Self-declared score, not a certification.",
    markets: {
      france: "France",
      maghreb: "French-speaking Maghreb",
      europe: "Europe",
      latam: "Latin America",
      lusophone: "Portuguese-speaking countries",
      anglophone: "English-speaking countries",
      autre: "Other market",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    dimensions: {
      catalogue: "Clean catalogue (SKU, prices, stock, complete listings)",
      pricing: "Target-market prices and currencies shown clearly",
      languages: "Listings and support in the target-market language",
      returns: "Cross-border returns, delays and fees in writing",
      evidence: "Complete commercial evidence (quote, delivery, invoice)",
      compliance: "Declared compliance (status, VAT, notices, data)",
    },
    levels: { 0: "Absent", 1: "Partial", 2: "Ready, declared" },
    levelNames: {
      debut: "Starting out — do not sell internationally yet",
      "en-preparation": "In preparation",
      "presque-pret": "Almost ready, declared",
      "pret-declare": "Ready, declared — to prove through sales",
    },
    offers: {
      pilot: "Commerce Guardian pilot — €149 on quote, then monitoring €9/19/29 per month",
      proofflow: "ProofFlow — €49, commercial evidence completeness",
      quote: "Specific quote — compliance and evidence framing before payment",
      surveillance: "Commerce Guardian monitoring — €9/19/29 per month after pilot",
    },
    actions: {
      catalogue: "Test a catalogue export for free and fix critical anomalies.",
      pricing: "Show target-market price, currency, taxes and shipping before checkout.",
      languages: "Translate listings, returns and support; have a native speaker review.",
      returns: "Write delays, return fees and the cross-border return address.",
      evidence: "Complete quote, delivery note and invoice for every order.",
      compliance: "Settle status, VAT and notices with a professional before first payment.",
    },
  },
  ar: {
    metaTitle: "DAHKA Trust Passport — الثقة عبر الحدود | DAHKA",
    metaDescription:
      "جواز ثقة تاجر مُعلن ذاتيًا: الكتالوج والأسعار والعملات واللغات والإرجاع والأدلة والامتثال المُعلن، نتيجة صادقة وخطة عمل حسب السوق. ليس شهادة، أسعار مثبتة فقط.",
    eyebrow: "DAHKA Trust Passport · محرك محلي، لا تُرسل أي بيانات",
    title: "هل متجرك جاهز للبيع دوليًا؟",
    lead: "أجب بصدق عن ستة أبعاد: المحرك المحلي الحتمي يحسب نتيجة جاهزية مُعلنة ذاتيًا، ويُبرز نقاط الضعف الحرجة، ويرتّب خطة عمل لسوقك المستهدف. هذه ليست شهادة ولا شيء موثّق من طرف ثالث؛ إيرادات DAHKA المثبتة 0,00 € في 27 ديسمبر 2026.",
    marketLabel: "السوق المستهدف",
    languageLabel: "لغة الخطة",
    resultTitle: "جواز الثقة الخاص بك",
    scoreLabel: "نتيجة الجاهزية المُعلنة ذاتيًا",
    levelLabel: "المستوى",
    gapsTitle: "أصلح أولًا",
    noGaps: "لا ضعف مُعلن: حافظ على الأدلة محدثة وقِس المبيعات الحقيقية قبل التوسع.",
    cappedNote:
      "النتيجة محدودة: بُعد حرج (الكتالوج أو الأدلة أو الامتثال) مُعلن غائبًا. لا جواز يمكن أن يكون «جاهزًا» في هذه الحالة.",
    offerLabel: "عرض DAHKA المناسب",
    honestTitle: "ما ليس عليه هذا الجواز",
    honestBody:
      "ليس شهادة ولا تدقيقًا قانونيًا ولا ضمان مبيعات. الإجابات يعلنها التاجر ولا يتم التحقق منها. الامتثال الحقيقي (الضريبة والجمارك وقانون المستهلك في البلد المستهدف) يتطلب مختصًا. نموذج الربح مُحضّر على العروض الموجودة؛ لا سعر جديد مخترع ولا إيراد موعود.",
    ctaTest: "اختبر الكتالوج مجانًا",
    ctaQuote: "اطلب عرض سعر",
    ctaFonds: "شاهد قنوات التمويل",
    backHome: "الرئيسية",
    footerNote: "نتيجة مُعلنة ذاتيًا، ليست شهادة.",
    markets: {
      france: "فرنسا",
      maghreb: "المغرب الناطق بالفرنسية",
      europe: "أوروبا",
      latam: "أمريكا اللاتينية",
      lusophone: "البلدان الناطقة بالبرتغالية",
      anglophone: "البلدان الناطقة بالإنجليزية",
      autre: "سوق آخر",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    dimensions: {
      catalogue: "كتالوج نظيف (SKU والأسعار والمخزون وبطاقات كاملة)",
      pricing: "أسعار وعملات السوق المستهدف معروضة بوضوح",
      languages: "البطاقات والدعم بلغة السوق المستهدف",
      returns: "الإرجاع والآجال والرسوم عبر الحدود مكتوبة",
      evidence: "أدلة تجارية كاملة (عرض سعر وتسليم وفاتورة)",
      compliance: "الامتثال المُعلن (الوضع والضريبة والإشعارات والبيانات)",
    },
    levels: { 0: "غائب", 1: "جزئي", 2: "جاهز، مُعلن" },
    levelNames: {
      debut: "البداية — لا تبع دوليًا بعد",
      "en-preparation": "قيد التحضير",
      "presque-pret": "شبه جاهز، مُعلن",
      "pret-declare": "جاهز، مُعلن — يُثبت بالمبيعات",
    },
    offers: {
      pilot: "تجربة Commerce Guardian — 149 € بعرض سعر، ثم مراقبة 9/19/29 € شهريًا",
      proofflow: "ProofFlow — 49 €، اكتمال الأدلة التجارية",
      quote: "عرض سعر خاص — تأطير الامتثال والأدلة قبل الدفع",
      surveillance: "مراقبة Commerce Guardian — 9/19/29 € شهريًا بعد التجربة",
    },
    actions: {
      catalogue: "اختبر تصدير الكتالوج مجانًا وأصلح الشذوذات الحرجة.",
      pricing: "اعرض سعر السوق المستهدف وعملته وضرائبه وشحنه قبل الدفع.",
      languages: "ترجم البطاقات والإرجاع والدعم؛ واجعل ناطقًا أصليًا يراجع.",
      returns: "اكتب الآجال ورسوم الإرجاع وعنوان الإرجاع عبر الحدود.",
      evidence: "أكمل عرض السعر وسند التسليم والفاتورة لكل طلب.",
      compliance: "احسم الوضع والضريبة والإشعارات مع مختص قبل أول دفع.",
    },
  },
  es: {
    metaTitle: "DAHKA Trust Passport — confianza transfronteriza | DAHKA",
    metaDescription:
      "Pasaporte de confianza comercial autodeclarado: catálogo, precios y divisas, idiomas, devoluciones, pruebas y cumplimiento declarado, puntuación honesta y plan de acción por mercado. No es una certificación, solo precios probados.",
    eyebrow: "DAHKA Trust Passport · Motor local, ningún dato enviado",
    title: "¿Tu tienda está lista para vender internacionalmente?",
    lead: "Responde con honestidad en seis dimensiones: el motor, 100 % local y determinista, calcula una puntuación de preparación autodeclarada, señala las debilidades críticas y ordena un plan de acción para tu mercado objetivo. No es una certificación y nada está verificado por terceros; los ingresos probados de DAHKA son 0,00 € el 27 de diciembre de 2026.",
    marketLabel: "Mercado objetivo",
    languageLabel: "Idioma del plan",
    resultTitle: "Tu pasaporte de confianza",
    scoreLabel: "Puntuación de preparación autodeclarada",
    levelLabel: "Nivel",
    gapsTitle: "Corregir primero",
    noGaps: "Sin debilidad declarada: mantén las pruebas al día y mide ventas reales antes de ampliar.",
    cappedNote:
      "Puntuación limitada: una dimensión crítica (catálogo, pruebas o cumplimiento) está declarada ausente. Ningún pasaporte puede estar «listo» en ese caso.",
    offerLabel: "Oferta DAHKA pertinente",
    honestTitle: "Lo que este pasaporte no es",
    honestBody:
      "No es una certificación, ni una auditoría legal, ni una garantía de ventas. Las respuestas las declara el comerciante y no se verifican. El cumplimiento real (IVA, aduanas, derecho del consumidor del país objetivo) exige un profesional. La monetización está preparada sobre ofertas existentes; no se inventa ningún precio nuevo ni se promete ingreso alguno.",
    ctaTest: "Probar el catálogo gratis",
    ctaQuote: "Pedir un presupuesto",
    ctaFonds: "Ver los canales de fondos",
    backHome: "Inicio",
    footerNote: "Puntuación autodeclarada, no una certificación.",
    markets: {
      france: "Francia",
      maghreb: "Magreb francófono",
      europe: "Europa",
      latam: "América Latina",
      lusophone: "Países lusófonos",
      anglophone: "Países anglófonos",
      autre: "Otro mercado",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    dimensions: {
      catalogue: "Catálogo limpio (SKU, precios, stock, fichas completas)",
      pricing: "Precios y divisas del mercado objetivo claros",
      languages: "Fichas y soporte en el idioma del mercado objetivo",
      returns: "Devoluciones, plazos y gastos transfronterizos por escrito",
      evidence: "Pruebas comerciales completas (presupuesto, entrega, factura)",
      compliance: "Cumplimiento declarado (estatuto, IVA, avisos, datos)",
    },
    levels: { 0: "Ausente", 1: "Parcial", 2: "Listo, declarado" },
    levelNames: {
      debut: "Inicio — aún no vender internacionalmente",
      "en-preparation": "En preparación",
      "presque-pret": "Casi listo, declarado",
      "pret-declare": "Listo, declarado — a probar con ventas",
    },
    offers: {
      pilot: "Piloto Commerce Guardian — 149 € con presupuesto, luego vigilancia 9/19/29 € al mes",
      proofflow: "ProofFlow — 49 €, integridad de pruebas comerciales",
      quote: "Presupuesto específico — encuadre de cumplimiento y pruebas antes del cobro",
      surveillance: "Vigilancia Commerce Guardian — 9/19/29 € al mes tras el piloto",
    },
    actions: {
      catalogue: "Prueba gratis una exportación del catálogo y corrige las anomalías críticas.",
      pricing: "Muestra precio, divisa, impuestos y envío del mercado objetivo antes de pagar.",
      languages: "Traduce fichas, devoluciones y soporte; que lo revise un nativo.",
      returns: "Escribe plazos, gastos de devolución y dirección transfronteriza.",
      evidence: "Completa presupuesto, albarán y factura en cada pedido.",
      compliance: "Decide estatuto, IVA y avisos con un profesional antes del primer cobro.",
    },
  },
  pt: {
    metaTitle: "DAHKA Trust Passport — confiança transfronteiriça | DAHKA",
    metaDescription:
      "Passaporte de confiança comercial autodeclarado: catálogo, preços e moedas, idiomas, devoluções, provas e conformidade declarada, pontuação honesta e plano de ação por mercado. Não é uma certificação, apenas preços provados.",
    eyebrow: "DAHKA Trust Passport · Motor local, nenhum dado enviado",
    title: "A sua loja está pronta para vender internacionalmente?",
    lead: "Responda com honestidade em seis dimensões: o motor, 100 % local e determinista, calcula uma pontuação de preparação autodeclarada, assinala as fraquezas críticas e ordena um plano de ação para o seu mercado-alvo. Não é uma certificação e nada é verificado por terceiros; as receitas provadas da DAHKA são 0,00 € em 27 de dezembro de 2026.",
    marketLabel: "Mercado-alvo",
    languageLabel: "Idioma do plano",
    resultTitle: "O seu passaporte de confiança",
    scoreLabel: "Pontuação de preparação autodeclarada",
    levelLabel: "Nível",
    gapsTitle: "Corrigir primeiro",
    noGaps: "Sem fraqueza declarada: mantenha as provas atualizadas e meça vendas reais antes de expandir.",
    cappedNote:
      "Pontuação limitada: uma dimensão crítica (catálogo, provas ou conformidade) está declarada ausente. Nenhum passaporte pode estar «pronto» nesse caso.",
    offerLabel: "Oferta DAHKA pertinente",
    honestTitle: "O que este passaporte não é",
    honestBody:
      "Não é uma certificação, nem uma auditoria jurídica, nem uma garantia de vendas. As respostas são declaradas pelo comerciante e não são verificadas. A conformidade real (IVA, alfândega, direito do consumidor do país-alvo) exige um profissional. A monetização está preparada sobre ofertas existentes; nenhum preço novo é inventado e nenhuma receita é prometida.",
    ctaTest: "Testar o catálogo gratuitamente",
    ctaQuote: "Pedir um orçamento",
    ctaFonds: "Ver os canais de fundos",
    backHome: "Início",
    footerNote: "Pontuação autodeclarada, não uma certificação.",
    markets: {
      france: "França",
      maghreb: "Magrebe francófono",
      europe: "Europa",
      latam: "América Latina",
      lusophone: "Países lusófonos",
      anglophone: "Países anglófonos",
      autre: "Outro mercado",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    dimensions: {
      catalogue: "Catálogo limpo (SKU, preços, stock, fichas completas)",
      pricing: "Preços e moedas do mercado-alvo claros",
      languages: "Fichas e suporte no idioma do mercado-alvo",
      returns: "Devoluções, prazos e custos transfronteiriços por escrito",
      evidence: "Provas comerciais completas (orçamento, entrega, fatura)",
      compliance: "Conformidade declarada (estatuto, IVA, avisos, dados)",
    },
    levels: { 0: "Ausente", 1: "Parcial", 2: "Pronto, declarado" },
    levelNames: {
      debut: "Início — ainda não vender internacionalmente",
      "en-preparation": "Em preparação",
      "presque-pret": "Quase pronto, declarado",
      "pret-declare": "Pronto, declarado — a provar com vendas",
    },
    offers: {
      pilot: "Piloto Commerce Guardian — 149 € com orçamento, depois vigilância 9/19/29 € por mês",
      proofflow: "ProofFlow — 49 €, integridade das provas comerciais",
      quote: "Orçamento específico — enquadramento de conformidade e provas antes da cobrança",
      surveillance: "Vigilância Commerce Guardian — 9/19/29 € por mês após o piloto",
    },
    actions: {
      catalogue: "Teste gratuitamente uma exportação do catálogo e corrija as anomalias críticas.",
      pricing: "Mostre preço, moeda, impostos e envio do mercado-alvo antes do pagamento.",
      languages: "Traduza fichas, devoluções e suporte; peça revisão a um nativo.",
      returns: "Escreva prazos, custos de devolução e morada transfronteiriça.",
      evidence: "Complete orçamento, guia de entrega e fatura em cada encomenda.",
      compliance: "Decida estatuto, IVA e avisos com um profissional antes da primeira cobrança.",
    },
  },
};

export const TRUST_PASSPORT_COPY = Object.freeze(COPY);

export function getTrustPassportCopy(locale) {
  if (locale === "dz") return COPY.ar;
  return COPY[locale] || COPY.fr;
}
