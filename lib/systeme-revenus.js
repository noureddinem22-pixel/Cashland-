// Système revenus international DAHKA — moteur local déterministe.
// Selon le pays, la langue, le type de marchand et la taille du catalogue,
// il recommande l'offre DAHKA adaptée, le canal d'acquisition gratuit
// prioritaire et un plan d'action. Aucun appel réseau, aucune donnée
// envoyée, aucun revenu promis : les seuls prix cités sont les offres
// prouvées (pilote 149 € sur devis, surveillance 9/19/29 € par mois après
// pilote, ProofFlow 49 €). Revenus prouvés au 27/12/2026 : 0,00 €.

export const SYSTEME_REVENUS_PATH = "/systeme-revenus";
export const SYSTEME_REVENUS_ES_PATH = "/es/sistema-ingresos";
export const SYSTEME_REVENUS_PT_PATH = "/pt/sistema-receitas";

export const REVENUS_COUNTRIES = Object.freeze([
  "france",
  "maghreb",
  "europe",
  "latam",
  "lusophone",
  "anglophone",
  "autre",
]);
export const REVENUS_LANGUAGES = Object.freeze(["fr", "en", "ar", "es", "pt"]);
export const REVENUS_MERCHANT_TYPES = Object.freeze([
  "marchand",
  "agence",
  "documents",
]);
export const REVENUS_CATALOG_SIZES = Object.freeze([
  "petit",
  "moyen",
  "grand",
  "tres-grand",
]);

const TIER_BY_SIZE = Object.freeze({
  petit: "essentiel",
  moyen: "croissance",
  grand: "pro",
  "tres-grand": null,
});

const GUIDE_HREF_BY_LANGUAGE = Object.freeze({
  fr: "/guides",
  en: "/en/guides",
  ar: "/guides",
  es: "/es/guides",
  pt: "/pt/commerce-guardian",
});

const PRODUCT_HREF_BY_LANGUAGE = Object.freeze({
  fr: "/commerce-guardian",
  en: "/commerce-guardian",
  ar: "/commerce-guardian",
  es: "/es/commerce-guardian",
  pt: "/pt/commerce-guardian",
});

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

/**
 * Recommandation déterministe, sans effet de bord.
 * Retourne des identifiants stables ; la copie localisée les présente.
 */
export function recommendRevenuePath(input = {}) {
  const country = pick(input.country, REVENUS_COUNTRIES, "autre");
  const language = pick(input.language, REVENUS_LANGUAGES, "fr");
  const merchantType = pick(input.merchantType, REVENUS_MERCHANT_TYPES, "marchand");
  const catalogSize = pick(input.catalogSize, REVENUS_CATALOG_SIZES, "moyen");

  const tierId = TIER_BY_SIZE[catalogSize];
  let offerId = "pilot";
  let channelId = "guides";
  if (merchantType === "agence") {
    offerId = "partner";
    channelId = "exchange";
  } else if (merchantType === "documents") {
    offerId = "proofflow";
    channelId = "checklist";
  } else if (catalogSize === "tres-grand") {
    offerId = "custom-quote";
    channelId = "badge";
  } else if (country === "maghreb" || language === "ar") {
    channelId = "checklist";
  } else if (language === "es" || language === "pt") {
    channelId = "guides";
  }

  return Object.freeze({
    country,
    language,
    merchantType,
    catalogSize,
    offerId,
    tierId,
    channelId,
    productHref: PRODUCT_HREF_BY_LANGUAGE[language],
    guideHref: GUIDE_HREF_BY_LANGUAGE[language],
    pricesEur: Object.freeze({ pilot: 149, proofflow: 49 }),
    generatedByModel: false,
    revenuePromised: false,
  });
}

const COPY = {
  fr: {
    metaTitle: "Système revenus international DAHKA | DAHKA",
    metaDescription:
      "Moteur local déterministe : selon pays, langue, type de marchand et taille de catalogue, l'offre DAHKA adaptée, le canal gratuit prioritaire et le plan d'action. Prix prouvés uniquement, aucun revenu promis.",
    eyebrow: "Système revenus international · Moteur local, aucune donnée envoyée",
    title: "La bonne offre, le bon canal, dans votre langue",
    lead: "Répondez à quatre questions : le moteur, 100 % local et déterministe, recommande l'offre DAHKA adaptée à votre marché, le canal d'acquisition gratuit à travailler en premier et un plan d'action en quatre étapes. Les seuls prix cités sont les offres prouvées ; aucun revenu n'est promis et les revenus prouvés de DAHKA sont de 0,00 € au 27 décembre 2026.",
    countryLabel: "Votre marché",
    languageLabel: "Votre langue",
    merchantLabel: "Votre profil",
    sizeLabel: "Taille de catalogue",
    resultTitle: "Votre recommandation",
    offerLabel: "Offre adaptée",
    channelLabel: "Canal gratuit prioritaire",
    planTitle: "Plan d'action",
    honestTitle: "Ce que ce système ne promet pas",
    honestBody:
      "Aucun revenu, aucun client et aucun délai ne sont promis. Ce moteur ordonne des actions gratuites et des offres existantes ; il ne prédit pas de ventes. Les programmes d'affiliation et DAHKA Exchange sont préparés mais pas encore actifs, et tout encaissement suppose un devis accepté et un cadre de facturation tranché.",
    ctaTest: "Tester le catalogue gratuitement",
    ctaQuote: "Demander un devis",
    ctaFonds: "Voir les canaux de fonds",
    backHome: "Accueil",
    footerNote: "Moteur local déterministe, aucun revenu promis.",
    countries: {
      france: "France",
      maghreb: "Maghreb francophone",
      europe: "Europe",
      latam: "Amérique latine",
      lusophone: "Pays lusophones",
      anglophone: "Pays anglophones",
      autre: "Autre marché",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    merchants: {
      marchand: "Marchand e-commerce",
      agence: "Agence ou partenaire",
      documents: "Preuves et documents commerciaux",
    },
    sizes: {
      petit: "Jusqu'à 500 références",
      moyen: "501 à 2 000 références",
      grand: "2 001 à 5 000 références",
      "tres-grand": "Plus de 5 000 références",
    },
    offers: {
      pilot: "Pilote Commerce Guardian — 149 € sur devis, puis surveillance au palier adapté",
      partner: "Programme partenaires DAHKA — accès pilote gratuit au lancement, sur devis",
      proofflow: "ProofFlow — 49 €, complétude des preuves commerciales",
      "custom-quote": "Devis spécifique Commerce Guardian — catalogue au-delà de 5 000 références",
    },
    tiers: {
      essentiel: "Surveillance Essentiel — 9 €/mois après le pilote",
      croissance: "Surveillance Croissance — 19 €/mois après le pilote",
      pro: "Surveillance Pro — 29 €/mois après le pilote",
    },
    channels: {
      guides: "Guides SEO gratuits dans votre langue, reliés au test gratuit",
      checklist: "Checklist catalogue gratuite, téléchargeable sans inscription",
      badge: "Badge DAHKA Score auto-déclaré après un test réel",
      exchange: "DAHKA Exchange préparé : mise en relation consentie marchands et agences",
    },
    plan: [
      "Testez gratuitement un export de catalogue et lisez le rapport priorisé.",
      "Corrigez d'abord les anomalies critiques, puis partagez le badge auto-déclaré si le score le permet.",
      "Travaillez le canal gratuit recommandé chaque semaine et mesurez les réponses.",
      "Demandez un devis écrit ; l'encaissement n'intervient qu'après acceptation et cadre de facturation tranché.",
    ],
  },
  en: {
    metaTitle: "DAHKA international revenue system | DAHKA",
    metaDescription:
      "Deterministic local engine: by country, language, merchant type and catalogue size, the right DAHKA offer, the priority free channel and an action plan. Proven prices only, no revenue promised.",
    eyebrow: "International revenue system · Local engine, no data sent",
    title: "The right offer, the right channel, in your language",
    lead: "Answer four questions: the engine, 100% local and deterministic, recommends the DAHKA offer suited to your market, the free acquisition channel to work first and a four-step action plan. The only prices shown are proven offers; no revenue is promised and DAHKA proven revenue is €0.00 on 27 December 2026.",
    countryLabel: "Your market",
    languageLabel: "Your language",
    merchantLabel: "Your profile",
    sizeLabel: "Catalogue size",
    resultTitle: "Your recommendation",
    offerLabel: "Suited offer",
    channelLabel: "Priority free channel",
    planTitle: "Action plan",
    honestTitle: "What this system does not promise",
    honestBody:
      "No revenue, no client and no timeline are promised. This engine orders free actions and existing offers; it does not predict sales. The affiliate programme and DAHKA Exchange are prepared but not yet active, and any payment requires an accepted quote and a settled invoicing framework.",
    ctaTest: "Test the catalogue for free",
    ctaQuote: "Request a quote",
    ctaFonds: "See the fund channels",
    backHome: "Home",
    footerNote: "Deterministic local engine, no revenue promised.",
    countries: {
      france: "France",
      maghreb: "French-speaking Maghreb",
      europe: "Europe",
      latam: "Latin America",
      lusophone: "Portuguese-speaking countries",
      anglophone: "English-speaking countries",
      autre: "Other market",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    merchants: {
      marchand: "E-commerce merchant",
      agence: "Agency or partner",
      documents: "Commercial proof and documents",
    },
    sizes: {
      petit: "Up to 500 references",
      moyen: "501 to 2,000 references",
      grand: "2,001 to 5,000 references",
      "tres-grand": "More than 5,000 references",
    },
    offers: {
      pilot: "Commerce Guardian pilot — €149 on quote, then monitoring at the suited tier",
      partner: "DAHKA partner programme — free pilot access at launch, on quote",
      proofflow: "ProofFlow — €49, commercial proof completeness",
      "custom-quote": "Custom Commerce Guardian quote — catalogue beyond 5,000 references",
    },
    tiers: {
      essentiel: "Essential monitoring — €9/month after the pilot",
      croissance: "Growth monitoring — €19/month after the pilot",
      pro: "Pro monitoring — €29/month after the pilot",
    },
    channels: {
      guides: "Free SEO guides in your language, linked to the free test",
      checklist: "Free catalogue checklist, downloadable without sign-up",
      badge: "Self-declared DAHKA Score badge after a real test",
      exchange: "Prepared DAHKA Exchange: consented merchant and agency introductions",
    },
    plan: [
      "Test a catalogue export for free and read the prioritised report.",
      "Fix critical anomalies first, then share the self-declared badge if the score allows.",
      "Work the recommended free channel every week and measure replies.",
      "Request a written quote; payment only happens after acceptance and a settled invoicing framework.",
    ],
  },
  ar: {
    metaTitle: "نظام DAHKA الدولي للدخل | DAHKA",
    metaDescription:
      "محرك محلي حتمي: حسب البلد واللغة ونوع التاجر وحجم الكتالوج، عرض DAHKA المناسب والقناة المجانية ذات الأولوية وخطة عمل. أسعار مثبتة فقط، لا دخل موعود.",
    eyebrow: "نظام الدخل الدولي · محرك محلي، لا بيانات مُرسلة",
    title: "العرض المناسب، القناة المناسبة، بلغتك",
    lead: "أجب عن أربعة أسئلة: يوصي المحرك، المحلي 100% والحتمي، بعرض DAHKA المناسب لسوقك وقناة الاكتساب المجانية التي تعمل عليها أولًا وخطة عمل من أربع خطوات. الأسعار الوحيدة المعروضة هي عروض مثبتة؛ لا دخل موعود ودخل DAHKA المثبت هو 0,00 € في 27 ديسمبر 2026.",
    countryLabel: "سوقك",
    languageLabel: "لغتك",
    merchantLabel: "ملفك",
    sizeLabel: "حجم الكتالوج",
    resultTitle: "توصيتك",
    offerLabel: "العرض المناسب",
    channelLabel: "القناة المجانية ذات الأولوية",
    planTitle: "خطة العمل",
    honestTitle: "ما لا يعد به هذا النظام",
    honestBody:
      "لا دخل ولا عميل ولا أجل موعود. يرتب هذا المحرك إجراءات مجانية وعروضًا قائمة؛ لا يتنبأ بالمبيعات. برنامج الشراكة وDAHKA Exchange مُحضّران لكن غير مفعّلين بعد، وأي دفع يتطلب عرض سعر مقبولًا وإطار فوترة محسومًا.",
    ctaTest: "اختبر الكتالوج مجانًا",
    ctaQuote: "اطلب عرض سعر",
    ctaFonds: "اطّلع على قنوات الأموال",
    backHome: "الرئيسية",
    footerNote: "محرك محلي حتمي، لا دخل موعود.",
    countries: {
      france: "فرنسا",
      maghreb: "المغرب العربي الناطق بالفرنسية",
      europe: "أوروبا",
      latam: "أمريكا اللاتينية",
      lusophone: "الدول الناطقة بالبرتغالية",
      anglophone: "الدول الناطقة بالإنجليزية",
      autre: "سوق أخرى",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    merchants: {
      marchand: "تاجر تجارة إلكترونية",
      agence: "وكالة أو شريك",
      documents: "أدلة ووثائق تجارية",
    },
    sizes: {
      petit: "حتى 500 مرجع",
      moyen: "501 إلى 2 000 مرجع",
      grand: "2 001 إلى 5 000 مرجع",
      "tres-grand": "أكثر من 5 000 مرجع",
    },
    offers: {
      pilot: "العرض التجريبي Commerce Guardian — 149 € بعرض سعر، ثم مراقبة بالمستوى المناسب",
      partner: "برنامج شركاء DAHKA — وصول تجريبي مجاني عند الإطلاق، بعرض سعر",
      proofflow: "ProofFlow — 49 €، اكتمال الأدلة التجارية",
      "custom-quote": "عرض سعر خاص Commerce Guardian — كتالوج يتجاوز 5 000 مرجع",
    },
    tiers: {
      essentiel: "مراقبة أساسية — 9 €/شهر بعد العرض التجريبي",
      croissance: "مراقبة النمو — 19 €/شهر بعد العرض التجريبي",
      pro: "مراقبة احترافية — 29 €/شهر بعد العرض التجريبي",
    },
    channels: {
      guides: "أدلة SEO مجانية بلغتك، مرتبطة بالاختبار المجاني",
      checklist: "قائمة تحقق كتالوج مجانية، قابلة للتنزيل دون تسجيل",
      badge: "شارة DAHKA Score مُعلنة ذاتيًا بعد اختبار حقيقي",
      exchange: "DAHKA Exchange المُحضّرة: تعارف بموافقة التجار والوكالات",
    },
    plan: [
      "اختبر تصدير كتالوج مجانًا واقرأ التقرير المُرتّب بالأولوية.",
      "صحّح الشذوذات الحرجة أولًا، ثم شارك الشارة المُعلنة ذاتيًا إذا سمحت النتيجة.",
      "اعمل على القناة المجانية الموصى بها كل أسبوع وقِس الردود.",
      "اطلب عرض سعر مكتوبًا؛ لا يحدث الدفع إلا بعد القبول وحسم إطار الفوترة.",
    ],
  },
  es: {
    metaTitle: "Sistema internacional de ingresos DAHKA | DAHKA",
    metaDescription:
      "Motor local determinista: según país, idioma, tipo de comerciante y tamaño de catálogo, la oferta DAHKA adecuada, el canal gratuito prioritario y un plan de acción. Solo precios probados, ningún ingreso prometido.",
    eyebrow: "Sistema internacional de ingresos · Motor local, sin datos enviados",
    title: "La oferta adecuada, el canal adecuado, en tu idioma",
    lead: "Responde a cuatro preguntas: el motor, 100 % local y determinista, recomienda la oferta DAHKA adecuada a tu mercado, el canal gratuito de adquisición prioritario y un plan de acción en cuatro pasos. Los únicos precios mostrados son ofertas probadas; ningún ingreso está prometido y los ingresos probados de DAHKA son de 0,00 € el 27 de diciembre de 2026.",
    countryLabel: "Tu mercado",
    languageLabel: "Tu idioma",
    merchantLabel: "Tu perfil",
    sizeLabel: "Tamaño de catálogo",
    resultTitle: "Tu recomendación",
    offerLabel: "Oferta adecuada",
    channelLabel: "Canal gratuito prioritario",
    planTitle: "Plan de acción",
    honestTitle: "Lo que este sistema no promete",
    honestBody:
      "Ningún ingreso, ningún cliente y ningún plazo están prometidos. Este motor ordena acciones gratuitas y ofertas existentes; no predice ventas. El programa de afiliación y DAHKA Exchange están preparados pero aún no activos, y todo pago exige un presupuesto aceptado y un marco de facturación definido.",
    ctaTest: "Probar el catálogo gratis",
    ctaQuote: "Pedir un presupuesto",
    ctaFonds: "Ver los canales de fondos",
    backHome: "Inicio",
    footerNote: "Motor local determinista, ningún ingreso prometido.",
    countries: {
      france: "Francia",
      maghreb: "Magreb francófono",
      europe: "Europa",
      latam: "América Latina",
      lusophone: "Países lusófonos",
      anglophone: "Países anglófonos",
      autre: "Otro mercado",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    merchants: {
      marchand: "Comerciante de comercio electrónico",
      agence: "Agencia o socio",
      documents: "Pruebas y documentos comerciales",
    },
    sizes: {
      petit: "Hasta 500 referencias",
      moyen: "501 a 2 000 referencias",
      grand: "2 001 a 5 000 referencias",
      "tres-grand": "Más de 5 000 referencias",
    },
    offers: {
      pilot: "Piloto Commerce Guardian — 149 € con presupuesto, luego vigilancia en el nivel adecuado",
      partner: "Programa de socios DAHKA — acceso piloto gratuito en el lanzamiento, con presupuesto",
      proofflow: "ProofFlow — 49 €, integridad de pruebas comerciales",
      "custom-quote": "Presupuesto específico Commerce Guardian — catálogo de más de 5 000 referencias",
    },
    tiers: {
      essentiel: "Vigilancia Esencial — 9 €/mes después del piloto",
      croissance: "Vigilancia Crecimiento — 19 €/mes después del piloto",
      pro: "Vigilancia Pro — 29 €/mes después del piloto",
    },
    channels: {
      guides: "Guías SEO gratuitas en tu idioma, enlazadas a la prueba gratuita",
      checklist: "Lista de verificación de catálogo gratuita, descargable sin registro",
      badge: "Insignia DAHKA Score autodeclarada tras una prueba real",
      exchange: "DAHKA Exchange preparado: presentaciones consentidas de comerciantes y agencias",
    },
    plan: [
      "Prueba gratis una exportación de catálogo y lee el informe priorizado.",
      "Corrige primero las anomalías críticas y comparte la insignia autodeclarada si la puntuación lo permite.",
      "Trabaja el canal gratuito recomendado cada semana y mide las respuestas.",
      "Pide un presupuesto escrito; el pago solo ocurre tras la aceptación y con el marco de facturación definido.",
    ],
  },
  pt: {
    metaTitle: "Sistema internacional de receitas DAHKA | DAHKA",
    metaDescription:
      "Motor local determinista: por país, idioma, tipo de comerciante e tamanho de catálogo, a oferta DAHKA adequada, o canal gratuito prioritário e um plano de ação. Apenas preços provados, nenhuma receita prometida.",
    eyebrow: "Sistema internacional de receitas · Motor local, sem dados enviados",
    title: "A oferta certa, o canal certo, no seu idioma",
    lead: "Responda a quatro perguntas: o motor, 100% local e determinista, recomenda a oferta DAHKA adequada ao seu mercado, o canal gratuito de aquisição prioritário e um plano de ação em quatro passos. Os únicos preços mostrados são ofertas provadas; nenhuma receita é prometida e as receitas provadas da DAHKA são de 0,00 € em 27 de dezembro de 2026.",
    countryLabel: "O seu mercado",
    languageLabel: "O seu idioma",
    merchantLabel: "O seu perfil",
    sizeLabel: "Tamanho do catálogo",
    resultTitle: "A sua recomendação",
    offerLabel: "Oferta adequada",
    channelLabel: "Canal gratuito prioritário",
    planTitle: "Plano de ação",
    honestTitle: "O que este sistema não promete",
    honestBody:
      "Nenhuma receita, nenhum cliente e nenhum prazo são prometidos. Este motor ordena ações gratuitas e ofertas existentes; não prevê vendas. O programa de afiliados e o DAHKA Exchange estão preparados mas ainda não ativos, e qualquer pagamento exige um orçamento aceite e um quadro de faturação definido.",
    ctaTest: "Testar o catálogo gratuitamente",
    ctaQuote: "Pedir um orçamento",
    ctaFonds: "Ver os canais de fundos",
    backHome: "Início",
    footerNote: "Motor local determinista, nenhuma receita prometida.",
    countries: {
      france: "França",
      maghreb: "Magrebe francófono",
      europe: "Europa",
      latam: "América Latina",
      lusophone: "Países lusófonos",
      anglophone: "Países anglófonos",
      autre: "Outro mercado",
    },
    languages: { fr: "Français", en: "English", ar: "العربية", es: "Español", pt: "Português" },
    merchants: {
      marchand: "Comerciante de comércio eletrónico",
      agence: "Agência ou parceiro",
      documents: "Provas e documentos comerciais",
    },
    sizes: {
      petit: "Até 500 referências",
      moyen: "501 a 2 000 referências",
      grand: "2 001 a 5 000 referências",
      "tres-grand": "Mais de 5 000 referências",
    },
    offers: {
      pilot: "Piloto Commerce Guardian — 149 € com orçamento, depois vigilância no nível adequado",
      partner: "Programa de parceiros DAHKA — acesso piloto gratuito no lançamento, com orçamento",
      proofflow: "ProofFlow — 49 €, integridade das provas comerciais",
      "custom-quote": "Orçamento específico Commerce Guardian — catálogo acima de 5 000 referências",
    },
    tiers: {
      essentiel: "Vigilância Essencial — 9 €/mês após o piloto",
      croissance: "Vigilância Crescimento — 19 €/mês após o piloto",
      pro: "Vigilância Pro — 29 €/mês após o piloto",
    },
    channels: {
      guides: "Guias SEO gratuitos no seu idioma, ligados ao teste gratuito",
      checklist: "Lista de verificação de catálogo gratuita, descarregável sem registo",
      badge: "Emblema DAHKA Score autodeclarado após um teste real",
      exchange: "DAHKA Exchange preparado: apresentações consentidas de comerciantes e agências",
    },
    plan: [
      "Teste gratuitamente uma exportação de catálogo e leia o relatório priorizado.",
      "Corrija primeiro as anomalias críticas e partilhe o emblema autodeclarado se a pontuação o permitir.",
      "Trabalhe o canal gratuito recomendado todas as semanas e meça as respostas.",
      "Peça um orçamento escrito; o pagamento só ocorre após aceitação e com o quadro de faturação definido.",
    ],
  },
};

export const SYSTEME_REVENUS_COPY = Object.freeze(COPY);

export function getSystemeRevenusCopy(locale) {
  const lang = ["en", "ar", "es", "pt"].includes(locale)
    ? locale
    : locale === "dz"
      ? "ar"
      : "fr";
  return COPY[lang];
}
