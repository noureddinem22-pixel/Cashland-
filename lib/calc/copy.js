// Copy for the /lib/calc calculators. Every calculator exposes the same shape so
// the shared page and client can render any of them. `dz` reuses the Arabic copy,
// like /marge, /tva and /roas.

const SHARED = {
  fr: {
    tools: "Tous les outils",
    pricing: "Voir les offres",
    backHome: "Accueil",
    currencyLabel: "Devise",
    reset: "Valeurs d'exemple",
    disclaimer:
      "Aide au calcul, pas un conseil comptable, fiscal ou juridique. Vérifiez les taux, les frais et les règles qui s'appliquent à votre situation.",
    footerNote: "Calcul local, aucune donnée envoyée.",
    errorTitle: "Vérifiez la saisie",
    INVALID_NUMBER: "Valeur numérique attendue.",
    OUT_OF_RANGE: "Valeur hors des bornes acceptées.",
  },
  en: {
    tools: "All tools",
    pricing: "See plans",
    backHome: "Home",
    currencyLabel: "Currency",
    reset: "Example values",
    disclaimer:
      "A calculation aid, not accounting, tax or legal advice. Check the rates, fees and rules that apply to you.",
    footerNote: "Calculated locally, no data sent.",
    errorTitle: "Check your input",
    INVALID_NUMBER: "A number is expected here.",
    OUT_OF_RANGE: "Value outside the accepted range.",
  },
  ar: {
    tools: "كل الأدوات",
    pricing: "الأسعار",
    backHome: "الرئيسية",
    currencyLabel: "العملة",
    reset: "قيم المثال",
    disclaimer:
      "مساعدة حسابية وليست استشارة محاسبية أو جبائية أو قانونية. تحقق من الأسعار والرسوم والقواعد المطبقة عليك.",
    footerNote: "الحساب يجري محليًا، دون إرسال أي بيانات.",
    errorTitle: "تحقق من المدخلات",
    INVALID_NUMBER: "يجب إدخال رقم.",
    OUT_OF_RANGE: "القيمة خارج المجال المقبول.",
  },
};

SHARED.dz = SHARED.ar;

const TOOLS = {
  "prix-de-vente": {
    name: "PRIX DE VENTE",
    fr: {
      metaTitle: "Prix de vente : fixer le prix qui laisse la marge visée | DAHKA",
      metaDescription:
        "Calculez le prix de vente TTC à partir du coût, du port, des frais de plateforme et de la TVA, pour obtenir la marge nette visée. Gratuit, sans inscription, calcul local.",
      eyebrow: "Tarification",
      title: "Quel prix afficher pour garder votre marge ?",
      lead: "Partez du coût réel et de la marge que vous visez, pas de l'intuition. L'outil renvoie le prix TTC à afficher, la TVA qu'il contient et le prix en dessous duquel vous vendez à perte.",
      fields: {
        cost: "Coût d'achat (par unité)",
        shipping: "Livraison à votre charge",
        feePct: "Frais plateforme (% du prix TTC)",
        vatPct: "TVA (%)",
        marginPct: "Marge nette visée (% du prix HT)",
      },
      outputs: {
        priceTtc: "Prix de vente TTC conseillé",
        priceHt: "Prix hors taxes",
        vatAmount: "TVA contenue",
        feesAmount: "Frais plateforme",
        netMargin: "Marge nette",
        breakevenTtc: "Prix de vente à l'équilibre",
        markupPct: "Taux de marge (sur le coût)",
        marginOnPricePct: "Taux de marque (sur le prix HT)",
      },
      flags: {
        FEES_ABOVE_REVENUE:
          "Vos frais dépassent ce que rapporte le prix hors taxes : aucun prix ne peut couvrir le coût.",
        UNIT_ECONOMICS_IMPOSSIBLE:
          "Cette marge est inatteignable avec ces frais : réduisez la marge visée ou les frais.",
      },
      faqTitle: "Questions fréquentes",
      faq: [
        {
          q: "Taux de marge ou taux de marque ?",
          a: "Le taux de marge rapporte la marge au coût (marge ÷ coût), le taux de marque la rapporte au prix hors taxes (marge ÷ prix HT). Les confondre fait vendre à perte : 25 % de marque sur un coût de 12 € ne fait pas 25 € de marge.",
        },
        {
          q: "La TVA se retire-t-elle en multipliant par (1 − taux) ?",
          a: "Non. La TVA est déjà contenue dans le prix TTC : le prix hors taxes vaut prix TTC ÷ (1 + taux). Multiplier par 1 − 20 % surestime le prix HT et donc la marge.",
        },
        {
          q: "À quoi sert le prix à l'équilibre ?",
          a: "C'est le prix qui ne laisse aucune marge après coût et frais. Il sert de plancher : en dessous, chaque vente vous coûte de l'argent même si elle est payée.",
        },
      ],
    },
    en: {
      metaTitle: "Selling price: set the price that keeps your target margin | DAHKA",
      metaDescription:
        "Turn cost, shipping, platform fees and VAT into the gross selling price that delivers your target net margin. Free, no sign-up, calculated locally.",
      eyebrow: "Pricing",
      title: "Which price keeps your margin?",
      lead: "Start from the real landed cost and the margin you actually want, not from a hunch. The tool returns the gross price to display, the VAT it contains and the floor price below which every sale loses money.",
      fields: {
        cost: "Purchase cost (per unit)",
        shipping: "Shipping you pay",
        feePct: "Platform fee (% of the gross price)",
        vatPct: "VAT (%)",
        marginPct: "Target net margin (% of the net price)",
      },
      outputs: {
        priceTtc: "Recommended gross price",
        priceHt: "Net price (VAT excluded)",
        vatAmount: "VAT included",
        feesAmount: "Platform fees",
        netMargin: "Net margin",
        breakevenTtc: "Break-even price",
        markupPct: "Markup on cost",
        marginOnPricePct: "Margin on the net price",
      },
      flags: {
        FEES_ABOVE_REVENUE:
          "Fees exceed what the net price earns: no price can cover the cost.",
        UNIT_ECONOMICS_IMPOSSIBLE:
          "That margin is unreachable with these fees: lower the target margin or the fees.",
      },
      faqTitle: "Frequent questions",
      faq: [
        {
          q: "Markup or margin?",
          a: "Markup compares profit to cost (profit ÷ cost); margin compares it to the net selling price (profit ÷ net price). Mixing them up loses money: a 25 % margin on a 12 € cost is not 25 € of profit.",
        },
        {
          q: "Is VAT removed by multiplying by (1 − rate)?",
          a: "No. VAT is already inside the gross price, so the net price is gross ÷ (1 + rate). Multiplying by 1 − 20 % overstates the net price, and therefore the margin.",
        },
        {
          q: "What is the break-even price for?",
          a: "It leaves no margin after cost and fees. It is a floor: below it, every sale costs you money even when the customer pays.",
        },
      ],
    },
    ar: {
      metaTitle: "سعر البيع: احسب السعر الذي يحافظ على هامشك | DAHKA",
      metaDescription:
        "احسب سعر البيع مع الضريبة انطلاقًا من التكلفة والتوصيل وعمولة المنصة والضريبة، للحصول على الهامش الصافي المستهدف. مجاني وبدون تسجيل وحساب محلي.",
      eyebrow: "التسعير",
      title: "أي سعر تعرض للحفاظ على هامشك؟",
      lead: "ابدأ من التكلفة الحقيقية والهامش الذي تريده، لا من التقدير. تعرض الأداة سعر البيع مع الضريبة، والضريبة التي يحتويها، والسعر الذي تحته تبيع بخسارة.",
      fields: {
        cost: "تكلفة الشراء (للوحدة)",
        shipping: "التوصيل على حسابك",
        feePct: "عمولة المنصة (% من السعر مع الضريبة)",
        vatPct: "الضريبة (%)",
        marginPct: "الهامش الصافي المستهدف (% من السعر دون ضريبة)",
      },
      outputs: {
        priceTtc: "سعر البيع المقترح مع الضريبة",
        priceHt: "السعر دون ضريبة",
        vatAmount: "الضريبة المتضمنة",
        feesAmount: "عمولة المنصة",
        netMargin: "الهامش الصافي",
        breakevenTtc: "سعر التعادل",
        markupPct: "نسبة الربح على التكلفة",
        marginOnPricePct: "نسبة الهامش من السعر دون ضريبة",
      },
      flags: {
        FEES_ABOVE_REVENUE:
          "الرسوم تتجاوز ما يدرّه السعر دون ضريبة: لا يوجد سعر يغطي التكلفة.",
        UNIT_ECONOMICS_IMPOSSIBLE:
          "هذا الهامش غير قابل للتحقيق مع هذه الرسوم: خفّض الهامش أو الرسوم.",
      },
      faqTitle: "أسئلة متكررة",
      faq: [
        {
          q: "ما الفرق بين نسبة الربح ونسبة الهامش؟",
          a: "نسبة الربح تُقارن الربح بالتكلفة، ونسبة الهامش تُقارنه بسعر البيع دون ضريبة. الخلط بينهما يؤدي إلى البيع بخسارة.",
        },
        {
          q: "هل تُحذف الضريبة بالضرب في (1 − النسبة)؟",
          a: "لا. الضريبة مضمّنة في السعر النهائي، والسعر دون ضريبة يساوي السعر مع الضريبة ÷ (1 + النسبة).",
        },
        {
          q: "ما فائدة سعر التعادل؟",
          a: "هو السعر الذي لا يترك أي هامش بعد التكلفة والرسوم، ويُستخدم كحد أدنى: تحته كل عملية بيع تخسر.",
        },
      ],
    },
  },

  cod: {
    name: "COD RENTABLE",
    fr: {
      metaTitle: "Paiement à la livraison : profit réel par colis | DAHKA",
      metaDescription:
        "Calculez le profit réel d'une commande en paiement à la livraison : colis livrés, colis retournés, frais et coût produit, et le taux de confirmation à l'équilibre. Gratuit.",
      eyebrow: "Commerce",
      title: "Le paiement à la livraison est-il rentable ?",
      lead: "En COD, vous payez le produit et l'expédition dès le départ et vous n'encaissez que sur les colis livrés. Le taux de confirmation décide de tout : voici le profit par colis expédié et le seuil sous lequel vous travaillez à perte.",
      fields: {
        price: "Prix encaissé à la livraison",
        confPct: "Taux de confirmation (%)",
        productCost: "Coût produit",
        shipCost: "Frais d'expédition",
        returnCost: "Coût d'un colis retourné",
        feePct: "Frais transporteur / COD (% encaissé)",
      },
      outputs: {
        profitPerShipped: "Profit par colis expédié",
        profitPerDelivered: "Profit par colis livré",
        revenuePer100: "Encaissé pour 100 colis expédiés",
        costPer100: "Coût pour 100 colis expédiés",
        profitPer100: "Profit pour 100 colis expédiés",
        breakevenConfPct: "Taux de confirmation à l'équilibre",
      },
      flags: {
        PROFIT_NEGATIVE:
          "À ce taux de confirmation, chaque colis expédié vous coûte de l'argent.",
        BELOW_BREAKEVEN_CONFIRMATION:
          "Vous êtes sous le taux de confirmation à l'équilibre : le volume ne sauve pas un colis perdant.",
        NO_REVENUE:
          "Le prix encaissé ne couvre pas les frais : aucun taux de confirmation ne rend l'opération rentable.",
      },
      faqTitle: "Questions fréquentes",
      faq: [
        {
          q: "Pourquoi compter les retours dans le coût ?",
          a: "Un colis refusé coûte l'aller, souvent le retour, et ne rapporte rien. Les ignorer fait croire à une marge qui n'existe pas.",
        },
        {
          q: "Quel taux de confirmation est normal ?",
          a: "Il dépend du produit, du média et du pays. Mesurez le vôtre et comparez-le au seuil affiché ici plutôt qu'à une moyenne.",
        },
        {
          q: "Le COD est-il plus rentable que le paiement en ligne ?",
          a: "Pas automatiquement : le COD convertit souvent mieux mais paie les retours. Comparez le profit par colis expédié des deux canaux.",
        },
      ],
    },
    en: {
      metaTitle: "Cash on delivery: the real profit per parcel | DAHKA",
      metaDescription:
        "Work out the real profit of a cash-on-delivery order: delivered parcels, returned parcels, fees and product cost, plus the break-even confirmation rate. Free.",
      eyebrow: "Commerce",
      title: "Is cash on delivery actually profitable?",
      lead: "With COD you pay for the product and the outbound shipping upfront and only collect on delivered parcels. The confirmation rate decides everything: here is the profit per shipped parcel and the threshold below which you lose money.",
      fields: {
        price: "Amount collected on delivery",
        confPct: "Confirmation rate (%)",
        productCost: "Product cost",
        shipCost: "Outbound shipping",
        returnCost: "Cost of a returned parcel",
        feePct: "Carrier / COD fee (% collected)",
      },
      outputs: {
        profitPerShipped: "Profit per shipped parcel",
        profitPerDelivered: "Profit per delivered parcel",
        revenuePer100: "Collected for 100 parcels shipped",
        costPer100: "Cost for 100 parcels shipped",
        profitPer100: "Profit for 100 parcels shipped",
        breakevenConfPct: "Break-even confirmation rate",
      },
      flags: {
        PROFIT_NEGATIVE: "At this confirmation rate, every shipped parcel costs you money.",
        BELOW_BREAKEVEN_CONFIRMATION:
          "You are below the break-even confirmation rate: volume does not rescue a losing parcel.",
        NO_REVENUE:
          "The collected price does not cover the fees: no confirmation rate makes this profitable.",
      },
      faqTitle: "Frequent questions",
      faq: [
        {
          q: "Why count returns in the cost?",
          a: "A refused parcel costs the outbound trip, often the return trip, and earns nothing. Ignoring it hides a margin that does not exist.",
        },
        {
          q: "What confirmation rate is normal?",
          a: "It depends on the product, the traffic source and the country. Measure yours and compare it with the threshold shown here, not with an average.",
        },
        {
          q: "Is COD more profitable than online payment?",
          a: "Not automatically: COD often converts better but pays for returns. Compare the profit per shipped parcel of both channels.",
        },
      ],
    },
    ar: {
      metaTitle: "الدفع عند الاستلام: الربح الحقيقي لكل طرد | DAHKA",
      metaDescription:
        "احسب الربح الحقيقي لطلبية بالدفع عند الاستلام: الطرود المسلّمة والمرتجعة والرسوم وتكلفة المنتج، ونسبة التأكيد عند نقطة التعادل. مجاني.",
      eyebrow: "التجارة",
      title: "هل الدفع عند الاستلام مربح فعلًا؟",
      lead: "في الدفع عند الاستلام تدفع ثمن المنتج والشحن مسبقًا ولا تقبض إلا على الطرود المسلّمة. نسبة التأكيد تحدد كل شيء: هنا الربح لكل طرد مشحون والحد الذي تحته تعمل بخسارة.",
      fields: {
        price: "المبلغ المقبوض عند التسليم",
        confPct: "نسبة التأكيد (%)",
        productCost: "تكلفة المنتج",
        shipCost: "تكلفة الشحن",
        returnCost: "تكلفة الطرد المرتجع",
        feePct: "رسوم الناقل / الدفع عند الاستلام (% من المقبوض)",
      },
      outputs: {
        profitPerShipped: "الربح لكل طرد مشحون",
        profitPerDelivered: "الربح لكل طرد مسلّم",
        revenuePer100: "المقبوض مقابل 100 طرد مشحون",
        costPer100: "التكلفة مقابل 100 طرد مشحون",
        profitPer100: "الربح مقابل 100 طرد مشحون",
        breakevenConfPct: "نسبة التأكيد عند التعادل",
      },
      flags: {
        PROFIT_NEGATIVE: "بهذه النسبة، كل طرد مشحون يكلفك مالًا.",
        BELOW_BREAKEVEN_CONFIRMATION:
          "أنت تحت نسبة التأكيد عند التعادل: الحجم لا ينقذ طردًا خاسرًا.",
        NO_REVENUE: "المبلغ المقبوض لا يغطي الرسوم: لا نسبة تجعل العملية مربحة.",
      },
      faqTitle: "أسئلة متكررة",
      faq: [
        {
          q: "لماذا تُحسب المرتجعات ضمن التكلفة؟",
          a: "الطرد المرفوض يكلف رحلة الذهاب وغالبًا الإياب ولا يدرّ شيئًا. تجاهله يُظهر هامشًا غير موجود.",
        },
        {
          q: "ما نسبة التأكيد الطبيعية؟",
          a: "تختلف حسب المنتج ومصدر الزيارات والبلد. قِس نسبتك وقارنها بالحد المعروض هنا لا بمتوسط.",
        },
        {
          q: "هل الدفع عند الاستلام أربح من الدفع الإلكتروني؟",
          a: "ليس تلقائيًا: الدفع عند الاستلام يحوّل أفضل غالبًا لكنه يدفع ثمن المرتجعات. قارن الربح لكل طرد مشحون في القناتين.",
        },
      ],
    },
  },

  "commission-affiliation": {
    name: "COMMISSION AFFILIATION",
    fr: {
      metaTitle: "Commission d'affiliation : revenu net, EPC et objectif | DAHKA",
      metaDescription:
        "Calculez votre commission nette après remboursements, votre gain par clic (EPC) et le nombre de clics nécessaires pour atteindre votre objectif de revenu. Gratuit, sans compte.",
      eyebrow: "Affiliation",
      title: "Combien rapporte vraiment votre lien d'affiliation ?",
      lead: "Une commission affichée n'est pas un revenu : les remboursements, le taux de conversion et le volume de clics décident. L'outil renvoie la commission nette par vente, le gain par clic et le trafic nécessaire pour votre objectif.",
      fields: {
        price: "Prix du produit",
        commissionPct: "Taux de commission (%)",
        conversionPct: "Taux de conversion visiteur → vente (%)",
        clicks: "Clics sur le lien",
        refundPct: "Taux de remboursement (%)",
        target: "Objectif de revenu",
      },
      outputs: {
        commissionPerSale: "Commission par vente",
        netPerSale: "Commission nette après remboursements",
        sales: "Ventes attendues",
        revenue: "Revenu attendu",
        epc: "Gain par clic (EPC)",
        salesForTarget: "Ventes nécessaires à l'objectif",
        clicksForTarget: "Clics nécessaires à l'objectif",
      },
      flags: {
        NO_COMMISSION: "Ce taux de commission ne produit aucun revenu.",
        TARGET_UNREACHABLE:
          "Objectif inatteignable : la commission nette par vente est nulle.",
      },
      faqTitle: "Questions fréquentes",
      faq: [
        {
          q: "Qu'est-ce que l'EPC ?",
          a: "L'EPC (earnings per click) est ce que rapporte un clic en moyenne : revenu total ÷ clics. C'est la métrique qui permet de comparer deux programmes ou deux pages, ce que le taux de commission seul ne fait pas.",
        },
        {
          q: "Pourquoi déduire les remboursements ?",
          a: "Une commission annulée après retour produit ne sera pas payée. Le revenu net est celui sur lequel vous pouvez compter.",
        },
        {
          q: "De quoi dépend mon objectif ?",
          a: "Du trafic et du taux de conversion autant que du taux de commission. Le calcul affiche les deux leviers côte à côte.",
        },
      ],
    },
    en: {
      metaTitle: "Affiliate commission: net revenue, EPC and target | DAHKA",
      metaDescription:
        "Compute your net affiliate commission after refunds, your earnings per click (EPC) and the number of clicks needed to reach your revenue target. Free, no account.",
      eyebrow: "Affiliate",
      title: "What does your affiliate link really earn?",
      lead: "A headline commission is not revenue: refunds, conversion rate and click volume decide. The tool returns the net commission per sale, the earnings per click and the traffic your target needs.",
      fields: {
        price: "Product price",
        commissionPct: "Commission rate (%)",
        conversionPct: "Visitor → sale conversion rate (%)",
        clicks: "Clicks on the link",
        refundPct: "Refund rate (%)",
        target: "Revenue target",
      },
      outputs: {
        commissionPerSale: "Commission per sale",
        netPerSale: "Net commission after refunds",
        sales: "Expected sales",
        revenue: "Expected revenue",
        epc: "Earnings per click (EPC)",
        salesForTarget: "Sales needed for the target",
        clicksForTarget: "Clicks needed for the target",
      },
      flags: {
        NO_COMMISSION: "This commission rate produces no revenue.",
        TARGET_UNREACHABLE: "Target unreachable: the net commission per sale is zero.",
      },
      faqTitle: "Frequent questions",
      faq: [
        {
          q: "What is EPC?",
          a: "Earnings per click is the average revenue of one click: total revenue ÷ clicks. It is the metric that compares two programmes or two pages, which the commission rate alone cannot do.",
        },
        {
          q: "Why subtract refunds?",
          a: "A commission cancelled after a returned product will not be paid. Only the net figure is money you can count on.",
        },
        {
          q: "What does my target depend on?",
          a: "Traffic and conversion rate as much as the commission rate. The calculation shows both levers side by side.",
        },
      ],
    },
    ar: {
      metaTitle: "عمولة التسويق بالعمولة: الدخل الصافي وEPC والهدف | DAHKA",
      metaDescription:
        "احسب عمولتك الصافية بعد المرتجعات، وربحك لكل نقرة (EPC)، وعدد النقرات اللازمة لبلوغ هدفك الشهري. مجاني وبدون حساب.",
      eyebrow: "التسويق بالعمولة",
      title: "كم يدرّ رابط العمولة الخاص بك فعلًا؟",
      lead: "العمولة المعلنة ليست دخلًا: المرتجعات ونسبة التحويل وحجم النقرات هي التي تحدد. تعرض الأداة العمولة الصافية لكل بيع، والربح لكل نقرة، والزيارات اللازمة لهدفك.",
      fields: {
        price: "سعر المنتج",
        commissionPct: "نسبة العمولة (%)",
        conversionPct: "نسبة التحويل من زائر إلى بيع (%)",
        clicks: "عدد النقرات",
        refundPct: "نسبة الاسترجاع (%)",
        target: "هدف الدخل",
      },
      outputs: {
        commissionPerSale: "العمولة لكل بيع",
        netPerSale: "العمولة الصافية بعد المرتجعات",
        sales: "المبيعات المتوقعة",
        revenue: "الدخل المتوقع",
        epc: "الربح لكل نقرة (EPC)",
        salesForTarget: "مبيعات لازمة للهدف",
        clicksForTarget: "نقرات لازمة للهدف",
      },
      flags: {
        NO_COMMISSION: "نسبة العمولة هذه لا تنتج أي دخل.",
        TARGET_UNREACHABLE: "الهدف غير قابل للتحقيق: العمولة الصافية لكل بيع تساوي صفرًا.",
      },
      faqTitle: "أسئلة متكررة",
      faq: [
        {
          q: "ما هو EPC؟",
          a: "هو متوسط دخل النقرة الواحدة: مجموع الدخل ÷ عدد النقرات، ويُستخدم لمقارنة برنامجين أو صفحتين.",
        },
        {
          q: "لماذا تُخصم المرتجعات؟",
          a: "العمولة الملغاة بعد إرجاع المنتج لا تُدفع، والدخل الصافي هو ما يمكن الاعتماد عليه.",
        },
        {
          q: "على ماذا يعتمد هدفي؟",
          a: "على الزيارات ونسبة التحويل بقدر ما يعتمد على نسبة العمولة، والأداة تعرض الرافعتين معًا.",
        },
      ],
    },
  },
};

const LOCALES = ["fr", "en", "ar", "dz"];

export function getCalcCopy(toolId, locale = "fr") {
  const base = LOCALES.includes(locale) ? locale : "fr";
  const shared = SHARED[base] || SHARED.fr;
  const tool = TOOLS[toolId]?.[base] || TOOLS[toolId]?.fr;
  if (!tool) return null;
  return { ...shared, ...tool, name: TOOLS[toolId].name, locale: base };
}

export function listCalcCopyIds() {
  return Object.keys(TOOLS);
}

// Display names stay identical across locales so the hub, the page title and the
// JSON-LD always agree on what the product is called.
export function getCalcName(toolId) {
  return TOOLS[toolId]?.name || null;
}
