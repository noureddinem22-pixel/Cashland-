// DAHKA Exchange — place de marché de confiance préparée, pas encore active.
// Le marchand affiche son badge DAHKA Score (auto-déclaré), l'agence
// partenaire propose ses services de correction catalogue, et DAHKA pourra
// prendre une commission sur les mises en relation réussies quand le modèle
// sera activé par écrit. Aucune transaction, aucune collecte et aucun
// prix nouveau aujourd'hui : les seules offres sont celles déjà publiques
// (test gratuit, pilote accompagné 149 €, programme partenaires).

export const EXCHANGE_PATH = "/dahka-exchange";

export const EXCHANGE_COPY = Object.freeze({
  fr: {
    metaTitle: "DAHKA Exchange — marchands et agences, en confiance | DAHKA",
    metaDescription:
      "DAHKA Exchange prépare la mise en relation entre marchands affichant leur badge DAHKA Score et agences partenaires qui corrigent les catalogues. Modèle préparé, pas encore actif : aucune transaction aujourd'hui.",
    eyebrow: "DAHKA Exchange · Préparé, pas encore actif",
    title: "Le marchand montre son score, l'agence corrige le catalogue",
    lead: "DAHKA Exchange est la place de marché de confiance en préparation : le marchand affiche son badge DAHKA Score, l'agence partenaire propose ses services de correction catalogue, et DAHKA organise la mise en relation. Aujourd'hui, rien n'est vendu ici : la page explique le modèle et recueille les demandes consenties via les formulaires existants.",
    merchantTitle: "Pour les marchands",
    merchantSteps: [
      "Testez votre catalogue gratuitement avec Commerce Guardian (analyse 100 % locale).",
      "Affichez votre badge DAHKA Score : score et date visibles, auto-déclaré, pas une certification.",
      "Si vous voulez être corrigé par une agence partenaire, demandez la mise en relation via le formulaire de services, avec votre consentement explicite.",
    ],
    agencyTitle: "Pour les agences partenaires",
    agencySteps: [
      "Rejoignez le programme partenaires et testez l'outil sur un catalogue client réel.",
      "Proposez vos services de correction : SKU, fiches produits, prix, stocks, images.",
      "Quand Exchange sera actif, les demandes des marchands vous seront transmises avec leur consentement, jamais sans.",
    ],
    modelTitle: "Le modèle de commission, préparé honnêtement",
    modelBody:
      "Le modèle prévu : DAHKA prendra une commission sur les mises en relation réussies, définie par écrit avant la première mission, sans prix inventé aujourd'hui. Les offres actuelles restent le test gratuit, le pilote accompagné à 149 € et le programme partenaires. Aucune commission n'est prélevée tant que le modèle n'est pas activé et accepté par les deux parties.",
    honestTitle: "Limites écrites noir sur blanc",
    honestBody:
      "Exchange est préparé, pas encore actif : pas de compte, pas de paiement, pas de liste d'agences revendiquée, aucun client ni revenu annoncé. Le badge reste auto-déclaré par le test du marchand. La mise en relation ne se fera qu'avec le consentement explicite du marchand et de l'agence, et les conditions seront écrites avant tout engagement.",
    ctaMerchant: "Je suis marchand : demander une mise en relation",
    ctaAgency: "Je suis une agence : programme partenaires",
    ctaTest: "Tester mon catalogue gratuitement",
    backHome: "Accueil",
    backServices: "Prestations",
    footerNote: "Modèle préparé, aucune transaction sur cette page.",
  },
  en: {
    metaTitle: "DAHKA Exchange — merchants and agencies, in trust | DAHKA",
    metaDescription:
      "DAHKA Exchange prepares introductions between merchants showing their DAHKA Score badge and partner agencies that fix catalogues. Model prepared, not yet active: no transaction today.",
    eyebrow: "DAHKA Exchange · Prepared, not yet active",
    title: "The merchant shows the score, the agency fixes the catalogue",
    lead: "DAHKA Exchange is the trust marketplace in preparation: the merchant displays their DAHKA Score badge, the partner agency offers catalogue-fixing services, and DAHKA organises the introduction. Nothing is sold here today: this page explains the model and collects consented requests through the existing forms.",
    merchantTitle: "For merchants",
    merchantSteps: [
      "Test your catalogue for free with Commerce Guardian (100% local analysis).",
      "Display your DAHKA Score badge: score and date visible, self-declared, not a certification.",
      "If you want a partner agency to fix it, request an introduction through the services form, with your explicit consent.",
    ],
    agencyTitle: "For partner agencies",
    agencySteps: [
      "Join the partner programme and test the tool on a real client catalogue.",
      "Offer your fixing services: SKUs, product listings, prices, stock, images.",
      "When Exchange is active, merchant requests will be passed to you with their consent, never without.",
    ],
    modelTitle: "The commission model, prepared honestly",
    modelBody:
      "The planned model: DAHKA will take a commission on successful introductions, defined in writing before the first assignment, with no price invented today. Current offers remain the free test, the €149 guided pilot and the partner programme. No commission is charged until the model is activated and accepted by both parties.",
    honestTitle: "Limits written in black and white",
    honestBody:
      "Exchange is prepared, not yet active: no account, no payment, no claimed agency list, no client or revenue announced. The badge stays self-declared by the merchant's own test. Introductions will only happen with the explicit consent of merchant and agency, and terms will be written before any commitment.",
    ctaMerchant: "I am a merchant: request an introduction",
    ctaAgency: "I am an agency: partner programme",
    ctaTest: "Test my catalogue for free",
    backHome: "Home",
    backServices: "Services",
    footerNote: "Model prepared, no transaction on this page.",
  },
  ar: {
    metaTitle: "DAHKA Exchange — تجار ووكالات، بثقة | DAHKA",
    metaDescription:
      "يُحضّر DAHKA Exchange الربط بين التجار الذين يعرضون شارة DAHKA Score والوكالات الشريكة التي تصلح الكتالوجات. النموذج مُحضّر، غير مفعّل بعد: لا معاملة اليوم.",
    eyebrow: "DAHKA Exchange · مُحضّر، غير مفعّل بعد",
    title: "التاجر يعرض الدرجة، والوكالة تصلح الكتالوج",
    lead: "DAHKA Exchange هو سوق الثقة قيد التحضير: يعرض التاجر شارة DAHKA Score، وتقترح الوكالة الشريكة خدمات إصلاح الكتالوج، وتنظّم DAHKA الربط. لا يُباع شيء هنا اليوم: تشرح الصفحة النموذج وتجمع الطلبات بالموافقة عبر النماذج الحالية.",
    merchantTitle: "للتجار",
    merchantSteps: [
      "اختبر كتالوجك مجانًا مع Commerce Guardian (تحليل محلي 100%).",
      "اعرض شارة DAHKA Score: الدرجة والتاريخ ظاهران، تصريح ذاتي، ليست شهادة.",
      "إذا أردت أن تصلحه وكالة شريكة، اطلب الربط عبر نموذج الخدمات، بموافقتك الصريحة.",
    ],
    agencyTitle: "للوكالات الشريكة",
    agencySteps: [
      "انضم إلى برنامج الشركاء واختبر الأداة على كتالوج عميل حقيقي.",
      "اقترح خدمات الإصلاح: رموز SKU، صفحات المنتجات، الأسعار، المخزون، الصور.",
      "عند تفعيل Exchange، ستُمرَّر طلبات التجار إليك بموافقتهم، أبدًا دونها.",
    ],
    modelTitle: "نموذج العمولة، مُحضّر بصدق",
    modelBody:
      "النموذج المخطط: ستأخذ DAHKA عمولة على عمليات الربط الناجحة، تُحدَّد كتابةً قبل أول مهمة، دون سعر مخترع اليوم. العروض الحالية تبقى الاختبار المجاني والعرض التجريبي المرافق بـ 149 € وبرنامج الشركاء. لا تُقتطع أي عمولة حتى يُفعَّل النموذج ويقبله الطرفان.",
    honestTitle: "حدود مكتوبة بوضوح",
    honestBody:
      "Exchange مُحضّر، غير مفعّل بعد: لا حساب، لا دفع، لا قائمة وكالات مُدّعاة، لا عميل ولا دخل مُعلن. تبقى الشارة تصريحًا ذاتيًا باختبار التاجر. لن يتم الربط إلا بموافقة صريحة من التاجر والوكالة، وستُكتب الشروط قبل أي التزام.",
    ctaMerchant: "أنا تاجر: أطلب الربط",
    ctaAgency: "أنا وكالة: برنامج الشركاء",
    ctaTest: "اختبر كتالوجي مجانًا",
    backHome: "الرئيسية",
    backServices: "الخدمات",
    footerNote: "نموذج مُحضّر، لا معاملة في هذه الصفحة.",
  },
});

export function getExchangeCopy(locale) {
  const lang = locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
  return EXCHANGE_COPY[lang];
}
