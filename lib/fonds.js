// Générer des fonds DAHKA — consolidation honnête des canaux préparés.
// Chaque canal affiche son état réel et son déclencheur d'activation.
// Revenus prouvés au 28/12/2026 : 0,00 €, aucune vente. Aucun fonds n'est
// promis sur cette page ; les prix cités sont les offres existantes
// (pilote 149 € sur devis, surveillance 9/19/29 € par mois après pilote,
// ProofFlow 49 €). AdSense attend l'approbation Google, l'affiliation et
// DAHKA Exchange sont préparés mais pas actifs, et un remboursement accordé
// de 30,52 € reste à vérifier sur le relevé avant d'être compté.

export const FONDS_PATH = "/generer-fonds";

export const FONDS_CHANNEL_IDS = Object.freeze([
  "pilot",
  "subscriptions",
  "proofflow",
  "adsense",
  "affiliation",
  "exchange",
  "recoverable",
]);

export const FONDS_COPY = Object.freeze({
  fr: {
    metaTitle: "Générer des fonds DAHKA — canaux préparés, état honnête | DAHKA",
    metaDescription:
      "Les canaux de revenus DAHKA consolidés : pilote Commerce Guardian 149 € sur devis, surveillance 9/19/29 € par mois, ProofFlow 49 €, AdSense après approbation, affiliation et Exchange préparés, fonds récupérables en attente. Revenus prouvés : 0,00 €, aucun fonds promis.",
    eyebrow: "Générer des fonds DAHKA · État honnête au 28 décembre 2026",
    title: "Sept canaux préparés, zéro euro promis",
    lead: "Cette page consolide tous les canaux qui pourront générer des fonds pour DAHKA, avec l'état réel de chacun et le déclencheur qui l'activera. Aujourd'hui, les revenus prouvés sont de 0,00 € et aucune vente n'a encore eu lieu : les offres sont prêtes, les paiements attendent un premier client, une approbation ou une vérification. Rien ici ne promet un montant ni un délai.",
    channelsTitle: "Les canaux, leur état, leur déclencheur",
    stateLabel: "État",
    triggerLabel: "Déclencheur d'activation",
    channels: [
      {
        id: "pilot",
        name: "Pilote Commerce Guardian — 149 €",
        state: "Prêt, sur devis accepté par écrit. Lien de paiement vérifié, jamais envoyé en prospection froide, 0 vente. Premier lot de prospection envoyé le 28/12/2026 à 4 marchands sur 5 prévus, réponses en attente.",
        trigger: "Un marchand valide son devis et le cadre de facturation est tranché : le lien est alors envoyé à ce seul client.",
        href: "/commerce-guardian",
        cta: "Tester le catalogue gratuitement",
      },
      {
        id: "subscriptions",
        name: "Surveillance Commerce Guardian — 9 / 19 / 29 € par mois",
        state: "Paliers définis et publiés, aucun abonnement souscrit. Proposé uniquement après un pilote livré.",
        trigger: "Un client pilote demande la surveillance par écrit : le lien d'abonnement du palier choisi est créé à ce moment-là.",
        href: "/tarifs-commerce-guardian",
        cta: "Voir les paliers",
      },
      {
        id: "proofflow",
        name: "ProofFlow — 49 €",
        state: "Produit et prix actifs, page publique en ligne, 0 vente.",
        trigger: "Un premier acheteur sur devis, dans le même cadre de facturation que le pilote.",
        href: "/proofflow",
        cta: "Découvrir ProofFlow",
      },
      {
        id: "adsense",
        name: "Publicité AdSense",
        state: "Fichier ads.txt publié et vérifié sur ce site, examen Google demandé le 28/12/2026, état « en préparation » : aucune publicité affichée, aucun revenu publicitaire.",
        trigger: "L'approbation Google après examen du site et l'ajout des informations de paiement par le propriétaire, puis du trafic réel.",
        href: "/guides",
        cta: "Lire les guides gratuits",
      },
      {
        id: "affiliation",
        name: "Programme d'affiliation DAHKA",
        state: "Préparé, pas encore actif : aucun lien partenaire émis, aucune commission promise ni versée.",
        trigger: "Un premier pilote vendu, un statut de facturation tranché et des conditions signées avec divulgation obligatoire.",
        href: "/affiliation",
        cta: "Voir le programme préparé",
      },
      {
        id: "exchange",
        name: "DAHKA Exchange",
        state: "Place de marché marchands et agences préparée, pas encore active : aucune mise en relation ni commission.",
        trigger: "Des marchands et des agences consentants des deux côtés, avec un modèle de commission écrit avant la première mise en relation.",
        href: "/dahka-exchange",
        cta: "Découvrir Exchange",
      },
      {
        id: "recoverable",
        name: "Fonds récupérables en attente",
        state: "Un remboursement de 30,52 € a été accordé et une note de crédit émise ; son encaissement n'est pas encore prouvé. D'autres demandes restent sans décision chiffrée.",
        trigger: "La vérification du relevé bancaire : si le crédit y figure, le dossier est clos ; sinon, une relance documentée est envoyée avec accord du propriétaire.",
        href: "/partenaires",
        cta: "Rejoindre les partenaires",
      },
    ],
    honestTitle: "Ce que cette page ne promet pas",
    honestBody:
      "Aucun fonds n'est promis, aucun revenu n'est garanti et aucun délai n'est annoncé. Les prix cités sont des offres, pas des ventes. Les canaux préparés ne génèrent rien tant que leur déclencheur n'est pas franchi, et les montants allégués sans preuve source ne sont pas comptés. Chaque euro futur sera annoncé sur preuve datée, jamais avant. La formalité d'immatriculation de l'entreprise a été signée le 28/12/2026 ; son paiement est volontairement en pause et le cadre de facturation sera finalisé avant tout encaissement.",
    ctaQuote: "Demander un devis pilote",
    ctaTest: "Tester gratuitement",
    ctaPartner: "Programme partenaires",
    backHome: "Accueil",
    backServices: "Prestations",
    footerNote: "Canaux préparés, aucun fonds promis sur cette page.",
  },
  en: {
    metaTitle: "Generating DAHKA funds — prepared channels, honest state | DAHKA",
    metaDescription:
      "DAHKA revenue channels consolidated: €149 Commerce Guardian pilot on quote, €9/19/29 monthly monitoring, €49 ProofFlow, AdSense after approval, prepared affiliation and Exchange, recoverable funds pending. Proven revenue: €0.00, no funds promised.",
    eyebrow: "Generating DAHKA funds · Honest state on 28 December 2026",
    title: "Seven prepared channels, zero euros promised",
    lead: "This page consolidates every channel that may generate funds for DAHKA, with the real state of each and the trigger that will activate it. Today, proven revenue is €0.00 and no sale has happened yet: the offers are ready, payments await a first client, an approval or a verification. Nothing here promises an amount or a timeline.",
    channelsTitle: "The channels, their state, their trigger",
    stateLabel: "State",
    triggerLabel: "Activation trigger",
    channels: [
      {
        id: "pilot",
        name: "Commerce Guardian pilot — €149",
        state: "Ready, on a quote accepted in writing. Payment link verified, never sent in cold outreach, 0 sales. First outreach batch sent on 28/12/2026 to 4 of 5 planned merchants, replies pending.",
        trigger: "A merchant approves their quote and the invoicing framework is settled: the link is then sent to that client only.",
        href: "/commerce-guardian",
        cta: "Test the catalogue for free",
      },
      {
        id: "subscriptions",
        name: "Commerce Guardian monitoring — €9 / 19 / 29 per month",
        state: "Tiers defined and published, no subscription taken. Offered only after a delivered pilot.",
        trigger: "A pilot client asks for monitoring in writing: the subscription link for the chosen tier is created then.",
        href: "/tarifs-commerce-guardian",
        cta: "See the tiers",
      },
      {
        id: "proofflow",
        name: "ProofFlow — €49",
        state: "Product and price active, public page online, 0 sales.",
        trigger: "A first buyer on quote, under the same invoicing framework as the pilot.",
        href: "/proofflow",
        cta: "Discover ProofFlow",
      },
      {
        id: "adsense",
        name: "AdSense advertising",
        state: "ads.txt file published and verified on this site, Google review requested on 28/12/2026, status “getting ready”: no ads shown, no advertising revenue.",
        trigger: "Google approval after site review and the owner adding payment information, then real traffic.",
        href: "/en/guides",
        cta: "Read the free guides",
      },
      {
        id: "affiliation",
        name: "DAHKA affiliate programme",
        state: "Prepared, not yet active: no partner link issued, no commission promised or paid.",
        trigger: "A first pilot sold, a settled invoicing status and signed terms with mandatory disclosure.",
        href: "/affiliation",
        cta: "See the prepared programme",
      },
      {
        id: "exchange",
        name: "DAHKA Exchange",
        state: "Merchant and agency marketplace prepared, not yet active: no introduction and no commission.",
        trigger: "Consenting merchants and agencies on both sides, with a commission model written before the first introduction.",
        href: "/dahka-exchange",
        cta: "Discover Exchange",
      },
      {
        id: "recoverable",
        name: "Recoverable funds pending",
        state: "A €30.52 refund was granted and a credit note issued; its receipt is not yet proven. Other requests still have no quantified decision.",
        trigger: "Checking the bank statement: if the credit is there, the file is closed; otherwise a documented follow-up is sent with the owner's agreement.",
        href: "/partenaires",
        cta: "Join the partners",
      },
    ],
    honestTitle: "What this page does not promise",
    honestBody:
      "No funds are promised, no income is guaranteed and no timeline is announced. The prices shown are offers, not sales. Prepared channels generate nothing until their trigger is crossed, and amounts alleged without source proof are not counted. Every future euro will be announced on dated proof, never before. The business registration formality was signed on 28/12/2026; its payment is voluntarily on hold and the invoicing framework will be finalised before any payment is taken.",
    ctaQuote: "Request a pilot quote",
    ctaTest: "Test for free",
    ctaPartner: "Partner programme",
    backHome: "Home",
    backServices: "Services",
    footerNote: "Channels prepared, no funds promised on this page.",
  },
  ar: {
    metaTitle: "توليد أموال DAHKA — قنوات مُحضّرة، حالة صادقة | DAHKA",
    metaDescription:
      "قنوات دخل DAHKA مجمّعة: عرض Commerce Guardian التجريبي 149 € بعرض سعر، مراقبة 9/19/29 € شهريًا، ProofFlow بـ 49 €، AdSense بعد الموافقة، شراكة وExchange مُحضّران، أموال قابلة للاسترداد قيد الانتظار. الدخل المثبت: 0,00 €، لا أموال موعودة.",
    eyebrow: "توليد أموال DAHKA · حالة صادقة في 28 ديسمبر 2026",
    title: "سبع قنوات مُحضّرة، صفر يورو موعود",
    lead: "تجمع هذه الصفحة كل القنوات التي قد تولّد أموالًا لـ DAHKA، مع الحالة الحقيقية لكل قناة والمحرّك الذي سيفعّلها. اليوم، الدخل المثبت هو 0,00 € ولم تحدث أي عملية بيع بعد: العروض جاهزة، والمدفوعات تنتظر أول عميل أو موافقة أو تحقق. لا شيء هنا يعد بمبلغ أو أجل.",
    channelsTitle: "القنوات وحالتها ومحرّكها",
    stateLabel: "الحالة",
    triggerLabel: "محرّك التفعيل",
    channels: [
      {
        id: "pilot",
        name: "العرض التجريبي Commerce Guardian — 149 €",
        state: "جاهز، بعرض سعر مقبول كتابةً. رابط دفع مُتحقق منه، لا يُرسل أبدًا في تواصل بارد، 0 مبيعات. أُرسلت الدفعة الأولى من التواصل في 28/12/2026 إلى 4 تجار من 5 مخططين، والردود قيد الانتظار.",
        trigger: "يوافق تاجر على عرض سعره ويُحسم إطار الفوترة: يُرسل الرابط عندها إلى ذلك العميل فقط.",
        href: "/commerce-guardian",
        cta: "اختبر الكتالوج مجانًا",
      },
      {
        id: "subscriptions",
        name: "مراقبة Commerce Guardian — 9 / 19 / 29 € شهريًا",
        state: "مستويات محددة ومنشورة، لا اشتراك مأخوذ. تُعرض فقط بعد عرض تجريبي مُسلّم.",
        trigger: "يطلب عميل تجريبي المراقبة كتابةً: يُنشأ رابط اشتراك المستوى المختار عندها.",
        href: "/tarifs-commerce-guardian",
        cta: "اطّلع على المستويات",
      },
      {
        id: "proofflow",
        name: "ProofFlow — 49 €",
        state: "المنتج والسعر مفعّلان، الصفحة العامة متاحة، 0 مبيعات.",
        trigger: "أول مشترٍ بعرض سعر، ضمن إطار الفوترة نفسه كالعرض التجريبي.",
        href: "/proofflow",
        cta: "اكتشف ProofFlow",
      },
      {
        id: "adsense",
        name: "إعلانات AdSense",
        state: "ملف ads.txt منشور ومُتحقق منه على هذا الموقع، طُلبت مراجعة Google في 28/12/2026 والحالة «قيد التحضير»: لا إعلانات معروضة، لا دخل إعلاني.",
        trigger: "موافقة Google بعد مراجعة الموقع وإضافة المالك معلومات الدفع، ثم حركة مرور حقيقية.",
        href: "/guides",
        cta: "اقرأ الأدلة المجانية",
      },
      {
        id: "affiliation",
        name: "برنامج شراكة DAHKA بالعمولة",
        state: "مُحضّر، غير مفعّل بعد: لا رابط شريك مُصدر، لا عمولة موعودة أو مدفوعة.",
        trigger: "أول عرض تجريبي مباع ووضع فوترة محسوم وشروط موقعة مع إفصاح إلزامي.",
        href: "/affiliation",
        cta: "اطّلع على البرنامج المُحضّر",
      },
      {
        id: "exchange",
        name: "DAHKA Exchange",
        state: "سوق التجار والوكالات مُحضّرة، غير مفعّلة بعد: لا تعارف ولا عمولة.",
        trigger: "تجار ووكالات موافقون من الطرفين، مع نموذج عمولة مكتوب قبل أول تعارف.",
        href: "/dahka-exchange",
        cta: "اكتشف Exchange",
      },
      {
        id: "recoverable",
        name: "أموال قابلة للاسترداد قيد الانتظار",
        state: "مُنح استرداد بقيمة 30,52 € وصدر إشعار دائن؛ لم يُثبت استلامه بعد. طلبات أخرى ما زالت دون قرار مُرقّم.",
        trigger: "التحقق من كشف الحساب البنكي: إذا وُجد المبلغ أُغلق الملف؛ وإلا أُرسلت متابعة موثقة بموافقة المالك.",
        href: "/partenaires",
        cta: "انضم إلى الشركاء",
      },
    ],
    honestTitle: "ما لا تعد به هذه الصفحة",
    honestBody:
      "لا أموال موعودة، لا دخل مضمون، لا أجل مُعلن. الأسعار المعروضة عروض، ليست مبيعات. القنوات المُحضّرة لا تولّد شيئًا حتى يُعبر محرّكها، والمبالغ المدّعاة دون دليل مصدري لا تُحسب. كل يورو مستقبلي سيُعلن بدليل مؤرخ، لا قبله أبدًا. وُقّعت معاملة تسجيل الشركة في 28/12/2026؛ ودفعها متوقف طوعًا وسيُستكمل إطار الفوترة قبل أي تحصيل.",
    ctaQuote: "اطلب عرض سعر تجريبيًا",
    ctaTest: "اختبر مجانًا",
    ctaPartner: "برنامج الشركاء",
    backHome: "الرئيسية",
    backServices: "الخدمات",
    footerNote: "قنوات مُحضّرة، لا أموال موعودة في هذه الصفحة.",
  },
});

export function getFondsCopy(locale) {
  const lang = locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
  return FONDS_COPY[lang];
}
