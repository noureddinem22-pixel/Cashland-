export const MARGIN_COPY = Object.freeze({
  fr: {
    metaTitle: "Marge nette — calculateur de rentabilité par commande | DAHKA",
    metaDescription:
      "Calculez la marge nette réelle d'une commande e-commerce : TVA, commissions plateforme et affiliation, frais de paiement, livraison, publicité et retours. Gratuit, local, sans envoi de données.",
    eyebrow: "Calculateur local · e-commerce et affiliation",
    title: "Marge nette",
    lead: "Ce qu'il reste vraiment par commande, une fois la TVA, les commissions, le paiement, la livraison, la publicité et les retours payés. Tout est calculé dans le navigateur : aucune donnée n'est envoyée.",
    currencyLabel: "Devise",
    presetsLabel: "Configurations types",
    presets: {
      tiktok: {
        label: "TikTok Shop + affiliation",
        hint: "Commission plateforme, créateur affilié et achat média.",
      },
      shopify: {
        label: "Boutique + Stripe",
        hint: "Pas de commission plateforme, paiement carte et achat média.",
      },
      affiliate: {
        label: "Affiliation seule",
        hint: "Aucune publicité payante, forte commission affilié.",
      },
    },
    groups: {
      sale: "Vente",
      costs: "Produit et logistique",
      fees: "Commissions et paiement",
      acquisition: "Acquisition et volume",
    },
    fields: {
      price: {
        label: "Prix de vente TTC",
        hint: "Prix payé par le client, hors livraison facturée.",
      },
      shippingCharged: {
        label: "Livraison facturée",
        hint: "Montant de livraison payé par le client.",
      },
      vatRatePct: {
        label: "TVA",
        hint: "Taux appliqué au prix et à la livraison facturée.",
      },
      cogs: {
        label: "Coût d'achat produit",
        hint: "Coût unitaire hors taxes, emballage inclus.",
      },
      shippingCost: {
        label: "Livraison payée",
        hint: "Ce que vous payez au transporteur, par commande.",
      },
      returnRatePct: {
        label: "Taux de retour",
        hint: "Part des commandes remboursées.",
      },
      platformFeePct: {
        label: "Commission plateforme",
        hint: "Marketplace ou CMS prélevant un pourcentage.",
      },
      affiliateFeePct: {
        label: "Commission affilié",
        hint: "Rémunération du créateur ou du site affilié.",
      },
      paymentFeePct: {
        label: "Frais de paiement",
        hint: "Pourcentage du prestataire de paiement.",
      },
      paymentFeeFixed: {
        label: "Frais fixes de paiement",
        hint: "Montant fixe par transaction.",
      },
      adCostPerOrder: {
        label: "Coût publicitaire par commande",
        hint: "Budget média divisé par le nombre de commandes.",
      },
      ordersPerMonth: {
        label: "Commandes par mois",
        hint: "Sert uniquement à la projection mensuelle.",
      },
      targetMarginPct: {
        label: "Marge cible",
        hint: "Taux visé sur le chiffre d'affaires hors taxes.",
      },
    },
    actions: {
      copy: "Copier le résumé",
      copied: "Résumé copié",
      reset: "Réinitialiser",
      recalc: "Recalculer",
    },
    result: {
      title: "Résultat par commande",
      profit: "Marge nette, commande livrée",
      expected: "Marge nette attendue, retours inclus",
      marginRate: "Taux de marge sur CA HT",
      perOrder: "par commande",
      monthlyTitle: "Projection mensuelle",
      monthlyProfit: "Marge nette attendue",
      monthlyRevenue: "Chiffre d'affaires HT",
      monthlyAds: "Budget publicitaire",
      orders: "commandes",
      tiles: {
        gross: "Encaissé TTC",
        vat: "TVA collectée",
        net: "CA HT",
        fees: "Commissions et paiement",
        cost: "Produit et livraison",
        ads: "Publicité",
        returns: "Coût des retours",
      },
      empty: "Renseignez un prix de vente valide pour afficher la marge.",
    },
    thresholds: {
      title: "Seuils de décision",
      breakevenAd: "Coût publicitaire maximal",
      breakevenPrice: "Prix de vente plancher TTC",
      maxDiscount: "Remise maximale",
      targetPrice: "Prix pour la marge cible",
      unreachable: "Inatteignable avec ces frais",
    },
    flags: {
      NEGATIVE_MARGIN:
        "La marge attendue est négative : chaque commande coûte de l'argent.",
      THIN_MARGIN:
        "Marge inférieure à 10 % : peu de marge pour absorber une hausse de coût.",
      HIGH_RETURNS:
        "Taux de retour élevé : vérifiez la logistique et la conformité produit.",
      ADS_ABOVE_BREAKEVEN:
        "Le coût publicitaire dépasse le CPA maximal : baissez le média ou augmentez le prix.",
      FEES_ABOVE_REVENUE:
        "Les commissions dépassent le chiffre d'affaires : aucun prix ne rend l'offre rentable.",
      BELOW_TARGET:
        "Le prix de vente est sous le prix nécessaire pour atteindre la marge cible.",
    },
    assumptionsTitle: "Hypothèses de calcul",
    assumptions: [
      "Les montants sont saisis en unités majeures et calculés dans l'unité mineure exacte de la devise (centimes, fils, etc.).",
      "Le prix et la livraison facturée sont traités comme TTC : la TVA est extraite du montant encaissé.",
      "Les commissions plateforme et affilié sont prélevées sur le montant TTC encaissé.",
      "Un retour est modélisé par : publicité perdue, frais de paiement non remboursés et deux trajets de livraison ; la marchandise est supposée revendable.",
      "Aucune conversion de devise : le calcul reste dans la devise choisie.",
    ],
    note: "Outil d'aide à la décision, pas un conseil comptable ou fiscal.",
    invalid: "Vérifiez les champs signalés.",
    fieldErrors: {
      MARGIN_FIELD_REQUIRED: "Ce champ est obligatoire.",
      MARGIN_FIELD_INVALID: "Saisissez un nombre valide.",
      MARGIN_FIELD_RANGE: "Valeur hors des limites acceptées.",
      MARGIN_CURRENCY_INVALID: "Code devise à trois lettres attendu.",
    },
    summaryTitle: "MARGE NETTE",
    summaryMargin: "Marge nette attendue",
    summaryThresholds: "Seuils",
    summaryProjection: "Projection",
    backHome: "Accueil",
    backPricing: "Tarifs",
    backServices: "Prestations",
    footerNote: "Calcul local, aucun envoi de données.",
  },
  en: {
    metaTitle: "Net margin — profit per order calculator | DAHKA",
    metaDescription:
      "Work out the real net margin of an e-commerce order: VAT, marketplace and affiliate commissions, payment fees, shipping, ads and returns. Free, local, nothing uploaded.",
    eyebrow: "Local calculator · e-commerce and affiliate",
    title: "Net margin",
    lead: "What is really left per order once VAT, commissions, payment fees, shipping, ads and returns are paid. Everything runs in your browser: no data is uploaded.",
    currencyLabel: "Currency",
    presetsLabel: "Typical setups",
    presets: {
      tiktok: {
        label: "TikTok Shop + affiliate",
        hint: "Marketplace fee, affiliate creator and paid media.",
      },
      shopify: {
        label: "Store + Stripe",
        hint: "No marketplace fee, card payment and paid media.",
      },
      affiliate: {
        label: "Affiliate only",
        hint: "No paid ads, higher affiliate commission.",
      },
    },
    groups: {
      sale: "Sale",
      costs: "Product and logistics",
      fees: "Commissions and payment",
      acquisition: "Acquisition and volume",
    },
    fields: {
      price: {
        label: "Selling price, VAT included",
        hint: "What the customer pays, excluding charged shipping.",
      },
      shippingCharged: {
        label: "Shipping charged",
        hint: "Shipping paid by the customer.",
      },
      vatRatePct: {
        label: "VAT",
        hint: "Rate applied to the price and charged shipping.",
      },
      cogs: {
        label: "Product cost",
        hint: "Unit cost before tax, packaging included.",
      },
      shippingCost: {
        label: "Shipping paid",
        hint: "What you pay the carrier per order.",
      },
      returnRatePct: {
        label: "Return rate",
        hint: "Share of orders that get refunded.",
      },
      platformFeePct: {
        label: "Marketplace fee",
        hint: "Percentage taken by the marketplace or platform.",
      },
      affiliateFeePct: {
        label: "Affiliate commission",
        hint: "Paid to the creator or affiliate site.",
      },
      paymentFeePct: {
        label: "Payment fee",
        hint: "Percentage charged by the payment provider.",
      },
      paymentFeeFixed: {
        label: "Fixed payment fee",
        hint: "Flat amount per transaction.",
      },
      adCostPerOrder: {
        label: "Ad cost per order",
        hint: "Media budget divided by orders.",
      },
      ordersPerMonth: {
        label: "Orders per month",
        hint: "Only used for the monthly projection.",
      },
      targetMarginPct: {
        label: "Target margin",
        hint: "Target rate on net revenue.",
      },
    },
    actions: {
      copy: "Copy summary",
      copied: "Summary copied",
      reset: "Reset",
      recalc: "Recalculate",
    },
    result: {
      title: "Result per order",
      profit: "Net margin, delivered order",
      expected: "Expected net margin, returns included",
      marginRate: "Margin rate on net revenue",
      perOrder: "per order",
      monthlyTitle: "Monthly projection",
      monthlyProfit: "Expected net margin",
      monthlyRevenue: "Net revenue",
      monthlyAds: "Ad budget",
      orders: "orders",
      tiles: {
        gross: "Collected incl. VAT",
        vat: "VAT collected",
        net: "Net revenue",
        fees: "Commissions and payment",
        cost: "Product and shipping",
        ads: "Advertising",
        returns: "Return cost",
      },
      empty: "Enter a valid selling price to see the margin.",
    },
    thresholds: {
      title: "Decision thresholds",
      breakevenAd: "Maximum ad cost per order",
      breakevenPrice: "Minimum selling price, VAT included",
      maxDiscount: "Maximum discount",
      targetPrice: "Price for the target margin",
      unreachable: "Unreachable with these costs",
    },
    flags: {
      NEGATIVE_MARGIN: "Expected margin is negative: every order loses money.",
      THIN_MARGIN: "Margin below 10%: little room to absorb a cost increase.",
      HIGH_RETURNS: "High return rate: check logistics and product compliance.",
      ADS_ABOVE_BREAKEVEN:
        "Ad cost is above the maximum CPA: cut media spend or raise the price.",
      FEES_ABOVE_REVENUE:
        "Commissions exceed revenue: no price makes this offer profitable.",
      BELOW_TARGET:
        "Selling price is below the price needed to reach the target margin.",
    },
    assumptionsTitle: "Calculation assumptions",
    assumptions: [
      "Amounts are entered in major units and computed in the exact minor unit of the currency (cents, fils, and so on).",
      "Price and charged shipping are treated as VAT included: VAT is extracted from the collected amount.",
      "Marketplace and affiliate commissions are taken from the amount collected, VAT included.",
      "A return is modelled as: lost ad spend, non-refunded payment fees and two shipping legs; goods are assumed resellable.",
      "No currency conversion: the calculation stays in the selected currency.",
    ],
    note: "A decision aid, not accounting or tax advice.",
    invalid: "Check the highlighted fields.",
    fieldErrors: {
      MARGIN_FIELD_REQUIRED: "This field is required.",
      MARGIN_FIELD_INVALID: "Enter a valid number.",
      MARGIN_FIELD_RANGE: "Value outside the accepted range.",
      MARGIN_CURRENCY_INVALID: "A three-letter currency code is required.",
    },
    summaryTitle: "NET MARGIN",
    summaryMargin: "Expected net margin",
    summaryThresholds: "Thresholds",
    summaryProjection: "Projection",
    backHome: "Home",
    backPricing: "Pricing",
    backServices: "Services",
    footerNote: "Computed locally, nothing uploaded.",
  },
  ar: {
    metaTitle: "الهامش الصافي — حاسبة ربحية الطلب | DAHKA",
    metaDescription:
      "احسب الهامش الصافي الحقيقي لكل طلب: الضريبة، عمولة المنصة والتسويق بالعمولة، رسوم الدفع، التوصيل، الإعلان والمرتجعات. مجاناً، محلياً، دون إرسال أي بيانات.",
    eyebrow: "حاسبة محلية · التجارة الإلكترونية والتسويق بالعمولة",
    title: "الهامش الصافي",
    lead: "ما يبقى فعلاً من كل طلب بعد دفع الضريبة والعمولات ورسوم الدفع والتوصيل والإعلان والمرتجعات. كل الحساب يتم داخل المتصفح: لا تُرسل أي بيانات.",
    currencyLabel: "العملة",
    presetsLabel: "إعدادات نموذجية",
    presets: {
      tiktok: {
        label: "TikTok Shop مع التسويق بالعمولة",
        hint: "عمولة المنصة، عمولة المؤثر، وميزانية إعلانية.",
      },
      shopify: {
        label: "متجر + Stripe",
        hint: "بدون عمولة منصة، دفع بالبطاقة وميزانية إعلانية.",
      },
      affiliate: {
        label: "تسويق بالعمولة فقط",
        hint: "بدون إعلان مدفوع، عمولة أعلى للمسوّق.",
      },
    },
    groups: {
      sale: "البيع",
      costs: "المنتج واللوجستيك",
      fees: "العمولات والدفع",
      acquisition: "الاستقطاب والحجم",
    },
    fields: {
      price: {
        label: "سعر البيع شامل الضريبة",
        hint: "ما يدفعه العميل دون حساب التوصيل المفوتر.",
      },
      shippingCharged: {
        label: "التوصيل المفوتر",
        hint: "مبلغ التوصيل الذي يدفعه العميل.",
      },
      vatRatePct: {
        label: "الضريبة",
        hint: "النسبة المطبقة على السعر والتوصيل المفوتر.",
      },
      cogs: {
        label: "تكلفة المنتج",
        hint: "التكلفة للوحدة قبل الضريبة، مع التغليف.",
      },
      shippingCost: {
        label: "التوصيل المدفوع",
        hint: "ما تدفعه لشركة التوصيل لكل طلب.",
      },
      returnRatePct: {
        label: "نسبة المرتجعات",
        hint: "حصة الطلبات التي تُسترجع.",
      },
      platformFeePct: {
        label: "عمولة المنصة",
        hint: "نسبة تأخذها المنصة أو المتجر.",
      },
      affiliateFeePct: {
        label: "عمولة المسوّق",
        hint: "ما يُدفع للمؤثر أو الموقع المسوّق.",
      },
      paymentFeePct: {
        label: "رسوم الدفع",
        hint: "نسبة مزوّد الدفع.",
      },
      paymentFeeFixed: {
        label: "رسوم دفع ثابتة",
        hint: "مبلغ ثابت لكل عملية.",
      },
      adCostPerOrder: {
        label: "تكلفة الإعلان لكل طلب",
        hint: "ميزانية الإعلان مقسومة على عدد الطلبات.",
      },
      ordersPerMonth: {
        label: "طلبات في الشهر",
        hint: "تُستخدم فقط في التوقّع الشهري.",
      },
      targetMarginPct: {
        label: "الهامش المستهدف",
        hint: "النسبة المستهدفة من رقم الأعمال دون ضريبة.",
      },
    },
    actions: {
      copy: "نسخ الملخص",
      copied: "تم نسخ الملخص",
      reset: "إعادة الضبط",
      recalc: "إعادة الحساب",
    },
    result: {
      title: "النتيجة لكل طلب",
      profit: "الهامش الصافي لطلب مُسلَّم",
      expected: "الهامش الصافي المتوقع مع المرتجعات",
      marginRate: "نسبة الهامش من رقم الأعمال دون ضريبة",
      perOrder: "لكل طلب",
      monthlyTitle: "التوقّع الشهري",
      monthlyProfit: "الهامش الصافي المتوقع",
      monthlyRevenue: "رقم الأعمال دون ضريبة",
      monthlyAds: "ميزانية الإعلان",
      orders: "طلب",
      tiles: {
        gross: "المحصّل شامل الضريبة",
        vat: "الضريبة المحصّلة",
        net: "رقم الأعمال دون ضريبة",
        fees: "العمولات والدفع",
        cost: "المنتج والتوصيل",
        ads: "الإعلان",
        returns: "تكلفة المرتجعات",
      },
      empty: "أدخل سعر بيع صالحاً لعرض الهامش.",
    },
    thresholds: {
      title: "حدود القرار",
      breakevenAd: "أقصى تكلفة إعلانية",
      breakevenPrice: "أدنى سعر بيع شامل الضريبة",
      maxDiscount: "أقصى تخفيض",
      targetPrice: "سعر الهامش المستهدف",
      unreachable: "غير قابل للتحقيق بهذه التكاليف",
    },
    flags: {
      NEGATIVE_MARGIN: "الهامش المتوقع سالب: كل طلب يخسّر مالاً.",
      THIN_MARGIN: "الهامش أقل من 10%: هامش ضعيف لامتصاص ارتفاع التكاليف.",
      HIGH_RETURNS: "نسبة مرتجعات مرتفعة: راجع اللوجستيك ومطابقة المنتج.",
      ADS_ABOVE_BREAKEVEN:
        "تكلفة الإعلان تتجاوز الحد الأقصى: خفّض الإعلان أو ارفع السعر.",
      FEES_ABOVE_REVENUE:
        "العمولات تتجاوز رقم الأعمال: لا يوجد سعر يجعل العرض مربحاً.",
      BELOW_TARGET: "سعر البيع أقل من السعر اللازم لبلوغ الهامش المستهدف.",
    },
    assumptionsTitle: "فرضيات الحساب",
    assumptions: [
      "تُدخل المبالغ بالوحدة الكبرى وتُحسب بالوحدة الصغرى الدقيقة للعملة (سنتيم، فلس، إلخ).",
      "السعر والتوصيل المفوتر شاملان للضريبة: تُستخرج الضريبة من المبلغ المحصّل.",
      "عمولة المنصة والمسوّق تُحسب على المبلغ المحصّل شامل الضريبة.",
      "المرتجع يُحتسب كالتالي: إعلان ضائع، رسوم دفع غير مستردة، وشطرا توصيل؛ تُفترض إمكانية إعادة بيع المنتج.",
      "لا يتم تحويل العملات: يبقى الحساب بعملة الاختيار.",
    ],
    note: "أداة مساعدة للقرار، وليست استشارة محاسبية أو ضريبية.",
    invalid: "راجع الحقول المشار إليها.",
    fieldErrors: {
      MARGIN_FIELD_REQUIRED: "هذا الحقل مطلوب.",
      MARGIN_FIELD_INVALID: "أدخل رقماً صالحاً.",
      MARGIN_FIELD_RANGE: "القيمة خارج النطاق المقبول.",
      MARGIN_CURRENCY_INVALID: "مطلوب رمز عملة من ثلاثة أحرف.",
    },
    summaryTitle: "الهامش الصافي",
    summaryMargin: "الهامش الصافي المتوقع",
    summaryThresholds: "الحدود",
    summaryProjection: "التوقّع",
    backHome: "الرئيسية",
    backPricing: "الأسعار",
    backServices: "الخدمات",
    footerNote: "حساب محلي دون إرسال أي بيانات.",
  },
});

export function getMarginCopy(locale = "fr") {
  const normalized = String(locale || "fr").toLowerCase();
  // Algerian Darija shares the Arabic script here: ship the Arabic copy rather
  // than French under an ar-DZ language tag.
  const key = normalized === "dz" ? "ar" : normalized;
  return MARGIN_COPY[key] || MARGIN_COPY.fr;
}
