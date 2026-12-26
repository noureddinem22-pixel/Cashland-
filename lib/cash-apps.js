// Applications cash DAHKA : source unique des liens croisés et des offres
// honnêtes. Prix uniquement quand ils existent déjà (code ou Stripe) ;
// sinon « sur devis ». Aucun client, aucune vente, aucun résultat inventé.

import { reviewProof } from "./apps/proofflow.js";

const COPY = {
  fr: {
    title: "Les applications DAHKA qui peuvent générer du revenu",
    quoteCta: "Demander un devis (sans engagement)",
    apps: {
      "commerce-guardian": {
        name: "Commerce Guardian",
        description:
          "Diagnostic qualité de catalogue e-commerce : 14 contrôles, score de santé, corrections prioritaires.",
        price: "Test gratuit · pilote 149 € sur devis validé",
      },
      "nexus-business-ai": {
        name: "NEXUS BUSINESS AI",
        description:
          "Qualification et classement de prospects PME, recommandation de plan honnête selon le budget.",
        price: "Outil gratuit · intégration sur devis",
      },
      "nexus-repair-ai": {
        name: "NEXUS REPAIR AI",
        description:
          "Triage d'appareil par règles, sécurité fumée, batterie gonflée et dégât des eaux en priorité.",
        price: "Outil gratuit · intégration sur devis",
      },
      proofflow: {
        name: "PROOFFLOW",
        description:
          "Contrôle des preuves avant livraison : devis, contrat, bon de livraison, facture. Porte bloquée si incomplet.",
        price: "Produit 49 € au catalogue Stripe · 0 vente prouvée",
      },
    },
  },
  en: {
    title: "The DAHKA applications that can generate revenue",
    quoteCta: "Request a quote (no commitment)",
    apps: {
      "commerce-guardian": {
        name: "Commerce Guardian",
        description:
          "E-commerce catalogue quality diagnosis: 14 checks, health score, priority fixes.",
        price: "Free test · €149 pilot on validated quote",
      },
      "nexus-business-ai": {
        name: "NEXUS BUSINESS AI",
        description:
          "SME prospect qualification and ranking, honest plan recommendation based on budget.",
        price: "Free tool · integration on quote",
      },
      "nexus-repair-ai": {
        name: "NEXUS REPAIR AI",
        description:
          "Rule-based device triage, with smoke, swollen battery and water damage safety first.",
        price: "Free tool · integration on quote",
      },
      proofflow: {
        name: "PROOFFLOW",
        description:
          "Proof check before delivery: quote, contract, delivery note, invoice. Gate blocked when incomplete.",
        price: "€49 product in the Stripe catalogue · 0 proven sale",
      },
    },
  },
  ar: {
    title: "تطبيقات DAHKA التي يمكن أن تولّد دخلًا",
    quoteCta: "اطلب عرض سعر (دون التزام)",
    apps: {
      "commerce-guardian": {
        name: "Commerce Guardian",
        description: "تشخيص جودة كتالوج التجارة الإلكترونية: 14 فحصًا ونتيجة صحة وتصحيحات ذات أولوية.",
        price: "اختبار مجاني · تجربة 149 € بعرض سعر معتمد",
      },
      "nexus-business-ai": {
        name: "NEXUS BUSINESS AI",
        description: "تأهيل وترتيب العملاء المحتملين للشركات الصغيرة مع توصية صادقة حسب الميزانية.",
        price: "أداة مجانية · الدمج بعرض سعر",
      },
      "nexus-repair-ai": {
        name: "NEXUS REPAIR AI",
        description: "فرز الأجهزة بالقواعد، مع أولوية السلامة للدخان والبطارية المنتفخة وأضرار المياه.",
        price: "أداة مجانية · الدمج بعرض سعر",
      },
      proofflow: {
        name: "PROOFFLOW",
        description: "فحص الأدلة قبل التسليم: عرض السعر والعقد وسند التسليم والفاتورة. البوابة مغلقة عند النقص.",
        price: "منتج 49 € في كتالوج Stripe · 0 عملية بيع مثبتة",
      },
    },
  },
  es: {
    title: "Las aplicaciones DAHKA que pueden generar ingresos",
    quoteCta: "Solicitar presupuesto (sin compromiso)",
    apps: {
      "commerce-guardian": {
        name: "Commerce Guardian",
        description:
          "Diagnóstico de calidad de catálogo e-commerce: 14 controles, puntuación de salud, correcciones prioritarias.",
        price: "Prueba gratuita · piloto 149 € con presupuesto validado",
      },
      "nexus-business-ai": {
        name: "NEXUS BUSINESS AI",
        description:
          "Cualificación y clasificación de prospectos PYME, recomendación honesta de plan según el presupuesto.",
        price: "Herramienta gratuita · integración con presupuesto",
      },
      "nexus-repair-ai": {
        name: "NEXUS REPAIR AI",
        description:
          "Triaje de dispositivos por reglas, con prioridad de seguridad para humo, batería hinchada y daños por agua.",
        price: "Herramienta gratuita · integración con presupuesto",
      },
      proofflow: {
        name: "PROOFFLOW",
        description:
          "Control de pruebas antes de la entrega: presupuesto, contrato, albarán, factura. Puerta bloqueada si está incompleto.",
        price: "Producto 49 € en el catálogo Stripe · 0 ventas probadas",
      },
    },
  },
  pt: {
    title: "As aplicações DAHKA que podem gerar receitas",
    quoteCta: "Pedir orçamento (sem compromisso)",
    apps: {
      "commerce-guardian": {
        name: "Commerce Guardian",
        description:
          "Diagnóstico de qualidade de catálogo e-commerce: 14 controlos, pontuação de saúde, correções prioritárias.",
        price: "Teste gratuito · piloto 149 € com orçamento validado",
      },
      "nexus-business-ai": {
        name: "NEXUS BUSINESS AI",
        description:
          "Qualificação e classificação de prospetos PME, recomendação honesta de plano segundo o orçamento.",
        price: "Ferramenta gratuita · integração com orçamento",
      },
      "nexus-repair-ai": {
        name: "NEXUS REPAIR AI",
        description:
          "Triagem de dispositivos por regras, com prioridade de segurança para fumo, bateria inchada e danos por água.",
        price: "Ferramenta gratuita · integração com orçamento",
      },
      proofflow: {
        name: "PROOFFLOW",
        description:
          "Controlo de provas antes da entrega: orçamento, contrato, guia de entrega, fatura. Porta bloqueada se incompleto.",
        price: "Produto 49 € no catálogo Stripe · 0 vendas provadas",
      },
    },
  },
};

export const CASH_APP_IDS = Object.freeze([
  "commerce-guardian",
  "nexus-business-ai",
  "nexus-repair-ai",
  "proofflow",
]);

const HREFS = {
  "commerce-guardian": "/commerce-guardian",
  "nexus-business-ai": "/nexus-business-ai",
  "nexus-repair-ai": "/nexus-repair-ai",
  proofflow: "/proofflow",
};

function localeKey(locale) {
  return ["en", "es", "pt"].includes(locale) ? locale : locale === "ar" || locale === "dz" ? "ar" : "fr";
}

export function getCashApps(locale = "fr") {
  const copy = COPY[localeKey(locale)];
  return {
    title: copy.title,
    quoteCta: copy.quoteCta,
    apps: CASH_APP_IDS.map((id) => ({ id, href: HREFS[id], ...copy.apps[id] })),
  };
}

export const PROOFFLOW_COPY = {
  fr: {
    metaTitle: "PROOFFLOW — contrôle des preuves avant livraison | DAHKA",
    metaDescription:
      "Vérifiez devis, contrat, bon de livraison et facture avant de livrer. Porte bloquée si une preuve manque. Produit 49 € au catalogue Stripe, 0 vente prouvée.",
    eyebrow: "DAHKA · PROOFFLOW",
    title: "Ne livrez plus un dossier incomplet",
    lead: "PROOFFLOW contrôle, avant livraison ou validation, que les preuves exigées sont présentes. Libellés français acceptés, complétude en pourcentage, preuves inconnues signalées.",
    exampleTitle: "Exemple démontrable (données fictives)",
    exampleLead:
      "Prestation avec devis, contrat et facture, mais sans bon de livraison :",
    completeLead: "Le même dossier, bon de livraison ajouté :",
    completeness: "Complétude",
    gateBlocked: "Porte : bloquée",
    gatePass: "Porte : ouverte",
    missing: "Manquant",
    proofLabels: { quote: "devis", contract: "contrat", delivery_note: "bon de livraison", invoice: "facture" },
    tryTitle: "Essayez le contrôle",
    tryBody:
      "L'espace applicatif exécute le même moteur, gratuitement et sans compte. Le contrôle porte sur la présence des preuves, pas sur leur validité juridique.",
    tryCta: "Ouvrir l'espace PROOFFLOW",
    offerTitle: "Offre et état réel",
    offer:
      "Un produit ProofFlow à 49 € figure au catalogue Stripe, avec 0 vente prouvée à ce jour. Aucun paiement n'est déclenché depuis cette page : pour un usage d'équipe ou une intégration, demandez un devis, le prix sera défini avec vous. Nous n'annonçons ni client, ni délai, ni résultat.",
    limitsTitle: "Limites honnêtes",
    limits:
      "PROOFFLOW vérifie la présence des preuves déclarées ; il ne lit pas vos documents, ne juge pas leur validité juridique et ne remplace ni un comptable ni un juriste.",
  },
  en: {
    metaTitle: "PROOFFLOW — proof check before delivery | DAHKA",
    metaDescription:
      "Check quote, contract, delivery note and invoice before delivering. Gate blocked when a proof is missing. €49 product in the Stripe catalogue, 0 proven sale.",
    eyebrow: "DAHKA · PROOFFLOW",
    title: "Stop delivering incomplete files",
    lead: "PROOFFLOW checks, before delivery or sign-off, that the required proofs are present. French labels accepted, completeness percentage, unknown proofs flagged.",
    exampleTitle: "Demonstrable example (fictional data)",
    exampleLead: "A service with quote, contract and invoice, but no delivery note:",
    completeLead: "The same file, delivery note added:",
    completeness: "Completeness",
    gateBlocked: "Gate: blocked",
    gatePass: "Gate: open",
    missing: "Missing",
    proofLabels: { quote: "quote", contract: "contract", delivery_note: "delivery note", invoice: "invoice" },
    tryTitle: "Try the check",
    tryBody:
      "The app workspace runs the same engine, free and without an account. The check covers proof presence, not legal validity.",
    tryCta: "Open the PROOFFLOW workspace",
    offerTitle: "Offer and real status",
    offer:
      "A €49 ProofFlow product is listed in the Stripe catalogue, with 0 proven sale so far. No payment is triggered from this page: for team use or integration, request a quote and the price will be agreed with you. We claim no customer, no turnaround and no outcome.",
    limitsTitle: "Honest limits",
    limits:
      "PROOFFLOW checks the presence of declared proofs; it does not read your documents, judge their legal validity, or replace an accountant or a lawyer.",
  },
  ar: {
    metaTitle: "PROOFFLOW — فحص الأدلة قبل التسليم | DAHKA",
    metaDescription:
      "تحقق من عرض السعر والعقد وسند التسليم والفاتورة قبل التسليم. البوابة مغلقة عند نقص دليل. منتج 49 € في كتالوج Stripe، 0 عملية بيع مثبتة.",
    eyebrow: "DAHKA · PROOFFLOW",
    title: "توقف عن تسليم ملفات ناقصة",
    lead: "يفحص PROOFFLOW قبل التسليم أو الاعتماد أن الأدلة المطلوبة موجودة، مع نسبة اكتمال وتنبيه بالأدلة غير المعروفة.",
    exampleTitle: "مثال قابل للعرض (بيانات خيالية)",
    exampleLead: "خدمة بعرض سعر وعقد وفاتورة، دون سند تسليم:",
    completeLead: "الملف نفسه بعد إضافة سند التسليم:",
    completeness: "الاكتمال",
    gateBlocked: "البوابة: مغلقة",
    gatePass: "البوابة: مفتوحة",
    missing: "الناقص",
    proofLabels: { quote: "عرض السعر", contract: "العقد", delivery_note: "سند التسليم", invoice: "الفاتورة" },
    tryTitle: "جرّب الفحص",
    tryBody: "مساحة التطبيق تشغّل المحرك نفسه مجانًا ودون حساب. الفحص يخص وجود الأدلة لا صلاحيتها القانونية.",
    tryCta: "افتح مساحة PROOFFLOW",
    offerTitle: "العرض والحالة الحقيقية",
    offer:
      "يوجد منتج ProofFlow بسعر 49 € في كتالوج Stripe، مع 0 عملية بيع مثبتة حتى الآن. لا يتم أي دفع من هذه الصفحة: لاستعمال فريق أو دمج، اطلب عرض سعر وسيُحدد الثمن معك. لا ندّعي عميلًا ولا أجلًا ولا نتيجة.",
    limitsTitle: "حدود صادقة",
    limits:
      "يتحقق PROOFFLOW من وجود الأدلة المعلنة؛ لا يقرأ مستنداتك ولا يحكم على صلاحيتها القانونية ولا يعوّض محاسبًا أو محاميًا.",
  },
};

export function getProofFlowCopy(locale = "fr") {
  return PROOFFLOW_COPY[localeKey(locale)];
}

// Exemple public démontrable, calculé par le moteur réel sur données fictives.
export function buildProofFlowExample() {
  const incomplete = reviewProof({
    deliverable: "service",
    proofs: ["devis", "contrat", "facture"],
  });
  const complete = reviewProof({
    deliverable: "service",
    proofs: ["devis", "contrat", "bon de livraison", "facture"],
  });
  return { incomplete, complete };
}
