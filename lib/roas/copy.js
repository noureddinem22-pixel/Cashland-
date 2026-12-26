const FR = {
  metaTitle:
    "ROAS CLAIRE 2026 — calcul ROAS, ROI et seuil de rentabilité publicitaire | DAHKA",
  metaDescription:
    "Calculez le ROAS réel de vos campagnes, le ROAS d'équilibre, le CPA et le profit après TVA, COGS, commissions et frais. Multi-campagnes, export CSV, calcul dans le navigateur.",
  eyebrow: "Calculateur local · Publicité et e-commerce",
  title: "ROAS CLAIRE",
  lead: "Le ROAS seul ne dit pas si vous gagnez de l'argent. Entrez budget publicitaire, chiffre d'affaires, coûts et frais : vous obtenez le ROAS réel, le ROAS d'équilibre, le CPA maximal et le profit par campagne.",
  currencyLabel: "Devise",
  params: {
    title: "Paramètres communs",
    hint: "Ces paramètres s'appliquent à toutes les campagnes. Un taux de TVA à 0 correspond à une activité hors TVA ou en franchise.",
    vatLabel: "TVA (%)",
    platformLabel: "Commission plateforme (%)",
    affiliateLabel: "Commission affiliation (%)",
    paymentLabel: "Frais de paiement (%)",
    paymentFixedLabel: "Frais de paiement fixe / commande",
    shippingLabel: "Livraison / commande",
  },
  table: {
    title: "Campagnes",
    hint: "Une ligne par campagne. Le CA est saisi TTC : la TVA est retirée avant le calcul de rentabilité.",
    campaign: "Campagne",
    campaignPlaceholder: "Nom de la campagne",
    adSpend: "Budget pub",
    revenue: "CA TTC",
    cogs: "COGS",
    orders: "Commandes",
    roas: "ROAS HT",
    profit: "Profit",
    remove: "Supprimer",
    add: "Ajouter une campagne",
    total: "Total",
    caption: "Tableau des campagnes avec ROAS et profit calculés",
  },
  kpis: {
    roas: "ROAS HT",
    roasHint: "CA hors taxe ÷ budget publicitaire",
    roasGross: "ROAS TTC",
    roasGrossHint: "CA TTC ÷ budget publicitaire (indicateur des régies)",
    breakeven: "ROAS d'équilibre",
    breakevenHint: "ROAS minimum pour un profit nul",
    profit: "Profit",
    profitHint: "Après TVA, COGS, livraison, commissions et budget pub",
    cpa: "CPA",
    cpaHint: "Budget publicitaire ÷ commandes",
    maxCpa: "CPA maximal",
    maxCpaHint: "Par commande, avant budget publicitaire",
    blendedNote:
      "Les indicateurs globaux sont calculés sur les totaux, pas comme une moyenne des ROAS.",
  },
  flags: {
    NO_AD_SPEND: "Aucun budget publicitaire : le ROAS n'est pas calculable.",
    BELOW_BREAKEVEN_ROAS:
      "ROAS sous le seuil d'équilibre : la campagne perd de l'argent.",
    NEGATIVE_PROFIT: "Profit négatif : le budget publicitaire dépasse la marge.",
    THIN_MARGIN: "Marge avant publicité faible : peu de marge d'erreur.",
    NO_ORDERS: "Aucune commande : CPA, panier et CPA maximal indisponibles.",
    CPA_ABOVE_BREAKEVEN:
      "CPA au-dessus du CPA maximal : vos commandes coûtent trop cher.",
  },
  fieldErrors: {
    ROAS_FIELD_REQUIRED: "Champ requis.",
    ROAS_FIELD_INVALID: "Valeur numérique attendue.",
    ROAS_FIELD_RANGE: "Valeur hors limites.",
    ROAS_CURRENCY_INVALID: "Code devise invalide.",
    ROAS_LINES_INVALID: "Liste de campagnes invalide.",
    ROAS_LINES_REQUIRED: "Ajoutez au moins une campagne.",
    ROAS_LINES_TOO_MANY: "Trop de campagnes (25 maximum).",
    generic: "Vérifiez les champs signalés.",
  },
  actions: {
    copy: "Copier le résumé",
    copied: "Résumé copié",
    csv: "Télécharger le CSV",
    reset: "Réinitialiser",
  },
  summary: {
    title: "Résumé ROAS CLAIRE",
    totals: "Totaux",
    lines: "Campagnes",
    formula: "Formule",
  },
  formulaTitle: "Comment le ROAS d'équilibre est calculé",
  formula:
    "ROAS d'équilibre = CA HT ÷ marge avant publicité. Marge avant publicité = CA HT − COGS − livraison − commissions − frais de paiement. Exemple : 100 € de marge pour 300 € de CA HT donnent un ROAS d'équilibre de 3,00.",
  disclaimer:
    "Outil de calcul : ce n'est pas un conseil en publicité ou en comptabilité. Les résultats dépendent de la qualité de vos données ; vérifiez vos coûts réels et les règles de TVA applicables.",
  faqTitle: "Questions fréquentes sur le ROAS",
  faq: [
    {
      q: "C'est quoi le ROAS exactement ?",
      a: "Le ROAS (return on ad spend) est le chiffre d'affaires généré divisé par le budget publicitaire. Un ROAS de 2 signifie 2 € de chiffre d'affaires pour 1 € dépensé. Il ne dit pas si vous gagnez de l'argent : cela dépend de votre marge.",
    },
    {
      q: "Pourquoi un bon ROAS peut-il être une perte ?",
      a: "Parce que le chiffre d'affaires n'est pas la marge. Après TVA, coûts produits, livraison, commissions et frais de paiement, il peut rester moins que le budget publicitaire. Le ROAS d'équilibre donne le seuil à atteindre.",
    },
    {
      q: "Quel ROAS d'équilibre viser ?",
      a: "ROAS d'équilibre = CA HT ÷ marge avant publicité. Plus votre marge est faible, plus le seuil est élevé. Avec 25 % de marge avant publicité, le seuil est 4,00 ; avec 50 %, il est 2,00.",
    },
    {
      q: "ROAS HT ou ROAS TTC ?",
      a: "Le ROAS HT est plus juste pour la rentabilité, car la TVA collectée ne vous appartient pas. Les régies publicitaires affichent souvent un ROAS TTC. Cet outil montre les deux pour éviter les comparaisons faussées.",
    },
    {
      q: "ROAS, ROI et CPA : quelle différence ?",
      a: "Le ROAS compare le chiffre d'affaires au budget publicitaire. Le ROI compare le profit au budget publicitaire. Le CPA est le coût par commande. Un CPA inférieur au CPA maximal est cohérent avec un profit positif.",
    },
  ],
  backHome: "Accueil",
  backServices: "Prestations",
  backMargin: "Calculateur de marge",
  backVat: "Calculateur de TVA",
  backTools: "Outils",
  footerNote: "Calcul local, aucune donnée envoyée.",
};

const EN = {
  metaTitle: "ROAS calculator 2026 — ROAS, ROI and ad break-even | DAHKA",
  metaDescription:
    "Compute real ROAS, break-even ROAS, CPA and profit after VAT, COGS, platform fees and payment fees. Multi-campaign, CSV export, runs in your browser.",
  eyebrow: "Local calculator · Ads and e-commerce",
  title: "ROAS CLAIRE",
  lead: "ROAS alone does not tell you whether you make money. Enter ad spend, revenue, costs and fees: you get real ROAS, break-even ROAS, maximum CPA and profit per campaign.",
  currencyLabel: "Currency",
  params: {
    title: "Shared settings",
    hint: "These settings apply to every campaign. A 0% VAT rate means no VAT on sales or a VAT-exempt business.",
    vatLabel: "VAT (%)",
    platformLabel: "Platform fee (%)",
    affiliateLabel: "Affiliate fee (%)",
    paymentLabel: "Payment fee (%)",
    paymentFixedLabel: "Fixed payment fee / order",
    shippingLabel: "Shipping / order",
  },
  table: {
    title: "Campaigns",
    hint: "One row per campaign. Revenue is entered gross: VAT is removed before profitability.",
    campaign: "Campaign",
    campaignPlaceholder: "Campaign name",
    adSpend: "Ad spend",
    revenue: "Revenue (gross)",
    cogs: "COGS",
    orders: "Orders",
    roas: "ROAS (net)",
    profit: "Profit",
    remove: "Remove",
    add: "Add a campaign",
    total: "Total",
    caption: "Campaign table with computed ROAS and profit",
  },
  kpis: {
    roas: "ROAS (net)",
    roasHint: "Net revenue ÷ ad spend",
    roasGross: "ROAS (gross)",
    roasGrossHint: "Gross revenue ÷ ad spend (ad platform metric)",
    breakeven: "Break-even ROAS",
    breakevenHint: "Minimum ROAS for zero profit",
    profit: "Profit",
    profitHint: "After VAT, COGS, shipping, fees and ad spend",
    cpa: "CPA",
    cpaHint: "Ad spend ÷ orders",
    maxCpa: "Maximum CPA",
    maxCpaHint: "Per order, before ad spend",
    blendedNote:
      "Top metrics use the totals; they are not an average of campaign ROAS.",
  },
  flags: {
    NO_AD_SPEND: "No ad spend: ROAS cannot be computed.",
    BELOW_BREAKEVEN_ROAS: "ROAS below break-even: the campaign loses money.",
    NEGATIVE_PROFIT: "Negative profit: ad spend exceeds gross profit.",
    THIN_MARGIN: "Thin pre-ads margin: little room for error.",
    NO_ORDERS: "No orders: CPA, AOV and maximum CPA are unavailable.",
    CPA_ABOVE_BREAKEVEN: "CPA above the maximum: orders cost too much.",
  },
  fieldErrors: {
    ROAS_FIELD_REQUIRED: "Required field.",
    ROAS_FIELD_INVALID: "Numeric value expected.",
    ROAS_FIELD_RANGE: "Value out of range.",
    ROAS_CURRENCY_INVALID: "Invalid currency code.",
    ROAS_LINES_INVALID: "Invalid campaign list.",
    ROAS_LINES_REQUIRED: "Add at least one campaign.",
    ROAS_LINES_TOO_MANY: "Too many campaigns (25 maximum).",
    generic: "Check the highlighted fields.",
  },
  actions: {
    copy: "Copy summary",
    copied: "Summary copied",
    csv: "Download CSV",
    reset: "Reset",
  },
  summary: {
    title: "ROAS CLAIRE summary",
    totals: "Totals",
    lines: "Campaigns",
    formula: "Formula",
  },
  formulaTitle: "How break-even ROAS is computed",
  formula:
    "Break-even ROAS = net revenue ÷ gross profit before ads. Gross profit before ads = net revenue − COGS − shipping − platform and affiliate fees − payment fees. Example: €100 of profit on €300 of net revenue gives a break-even ROAS of 3.00.",
  disclaimer:
    "Calculation tool: this is not advertising or accounting advice. Results depend on your data quality; check your real costs and applicable VAT rules.",
  faqTitle: "Frequently asked questions about ROAS",
  faq: [
    {
      q: "What exactly is ROAS?",
      a: "ROAS (return on ad spend) is revenue divided by ad spend. A ROAS of 2 means €2 of revenue for €1 spent. It does not tell you whether you profit: that depends on your margin.",
    },
    {
      q: "Why can a good ROAS lose money?",
      a: "Because revenue is not profit. After VAT, product costs, shipping, platform fees and payment fees, less may be left than the ad spend. Break-even ROAS gives the threshold to reach.",
    },
    {
      q: "Which break-even ROAS should I target?",
      a: "Break-even ROAS = net revenue ÷ pre-ads profit. The thinner the margin, the higher the threshold. With 25% pre-ads margin the threshold is 4.00; with 50% it is 2.00.",
    },
    {
      q: "Net or gross ROAS?",
      a: "Net ROAS is more accurate for profitability because collected VAT is not yours. Ad platforms often show gross ROAS. This tool shows both to avoid skewed comparisons.",
    },
    {
      q: "ROAS, ROI and CPA: what is the difference?",
      a: "ROAS compares revenue to ad spend. ROI compares profit to ad spend. CPA is cost per order. A CPA below the maximum CPA is consistent with a positive profit.",
    },
  ],
  backHome: "Home",
  backServices: "Services",
  backMargin: "Margin calculator",
  backVat: "VAT calculator",
  backTools: "Tools",
  footerNote: "Computed locally, nothing uploaded.",
};

const AR = {
  metaTitle:
    "حاسبة ROAS 2026 — حساب ROAS وROI وحد التعادل الإعلاني | DAHKA",
  metaDescription:
    "احسب ROAS الحقيقي لحملاتك، وROAS التعادل، وتكلفة الطلب، والربح بعد الضريبة والتكاليف والعمولات. حملات متعددة وتصدير CSV وحساب داخل المتصفح.",
  eyebrow: "حاسبة محلية · الإعلان والتجارة الإلكترونية",
  title: "ROAS CLAIRE",
  lead: "ROAS وحده لا يخبرك إن كنت تربح. أدخل ميزانية الإعلان والإيرادات والتكاليف والعمولات لتحصل على ROAS الحقيقي وROAS التعادل وأقصى تكلفة طلب والربح لكل حملة.",
  currencyLabel: "العملة",
  params: {
    title: "إعدادات مشتركة",
    hint: "تُطبق هذه الإعدادات على كل الحملات. نسبة ضريبة 0% تعني نشاطاً بلا ضريبة أو معفى منها.",
    vatLabel: "الضريبة (%)",
    platformLabel: "عمولة المنصة (%)",
    affiliateLabel: "عمولة التسويق بالعمولة (%)",
    paymentLabel: "رسوم الدفع (%)",
    paymentFixedLabel: "رسوم دفع ثابتة لكل طلب",
    shippingLabel: "التوصيل لكل طلب",
  },
  table: {
    title: "الحملات",
    hint: "سطر لكل حملة. تُدخل الإيرادات شاملة الضريبة، وتُطرح الضريبة قبل حساب الربحية.",
    campaign: "الحملة",
    campaignPlaceholder: "اسم الحملة",
    adSpend: "ميزانية الإعلان",
    revenue: "الإيرادات شاملة الضريبة",
    cogs: "تكلفة المنتج",
    orders: "الطلبات",
    roas: "ROAS دون ضريبة",
    profit: "الربح",
    remove: "حذف",
    add: "إضافة حملة",
    total: "الإجمالي",
    caption: "جدول الحملات مع ROAS والربح المحسوبين",
  },
  kpis: {
    roas: "ROAS دون ضريبة",
    roasHint: "الإيرادات دون ضريبة ÷ ميزانية الإعلان",
    roasGross: "ROAS شامل الضريبة",
    roasGrossHint: "الإيرادات شاملة الضريبة ÷ ميزانية الإعلان (مؤشر المنصات)",
    breakeven: "ROAS التعادل",
    breakevenHint: "أدنى ROAS لربح صفر",
    profit: "الربح",
    profitHint: "بعد الضريبة والتكاليف والتوصيل والعمولات وميزانية الإعلان",
    cpa: "تكلفة الطلب",
    cpaHint: "ميزانية الإعلان ÷ الطلبات",
    maxCpa: "أقصى تكلفة طلب",
    maxCpaHint: "لكل طلب، قبل ميزانية الإعلان",
    blendedNote:
      "المؤشرات العامة تُحسب على الإجماليات، وليست متوسطاً لـ ROAS الحملات.",
  },
  flags: {
    NO_AD_SPEND: "لا توجد ميزانية إعلانية: لا يمكن حساب ROAS.",
    BELOW_BREAKEVEN_ROAS: "ROAS تحت حد التعادل: الحملة تخسر مالاً.",
    NEGATIVE_PROFIT: "ربح سلبي: ميزانية الإعلان تتجاوز الهامش.",
    THIN_MARGIN: "هامش ضعيف قبل الإعلان: مجال خطأ ضيق.",
    NO_ORDERS: "لا توجد طلبات: تكلفة الطلب ومتوسط السلة وأقصى تكلفة غير متاحة.",
    CPA_ABOVE_BREAKEVEN:
      "تكلفة الطلب أعلى من الحد الأقصى: الطلبات مكلفة أكثر من اللازم.",
  },
  fieldErrors: {
    ROAS_FIELD_REQUIRED: "حقل مطلوب.",
    ROAS_FIELD_INVALID: "قيمة رقمية مطلوبة.",
    ROAS_FIELD_RANGE: "قيمة خارج الحدود.",
    ROAS_CURRENCY_INVALID: "رمز عملة غير صالح.",
    ROAS_LINES_INVALID: "قائمة حملات غير صالحة.",
    ROAS_LINES_REQUIRED: "أضف حملة واحدة على الأقل.",
    ROAS_LINES_TOO_MANY: "عدد الحملات كبير (25 كحد أقصى).",
    generic: "تحقق من الحقول المشار إليها.",
  },
  actions: {
    copy: "نسخ الملخص",
    copied: "تم نسخ الملخص",
    csv: "تحميل CSV",
    reset: "إعادة التعيين",
  },
  summary: {
    title: "ملخص ROAS CLAIRE",
    totals: "الإجماليات",
    lines: "الحملات",
    formula: "الصيغة",
  },
  formulaTitle: "كيف يُحسب ROAS التعادل",
  formula:
    "ROAS التعادل = الإيرادات دون ضريبة ÷ الهامش قبل الإعلان. الهامش قبل الإعلان = الإيرادات دون ضريبة − تكلفة المنتج − التوصيل − العمولات − رسوم الدفع. مثال: هامش 100 € على إيرادات 300 € دون ضريبة يعطي ROAS تعادل 3,00.",
  disclaimer:
    "أداة حساب: ليست استشارة إعلانية أو محاسبية. النتائج تعتمد على جودة بياناتك؛ تحقق من تكاليفك الحقيقية وقواعد الضريبة المطبقة.",
  faqTitle: "أسئلة شائعة حول ROAS",
  faq: [
    {
      q: "ما هو ROAS بالضبط؟",
      a: "ROAS هو الإيرادات مقسومة على ميزانية الإعلان. ROAS يساوي 2 يعني 2 € إيرادات لكل 1 € مصروف. لا يعني بالضرورة الربح، لأن الربح يعتمد على الهامش.",
    },
    {
      q: "لماذا قد يكون ROAS جيداً وخاسراً؟",
      a: "لأن الإيرادات ليست ربحاً. بعد الضريبة وتكلفة المنتج والتوصيل وعمولات المنصة والدفع، قد يبقى أقل من ميزانية الإعلان. ROAS التعادل يحدد الحد المطلوب.",
    },
    {
      q: "ما ROAS التعادل الذي أستهدفه؟",
      a: "ROAS التعادل = الإيرادات دون ضريبة ÷ الهامش قبل الإعلان. كلما كان الهامش أضعف ارتفع الحد. بهامش 25% الحد 4,00، وبهامش 50% الحد 2,00.",
    },
    {
      q: "ROAS دون ضريبة أم شامل الضريبة؟",
      a: "ROAS دون ضريبة أدق للربحية لأن الضريبة المحصلة ليست لك. منصات الإعلان تعرض غالباً ROAS شاملاً. تعرض الأداة الاثنين لتجنب مقارنات مضللة.",
    },
    {
      q: "ما الفرق بين ROAS وROI وتكلفة الطلب؟",
      a: "ROAS يقارن الإيرادات بميزانية الإعلان. ROI يقارن الربح بميزانية الإعلان. تكلفة الطلب هي الميزانية مقسومة على الطلبات. تكلفة أقل من الحد الأقصى تتوافق مع ربح موجب.",
    },
  ],
  backHome: "الرئيسية",
  backServices: "الخدمات",
  backMargin: "حاسبة الهامش",
  backVat: "حاسبة الضريبة",
  backTools: "الأدوات",
  footerNote: "حساب محلي دون إرسال أي بيانات.",
};

export const ROAS_COPY = Object.freeze({
  fr: FR,
  en: EN,
  ar: AR,
  dz: AR,
});

export function getRoasCopy(locale = "fr") {
  const normalized = String(locale || "fr").toLowerCase();
  return ROAS_COPY[normalized] || ROAS_COPY.fr;
}
