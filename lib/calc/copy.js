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

  "objectif-ca": {
    name: "OBJECTIF CA",
    fr: {
      metaTitle: "Objectif de chiffre d'affaires : ventes et visites nécessaires | DAHKA",
      metaDescription:
        "Combien de ventes, de visites et de budget publicitaire faut-il pour atteindre un objectif de chiffre d'affaires mensuel ? Calculez le CPC maximum et le CAC plafond. Gratuit.",
      eyebrow: "Croissance",
      title: "Combien de visites pour votre objectif de chiffre d'affaires ?",
      lead: "Un objectif de revenu n'est pas un chiffre à souhaiter, c'est un volume à produire. L'outil traduit votre cible en ventes par jour, en visites par mois et en budget publicitaire — puis affiche le CPC au-delà duquel l'objectif vous coûte de l'argent.",
      fields: {
        target: "Objectif de chiffre d'affaires par mois",
        price: "Panier moyen",
        marginPct: "Marge nette (%)",
        conversionPct: "Taux de conversion visiteur → vente (%)",
        cpc: "Coût par clic payé",
      },
      outputs: {
        salesPerMonth: "Ventes par mois",
        salesPerDay: "Ventes par jour",
        visitorsPerMonth: "Visites par mois",
        visitorsPerDay: "Visites par jour",
        netMarginPerMonth: "Marge nette par mois",
        adSpendPerMonth: "Budget publicitaire par mois",
        maxCpc: "CPC maximum avant perte",
        maxCac: "CAC plafond par vente",
      },
      flags: {
        TARGET_UNREACHABLE:
          "Panier moyen ou taux de conversion à zéro : aucun volume ne produit cet objectif.",
        CPC_ABOVE_MARGIN:
          "À ce coût par clic, la publicité coûte plus que la marge produite : l'objectif se paie.",
      },
      faqTitle: "Questions fréquentes",
      faq: [
        {
          q: "Pourquoi raisonner en visites et pas en revenus ?",
          a: "Un revenu est une conséquence. La visite est ce que vous achetez et le taux de conversion ce que vous améliorez : ce sont les deux seuls leviers que vous contrôlez cette semaine.",
        },
        {
          q: "Comment est calculé le CPC maximum ?",
          a: "Marge nette mensuelle ÷ visites nécessaires. Au-delà de ce prix par clic, la publicité consomme toute la marge : vous travaillez pour la plateforme.",
        },
        {
          q: "Le taux de conversion de 1,5 % est-il réaliste ?",
          a: "C'est un exemple, pas une promesse. Sur du trafic payant froid, 1 à 2 % est courant en e-commerce ; mesurez le vôtre avant de bâtir un plan dessus.",
        },
      ],
    },
    en: {
      metaTitle: "Revenue target: the sales and visits it really needs | DAHKA",
      metaDescription:
        "How many sales, visits and ad budget does a monthly revenue target require? Get the sales per day, the visits per month and the maximum CPC you can pay. Free.",
      eyebrow: "Growth",
      title: "How much traffic does your revenue target need?",
      lead: "A revenue goal is not a number to wish for, it is a volume to produce. The tool turns your target into sales per day, visits per month and ad budget, then shows the CPC above which the goal costs you money.",
      fields: {
        target: "Monthly revenue target",
        price: "Average order value",
        marginPct: "Net margin (%)",
        conversionPct: "Visitor → sale conversion rate (%)",
        cpc: "Cost per click paid",
      },
      outputs: {
        salesPerMonth: "Sales per month",
        salesPerDay: "Sales per day",
        visitorsPerMonth: "Visits per month",
        visitorsPerDay: "Visits per day",
        netMarginPerMonth: "Net margin per month",
        adSpendPerMonth: "Ad budget per month",
        maxCpc: "Maximum CPC before loss",
        maxCac: "Maximum acquisition cost per sale",
      },
      flags: {
        TARGET_UNREACHABLE:
          "Average order value or conversion rate is zero: no volume produces that target.",
        CPC_ABOVE_MARGIN:
          "At this cost per click, advertising costs more than the margin it produces.",
      },
      faqTitle: "Frequent questions",
      faq: [
        {
          q: "Why reason in visits rather than revenue?",
          a: "Revenue is a consequence. The visit is what you buy and the conversion rate is what you improve: they are the only two levers you control this week.",
        },
        {
          q: "How is the maximum CPC computed?",
          a: "Monthly net margin ÷ required visits. Above that price per click, advertising eats the whole margin and you work for the platform.",
        },
        {
          q: "Is a 1.5 % conversion rate realistic?",
          a: "It is an example, not a promise. On cold paid traffic, 1 to 2 % is common in e-commerce; measure yours before planning on it.",
        },
      ],
    },
    ar: {
      metaTitle: "هدف رقم الأعمال: المبيعات والزيارات اللازمة | DAHKA",
      metaDescription:
        "كم بيعًا وزيارة وميزانية إعلانية يحتاج هدف رقم أعمال شهري؟ احسب المبيعات اليومية والزيارات الشهرية وأقصى تكلفة نقرة يمكنك دفعها. مجاني.",
      eyebrow: "النمو",
      title: "كم زيارة يحتاج هدف رقم أعمالك؟",
      lead: "هدف الدخل ليس رقمًا نتمناه بل حجمًا ننتجه. تحوّل الأداة هدفك إلى مبيعات يومية وزيارات شهرية وميزانية إعلانية، ثم تعرض تكلفة النقرة التي فوقها يصبح الهدف خسارة.",
      fields: {
        target: "هدف رقم الأعمال الشهري",
        price: "متوسط سلة الشراء",
        marginPct: "الهامش الصافي (%)",
        conversionPct: "نسبة التحويل من زائر إلى بيع (%)",
        cpc: "تكلفة النقرة المدفوعة",
      },
      outputs: {
        salesPerMonth: "مبيعات شهريًا",
        salesPerDay: "مبيعات يوميًا",
        visitorsPerMonth: "زيارات شهريًا",
        visitorsPerDay: "زيارات يوميًا",
        netMarginPerMonth: "الهامش الصافي شهريًا",
        adSpendPerMonth: "ميزانية الإعلان شهريًا",
        maxCpc: "أقصى تكلفة نقرة قبل الخسارة",
        maxCac: "أقصى تكلفة اكتساب لكل بيع",
      },
      flags: {
        TARGET_UNREACHABLE:
          "متوسط السلة أو نسبة التحويل صفر: لا يوجد حجم يحقق هذا الهدف.",
        CPC_ABOVE_MARGIN:
          "بتكلفة النقرة هذه، يكلف الإعلان أكثر من الهامش الذي ينتجه.",
      },
      faqTitle: "أسئلة متكررة",
      faq: [
        {
          q: "لماذا نحسب بالزيارات لا بالدخل؟",
          a: "الدخل نتيجة. الزيارة هي ما تشتريه ونسبة التحويل هي ما تحسّنه، وهما الرافعتان الوحيدتان تحت سيطرتك هذا الأسبوع.",
        },
        {
          q: "كيف تُحسب أقصى تكلفة نقرة؟",
          a: "الهامش الصافي الشهري ÷ الزيارات اللازمة. فوق هذا السعر، يستهلك الإعلان كل الهامش.",
        },
        {
          q: "هل نسبة تحويل 1,5% واقعية؟",
          a: "هي مثال لا وعد. في الزيارات الإعلانية الباردة تكون 1 إلى 2% شائعة في التجارة الإلكترونية، فقِس نسبتك قبل أن تبني عليها.",
        },
      ],
    },
  },

  "cac-ltv": {
    name: "CAC / LTV",
    fr: {
      metaTitle: "CAC et LTV : combien pouvez-vous payer un client ? | DAHKA",
      metaDescription:
        "Calculez la valeur vie client, le ratio LTV / CAC, le nombre de commandes pour rembourser l'acquisition et le CAC plafond. Gratuit, sans inscription, calcul local.",
      eyebrow: "Acquisition",
      title: "Combien pouvez-vous payer pour gagner un client ?",
      lead: "Le coût d'acquisition n'a de sens que comparé à ce que le client rapporte. L'outil calcule la valeur vie, le ratio LTV / CAC, le nombre de commandes nécessaires pour rembourser l'acquisition et le plafond à ne pas dépasser.",
      fields: {
        aov: "Panier moyen",
        marginPct: "Marge nette par commande (%)",
        ordersPerCustomer: "Commandes par client",
        cac: "Coût d'acquisition d'un client",
      },
      outputs: {
        ltv: "Valeur vie du client (marge)",
        ratio: "Ratio LTV / CAC",
        paybackOrders: "Commandes pour rembourser le CAC",
        maxCac: "CAC plafond (règle 3:1)",
        profitFirstOrder: "Marge de la première commande",
      },
      flags: {
        CAC_ABOVE_LTV:
          "Le client coûte plus qu'il ne rapporte : chaque acquisition détruit de la marge.",
        LTV_RATIO_THIN:
          "Ratio sous 3:1 : l'acquisition reste rentable mais laisse peu de marge d'erreur.",
        NO_MARGIN: "La marge par commande est nulle : aucun client ne rembourse son acquisition.",
      },
      faqTitle: "Questions fréquentes",
      faq: [
        {
          q: "LTV sur le chiffre d'affaires ou sur la marge ?",
          a: "Sur la marge. Une LTV calculée sur le chiffre d'affaires gonfle le ratio et fait payer des clients qui ne rapportent rien.",
        },
        {
          q: "Pourquoi la règle 3:1 ?",
          a: "C'est une convention de planification, pas une loi : elle laisse de la place aux coûts fixes, aux retours et à l'erreur. L'outil affiche le plafond qu'elle implique, à vous de juger.",
        },
        {
          q: "Que faire si le client n'achète qu'une fois ?",
          a: "Mettez 1 commande par client : la LTV devient la marge de la première commande, et le ratio doit alors être rentable dès l'acquisition.",
        },
      ],
    },
    en: {
      metaTitle: "CAC and LTV: how much can you pay for a customer? | DAHKA",
      metaDescription:
        "Compute customer lifetime value, the LTV / CAC ratio, the number of orders that repays acquisition and your maximum CAC. Free, no sign-up, calculated locally.",
      eyebrow: "Acquisition",
      title: "How much can you pay to win a customer?",
      lead: "Acquisition cost only means something against what the customer brings back. The tool computes lifetime value, the LTV / CAC ratio, the orders needed to repay acquisition and the ceiling not to cross.",
      fields: {
        aov: "Average order value",
        marginPct: "Net margin per order (%)",
        ordersPerCustomer: "Orders per customer",
        cac: "Customer acquisition cost",
      },
      outputs: {
        ltv: "Customer lifetime value (margin)",
        ratio: "LTV / CAC ratio",
        paybackOrders: "Orders to repay the CAC",
        maxCac: "Maximum CAC (3:1 rule)",
        profitFirstOrder: "Margin of the first order",
      },
      flags: {
        CAC_ABOVE_LTV: "The customer costs more than they bring: every acquisition burns margin.",
        LTV_RATIO_THIN:
          "Ratio below 3:1: acquisition still pays but leaves little room for error.",
        NO_MARGIN: "Margin per order is zero: no customer repays their acquisition.",
      },
      faqTitle: "Frequent questions",
      faq: [
        {
          q: "LTV on revenue or on margin?",
          a: "On margin. An LTV computed on revenue inflates the ratio and makes you buy customers who bring nothing.",
        },
        {
          q: "Why the 3:1 rule?",
          a: "It is a planning convention, not a law: it leaves room for fixed costs, returns and mistakes. The tool shows the ceiling it implies; you judge.",
        },
        {
          q: "What if the customer only buys once?",
          a: "Set one order per customer: LTV becomes the first order margin, and the ratio must then be profitable at acquisition.",
        },
      ],
    },
    ar: {
      metaTitle: "CAC و LTV: كم يمكنك أن تدفع لاكتساب عميل؟ | DAHKA",
      metaDescription:
        "احسب القيمة الحياتية للعميل ونسبة LTV/CAC وعدد الطلبات اللازمة لاسترداد تكلفة الاكتساب وأقصى تكلفة مقبولة. مجاني وحساب محلي.",
      eyebrow: "الاكتساب",
      title: "كم يمكنك أن تدفع لاكتساب عميل؟",
      lead: "تكلفة الاكتساب لا معنى لها إلا مقارنة بما يعيده العميل. تحسب الأداة القيمة الحياتية ونسبة LTV/CAC وعدد الطلبات اللازمة لاسترداد التكلفة والحد الذي لا تتجاوزه.",
      fields: {
        aov: "متوسط سلة الشراء",
        marginPct: "الهامش الصافي لكل طلب (%)",
        ordersPerCustomer: "عدد الطلبات لكل عميل",
        cac: "تكلفة اكتساب العميل",
      },
      outputs: {
        ltv: "القيمة الحياتية للعميل (الهامش)",
        ratio: "نسبة LTV / CAC",
        paybackOrders: "طلبات لاسترداد التكلفة",
        maxCac: "أقصى تكلفة اكتساب (قاعدة 3:1)",
        profitFirstOrder: "هامش الطلب الأول",
      },
      flags: {
        CAC_ABOVE_LTV: "العميل يكلف أكثر مما يعيد: كل اكتساب يحرق هامشًا.",
        LTV_RATIO_THIN: "النسبة تحت 3:1: الاكتساب ما زال مربحًا لكن هامش الخطأ ضيق.",
        NO_MARGIN: "الهامش لكل طلب صفر: لا عميل يسترد تكلفة اكتسابه.",
      },
      faqTitle: "أسئلة متكررة",
      faq: [
        {
          q: "هل تُحسب LTV على رقم الأعمال أم على الهامش؟",
          a: "على الهامش. حسابها على رقم الأعمال يضخّم النسبة ويجعلك تدفع مقابل عملاء لا يربحون.",
        },
        {
          q: "لماذا قاعدة 3:1؟",
          a: "هي عرف تخطيطي لا قانون: يترك مجالًا للتكاليف الثابتة والمرتجعات والخطأ. الأداة تعرض الحد الناتج عنها.",
        },
        {
          q: "وماذا لو اشترى العميل مرة واحدة فقط؟",
          a: "ضع طلبًا واحدًا لكل عميل: تصبح LTV هي هامش الطلب الأول، ويجب أن تكون النسبة مربحة عند الاكتساب.",
        },
      ],
    },
  },
};

const LOCALES = ["fr", "en", "ar", "dz"];

// Darija has no separate copy on purpose: like /marge, /tva and /roas it shows
// the Arabic text, never a French title under an `ar-DZ` document.
export function getCalcCopy(toolId, locale = "fr") {
  const base = LOCALES.includes(locale) ? locale : "fr";
  const shared = SHARED[base] || SHARED.fr;
  const block = TOOLS[toolId];
  if (!block) return null;
  const tool = block[base] || (base === "dz" ? block.ar : null) || block.fr;
  return { ...shared, ...tool, name: block.name, locale: base };
}

export function listCalcCopyIds() {
  return Object.keys(TOOLS);
}

// Display names stay identical across locales so the hub, the page title and the
// JSON-LD always agree on what the product is called.
export function getCalcName(toolId) {
  return TOOLS[toolId]?.name || null;
}
