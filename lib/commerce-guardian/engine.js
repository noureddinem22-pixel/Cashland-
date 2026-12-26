// DAHKA Commerce Guardian — moteur de règles qualité catalogue (MVP v1).
//
// Fonctions pures et déterministes : même catalogue en entrée, même rapport
// en sortie. Aucune donnée n'est envoyée à l'extérieur ; le moteur détecte
// et conseille, il ne modifie jamais la boutique du marchand.
//
// Spécification : docs/COMMERCE-GUARDIAN-MVP.md (14 règles R01–R14,
// score pondéré somme des poids = 100, garde-fou anomalie critique).

export const RULE_WEIGHTS = Object.freeze({
  R01: 12,
  R02: 12,
  R03: 12,
  R04: 8,
  R05: 10,
  R06: 8,
  R07: 10,
  R08: 6,
  R09: 4,
  R10: 4,
  R11: 4,
  R12: 2,
  R13: 6,
  R14: 2,
});

export const SEVERITIES = Object.freeze(["critical", "major", "minor"]);

const RULE_META = Object.freeze({
  R01: {
    severity: "critical",
    fr: {
      name: "SKU manquant",
      message:
        "Cette variante n'a pas de référence (SKU). Votre stock et vos préparations de commande risquent de se tromper de produit.",
      action: "Attribuez un SKU unique à chaque variante.",
    },
    en: {
      name: "Missing SKU",
      message:
        "This variant has no SKU. Stock counts and order picking can easily mix it up with another product.",
      action: "Give every variant a unique SKU.",
    },
    ar: {
      name: "رمز SKU مفقود",
      message:
        "هذا المتغيّر بلا مرجع (SKU). قد يختلط المخزون وتحضير الطلبات بمنتج آخر.",
      action: "امنح كل متغيّر رمز SKU فريدًا.",
    },
  },
  R02: {
    severity: "critical",
    fr: {
      name: "SKU dupliqué",
      message:
        "Cette référence est utilisée par plusieurs produits. Impossible de savoir lequel part en commande.",
      action: "Rendez chaque SKU unique, gardez l'historique en note.",
    },
    en: {
      name: "Duplicate SKU",
      message:
        "This SKU is used by several products. There is no way to know which one ships.",
      action: "Make every SKU unique and keep the history in a note.",
    },
    ar: {
      name: "رمز SKU مكرر",
      message:
        "هذا المرجع مستخدم لعدة منتجات. يستحيل معرفة أيّها سيُشحن.",
      action: "اجعل كل SKU فريدًا واحتفظ بالسجل في ملاحظة.",
    },
  },
  R03: {
    severity: "critical",
    fr: {
      name: "Prix absent ou nul",
      message:
        "Ce produit est en vente sans prix valide : il ne peut pas être acheté correctement.",
      action: "Renseignez un prix de vente strictement positif.",
    },
    en: {
      name: "Missing or zero price",
      message:
        "This product is on sale without a valid price, so it cannot be bought properly.",
      action: "Set a strictly positive selling price.",
    },
    ar: {
      name: "سعر مفقود أو صفر",
      message:
        "هذا المنتج معروض للبيع دون سعر صالح: لا يمكن شراؤه بشكل صحيح.",
      action: "أدخل سعر بيع موجبًا تمامًا.",
    },
  },
  R04: {
    severity: "major",
    fr: {
      name: "Prix promotionnel incohérent",
      message:
        "Le prix barré est inférieur ou égal au prix de vente, ou la remise semble irréaliste : la promotion affichée est fausse.",
      action: "Corrigez le prix barré ou retirez la promotion.",
    },
    en: {
      name: "Inconsistent sale price",
      message:
        "The compare-at price is lower than or equal to the selling price, or the discount looks unrealistic: the displayed promotion is wrong.",
      action: "Fix the compare-at price or remove the promotion.",
    },
    ar: {
      name: "سعر ترويجي غير متسق",
      message:
        "السعر المشطوب أقل من سعر البيع أو يساويه، أو الخصم غير واقعي: الترويج المعروض خاطئ.",
      action: "صحّح السعر المشطوب أو أزل الترويج.",
    },
  },
  R05: {
    severity: "major",
    fr: {
      name: "Produit vendable en rupture",
      message: "Ce produit est visible en boutique mais en rupture de stock.",
      action:
        "Réassortissez, masquez le produit ou activez le « prévenir quand disponible ».",
    },
    en: {
      name: "Sellable product out of stock",
      message: "This product is visible in the store but out of stock.",
      action: "Restock it, hide it, or enable back-in-stock alerts.",
    },
    ar: {
      name: "منتج قابل للبيع نفد من المخزون",
      message:
        "هذا المنتج ظاهر في المتجر لكنه نفد من المخزون.",
      action: "أعد التموين، أو أخفِ المنتج، أو فعّل تنبيه التوفر.",
    },
  },
  R06: {
    severity: "critical",
    fr: {
      name: "Stock négatif",
      message:
        "Le stock affiché est négatif : vos chiffres de stock ne sont plus fiables.",
      action: "Recomptez et corrigez le stock, vérifiez les ventes récentes.",
    },
    en: {
      name: "Negative inventory",
      message: "Inventory is negative, so your stock figures are no longer reliable.",
      action: "Recount and fix the stock, then check recent sales.",
    },
    ar: {
      name: "مخزون سالب",
      message:
        "المخزون المعروض سالب: أرقام مخزونك لم تعد موثوقة.",
      action: "أعد العدّ وصحّح المخزون وتحقق من المبيعات الأخيرة.",
    },
  },
  R07: {
    severity: "major",
    fr: {
      name: "Image manquante",
      message:
        "Ce produit n'a aucune photo : les clients n'achètent presque jamais sans image.",
      action: "Ajoutez au moins une photo nette du produit.",
    },
    en: {
      name: "Missing image",
      message: "This product has no photo, and shoppers rarely buy without one.",
      action: "Add at least one clear product photo.",
    },
    ar: {
      name: "صورة مفقودة",
      message:
        "هذا المنتج بلا أي صورة: الزبائن نادرًا ما يشترون دون صورة.",
      action: "أضف صورة واضحة واحدة على الأقل للمنتج.",
    },
  },
  R08: {
    severity: "major",
    fr: {
      name: "Description absente ou trop courte",
      message:
        "La fiche n'a pas de description utile : le client ne sait pas ce qu'il achète, et Google non plus.",
      action: "Écrivez 2–3 phrases : usage, matière/dimensions, bénéfice.",
    },
    en: {
      name: "Missing or too-short description",
      message:
        "This listing has no useful description, so shoppers (and Google) cannot tell what it is.",
      action: "Write 2–3 sentences: use, material/dimensions, benefit.",
    },
    ar: {
      name: "وصف مفقود أو قصير جدًا",
      message:
        "البطاقة بلا وصف مفيد: الزبون لا يعرف ما يشتريه، ولا محركات البحث.",
      action: "اكتب جملتين أو ثلاثًا: الاستعمال، المادة/الأبعاد، الفائدة.",
    },
  },
  R09: {
    severity: "major",
    fr: {
      name: "Titre absent, trop court ou dupliqué",
      message:
        "Le titre est absent, trop court ou partagé par plusieurs produits : vos clients et Google s'y perdent.",
      action: "Donnez à chaque produit un titre distinct et descriptif.",
    },
    en: {
      name: "Missing, short or duplicate title",
      message:
        "The title is missing, too short, or shared by several products, which confuses shoppers and Google.",
      action: "Give every product a distinct, descriptive title.",
    },
    ar: {
      name: "عنوان مفقود أو قصير أو مكرر",
      message:
        "العنوان مفقود أو قصير أو مشترك بين عدة منتجات: يضيع الزبائن ومحركات البحث.",
      action: "امنح كل منتج عنوانًا مميزًا ووصفيًا.",
    },
  },
  R10: {
    severity: "minor",
    fr: {
      name: "Catégorie / type absent",
      message:
        "Ce produit n'est rangé dans aucune catégorie : il sera difficile à trouver en boutique.",
      action: "Renseignez le type et la catégorie du produit.",
    },
    en: {
      name: "Missing category / type",
      message: "This product has no category, so it will be hard to find in the store.",
      action: "Set the product type and category.",
    },
    ar: {
      name: "فئة / نوع مفقود",
      message:
        "هذا المنتج غير مصنّف في أي فئة: سيصعب العثور عليه في المتجر.",
      action: "أدخل نوع المنتج وفئته.",
    },
  },
  R11: {
    severity: "minor",
    fr: {
      name: "Code-barres absent ou dupliqué",
      message:
        "Sans code-barres unique, ce produit sera refusé par de nombreux canaux de vente.",
      action: "Renseignez le code-barres officiel, unique par variante.",
    },
    en: {
      name: "Missing or duplicate barcode",
      message: "Without a unique barcode, many sales channels will reject this product.",
      action: "Enter the official barcode, unique per variant.",
    },
    ar: {
      name: "رمز شريطي مفقود أو مكرر",
      message:
        "دون رمز شريطي فريد، سترفض قنوات بيع كثيرة هذا المنتج.",
      action: "أدخل الرمز الشريطي الرسمي، فريدًا لكل متغيّر.",
    },
  },
  R12: {
    severity: "minor",
    fr: {
      name: "Poids manquant",
      message:
        "Sans poids, vos frais de livraison calculés risquent d'être faux.",
      action: "Pesez et renseignez le poids du produit emballé.",
    },
    en: {
      name: "Missing weight",
      message: "Without a weight, calculated shipping rates are likely to be wrong.",
      action: "Weigh the packaged product and enter its weight.",
    },
    ar: {
      name: "وزن مفقود",
      message:
        "دون وزن، قد تكون رسوم الشحن المحسوبة خاطئة.",
      action: "زِن المنتج المغلّف وأدخل وزنه.",
    },
  },
  R13: {
    severity: "major",
    fr: {
      name: "Variantes incohérentes",
      message:
        "Deux variantes sont identiques, ou une variante n'a pas de prix alors que les autres en ont un : le client ne peut pas choisir et le stock se mélange.",
      action: "Supprimez ou différenciez les variantes en double.",
    },
    en: {
      name: "Inconsistent variants",
      message:
        "Two variants are identical, or one variant has no price while the others do, which confuses shoppers and mixes up stock.",
      action: "Remove or differentiate the duplicate variants.",
    },
    ar: {
      name: "متغيّرات غير متسقة",
      message:
        "متغيّران متطابقان، أو متغيّر بلا سعر بينما للآخرين سعر: لا يستطيع الزبون الاختيار ويختلط المخزون.",
      action: "احذف المتغيّرات المكررة أو ميّز بينها.",
    },
  },
  R14: {
    severity: "minor",
    fr: {
      name: "Référencement de base absent",
      message:
        "Cette fiche n'a ni titre ni description pour Google, ou son adresse est dupliquée : elle part avec un handicap dans les résultats.",
      action: "Renseignez titre SEO et méta-description, avec une URL unique.",
    },
    en: {
      name: "Missing basic SEO",
      message:
        "This listing has no SEO title/description, or its URL is duplicated, which hurts it in search results.",
      action: "Set an SEO title and meta description, with a unique URL.",
    },
    ar: {
      name: "أساسيات SEO مفقودة",
      message:
        "هذه البطاقة بلا عنوان أو وصف لمحركات البحث، أو رابطها مكرر: تنطلق بعيب في النتائج.",
      action: "أدخل عنوان SEO ووصفًا تعريفيًا، برابط فريد.",
    },
  },
});


// Traductions ES/PT des 14 règles (routes /es et /pt) : mêmes sévérités,
// mêmes poids, seuls les textes changent. Parité prouvée par test.
const RULE_META_ES_PT = Object.freeze({
  es: Object.freeze({
    R01: { name: "SKU ausente", message: "Esta variante no tiene referencia (SKU). Tu stock y la preparación de pedidos pueden confundirla con otro producto.", action: "Asigna un SKU único a cada variante." },
    R02: { name: "SKU duplicado", message: "Esta referencia la usan varios productos. Es imposible saber cuál se envía en el pedido.", action: "Haz que cada SKU sea único y guarda el historial en una nota." },
    R03: { name: "Precio ausente o cero", message: "Este producto está en venta sin un precio válido: no se puede comprar correctamente.", action: "Introduce un precio de venta estrictamente positivo." },
    R04: { name: "Precio promocional incoherente", message: "El precio tachado es inferior o igual al precio de venta, o el descuento parece irreal: la promoción mostrada es falsa.", action: "Corrige el precio tachado o retira la promoción." },
    R05: { name: "Producto vendible sin stock", message: "Este producto es visible en la tienda pero está agotado.", action: "Repón stock, oculta el producto o activa el aviso de disponibilidad." },
    R06: { name: "Stock negativo", message: "El stock mostrado es negativo: tus cifras de stock ya no son fiables.", action: "Recuenta y corrige el stock, y revisa las ventas recientes." },
    R07: { name: "Imagen ausente", message: "Este producto no tiene ninguna foto: los clientes casi nunca compran sin imagen.", action: "Añade al menos una foto nítida del producto." },
    R08: { name: "Descripción ausente o demasiado corta", message: "La ficha no tiene una descripción útil: el cliente no sabe qué compra, y Google tampoco.", action: "Escribe 2–3 frases: uso, material/dimensiones, beneficio." },
    R09: { name: "Título ausente, corto o duplicado", message: "El título está ausente, es demasiado corto o lo comparten varios productos: tus clientes y Google se pierden.", action: "Da a cada producto un título distinto y descriptivo." },
    R10: { name: "Categoría / tipo ausente", message: "Este producto no está en ninguna categoría: será difícil de encontrar en la tienda.", action: "Introduce el tipo y la categoría del producto." },
    R11: { name: "Código de barras ausente o duplicado", message: "Sin un código de barras único, muchos canales de venta rechazarán este producto.", action: "Introduce el código de barras oficial, único por variante." },
    R12: { name: "Peso ausente", message: "Sin peso, tus gastos de envío calculados pueden ser incorrectos.", action: "Pesa e introduce el peso del producto embalado." },
    R13: { name: "Variantes incoherentes", message: "Dos variantes son idénticas, o una variante no tiene precio mientras las demás sí: el cliente no puede elegir y el stock se mezcla.", action: "Elimina o diferencia las variantes duplicadas." },
    R14: { name: "SEO básico ausente", message: "Esta ficha no tiene título ni descripción para Google, o su dirección está duplicada: parte con desventaja en los resultados.", action: "Introduce título SEO y metadescripción, con una URL única." },
  }),
  pt: Object.freeze({
    R01: { name: "SKU em falta", message: "Esta variante não tem referência (SKU). O seu stock e a preparação de encomendas podem confundi-la com outro produto.", action: "Atribua um SKU único a cada variante." },
    R02: { name: "SKU duplicado", message: "Esta referência é usada por vários produtos. É impossível saber qual parte na encomenda.", action: "Torne cada SKU único e guarde o histórico numa nota." },
    R03: { name: "Preço em falta ou zero", message: "Este produto está à venda sem um preço válido: não pode ser comprado corretamente.", action: "Introduza um preço de venda estritamente positivo." },
    R04: { name: "Preço promocional incoerente", message: "O preço riscado é inferior ou igual ao preço de venda, ou o desconto parece irreal: a promoção mostrada é falsa.", action: "Corrija o preço riscado ou retire a promoção." },
    R05: { name: "Produto vendável sem stock", message: "Este produto está visível na loja mas esgotado.", action: "Reponha o stock, oculte o produto ou ative o aviso de disponibilidade." },
    R06: { name: "Stock negativo", message: "O stock mostrado é negativo: os seus números de stock deixaram de ser fiáveis.", action: "Reconte e corrija o stock, e verifique as vendas recentes." },
    R07: { name: "Imagem em falta", message: "Este produto não tem nenhuma fotografia: os clientes quase nunca compram sem imagem.", action: "Adicione pelo menos uma fotografia nítida do produto." },
    R08: { name: "Descrição em falta ou demasiado curta", message: "A ficha não tem uma descrição útil: o cliente não sabe o que compra, e o Google também não.", action: "Escreva 2–3 frases: utilização, material/dimensões, benefício." },
    R09: { name: "Título em falta, curto ou duplicado", message: "O título está em falta, é demasiado curto ou é partilhado por vários produtos: os seus clientes e o Google perdem-se.", action: "Dê a cada produto um título distinto e descritivo." },
    R10: { name: "Categoria / tipo em falta", message: "Este produto não está em nenhuma categoria: será difícil de encontrar na loja.", action: "Introduza o tipo e a categoria do produto." },
    R11: { name: "Código de barras em falta ou duplicado", message: "Sem um código de barras único, muitos canais de venda recusarão este produto.", action: "Introduza o código de barras oficial, único por variante." },
    R12: { name: "Peso em falta", message: "Sem peso, os seus custos de envio calculados podem estar errados.", action: "Pese e introduza o peso do produto embalado." },
    R13: { name: "Variantes incoerentes", message: "Duas variantes são idênticas, ou uma variante não tem preço enquanto as outras têm: o cliente não consegue escolher e o stock mistura-se.", action: "Elimine ou diferencie as variantes duplicadas." },
    R14: { name: "SEO básico em falta", message: "Esta ficha não tem título nem descrição para o Google, ou o seu endereço está duplicado: parte em desvantagem nos resultados.", action: "Introduza título SEO e meta-descrição, com um URL único." },
  }),
});

export function getRuleMeta(ruleId, locale = "fr") {
  const meta = RULE_META[ruleId];
  if (!meta) return null;
  if (locale === "es" || locale === "pt") {
    return {
      id: ruleId,
      severity: meta.severity,
      weight: RULE_WEIGHTS[ruleId],
      ...RULE_META_ES_PT[locale][ruleId],
    };
  }
  const lang = locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
  return { id: ruleId, severity: meta.severity, weight: RULE_WEIGHTS[ruleId], ...meta[lang] };
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeKey(value) {
  return text(value).toLowerCase().replace(/\s+/g, " ");
}

function stripHtml(value) {
  return text(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isActive(product) {
  const status = normalizeKey(product?.status);
  if (!status) return true;
  return !["draft", "archived", "inactive", "brouillon", "archive", "archivé"].includes(status);
}

function variantsOf(product) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  return variants.length > 0 ? variants : [{}];
}

function isPhysical(product, variant) {
  if (product?.requiresShipping === false || variant?.requiresShipping === false) return false;
  return true;
}

export function scoreLabel(score, hasCritical, locale = "fr") {
  const labels =
    locale === "en"
      ? ["Excellent", "Good", "Needs fixing", "Critical"]
      : locale === "es"
        ? ["Excelente", "Bueno", "Por corregir", "Crítico"]
        : locale === "pt"
          ? ["Excelente", "Bom", "A corrigir", "Crítico"]
          : locale === "ar" || locale === "dz"
            ? ["ممتاز", "جيد", "يحتاج إلى تصحيح", "حرج"]
            : ["Excellent", "Bon", "À corriger", "Critique"];
  if (score >= 90 && !hasCritical) return labels[0];
  if (score >= 75) return labels[1];
  if (score >= 50) return labels[2];
  return labels[3];
}

/**
 * Analyse un catalogue normalisé.
 * @param {Array<object>} products produits {title, description, status, type,
 *   category, handle, seoTitle, seoDescription, images[], variants[{sku,
 *   price, compareAtPrice, inventory, inventoryTracked, barcode, weight,
 *   options[]}]}
 * @returns rapport {score, label, analyzedProducts, skippedDrafts, counts,
 *   findings, ruleSummary, topFixes}
 */
export function analyzeCatalogue(products, { locale = "fr" } = {}) {
  const list = Array.isArray(products) ? products : [];
  const active = list.filter(isActive);
  const skippedDrafts = list.length - active.length;
  const findings = [];
  const affected = new Map(); // ruleId -> Set(productIndex)

  function add(ruleId, productIndex, product, variant, value, severityOverride) {
    const meta = getRuleMeta(ruleId, locale);
    findings.push({
      ruleId,
      ruleName: meta.name,
      severity: severityOverride || meta.severity,
      productTitle: text(product?.title) || "(sans titre)",
      sku: text(variant?.sku) || null,
      value: value ?? null,
      message: meta.message,
      action: meta.action,
    });
    if (!affected.has(ruleId)) affected.set(ruleId, new Set());
    affected.get(ruleId).add(productIndex);
  }

  // Index transversaux (doublons)
  const skuOwners = new Map();
  const barcodeOwners = new Map();
  const titleOwners = new Map();
  const handleOwners = new Map();
  active.forEach((product, index) => {
    const titleKey = normalizeKey(product?.title);
    if (titleKey) {
      if (!titleOwners.has(titleKey)) titleOwners.set(titleKey, []);
      titleOwners.get(titleKey).push(index);
    }
    const handleKey = normalizeKey(product?.handle);
    if (handleKey) {
      if (!handleOwners.has(handleKey)) handleOwners.set(handleKey, []);
      handleOwners.get(handleKey).push(index);
    }
    for (const variant of variantsOf(product)) {
      const skuKey = normalizeKey(variant?.sku);
      if (skuKey) {
        if (!skuOwners.has(skuKey)) skuOwners.set(skuKey, []);
        skuOwners.get(skuKey).push(index);
      }
      const barcodeKey = normalizeKey(variant?.barcode);
      if (barcodeKey) {
        if (!barcodeOwners.has(barcodeKey)) barcodeOwners.set(barcodeKey, []);
        barcodeOwners.get(barcodeKey).push(index);
      }
    }
  });

  active.forEach((product, index) => {
    const variants = variantsOf(product);
    const title = text(product?.title);

    for (const variant of variants) {
      const sku = text(variant?.sku);
      if (!sku) add("R01", index, product, variant, null);
      else if ((skuOwners.get(normalizeKey(sku)) || []).length > 1)
        add("R02", index, product, variant, sku);

      const price = variant?.price;
      if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
        add("R03", index, product, variant, price ?? null);
      } else {
        const compare = variant?.compareAtPrice;
        if (typeof compare === "number" && Number.isFinite(compare) && compare > 0) {
          if (compare <= price || (compare - price) / compare > 0.9)
            add("R04", index, product, variant, compare);
        }
      }

      const inventory = variant?.inventory;
      if (typeof inventory === "number" && inventory < 0)
        add("R06", index, product, variant, inventory);

      const barcode = text(variant?.barcode);
      if (!barcode) {
        if (isPhysical(product, variant)) add("R11", index, product, variant, null);
      } else if ((barcodeOwners.get(normalizeKey(barcode)) || []).length > 1) {
        add("R11", index, product, variant, barcode, "major");
      }

      const weight = variant?.weight;
      if (
        isPhysical(product, variant) &&
        (typeof weight !== "number" || !Number.isFinite(weight) || weight <= 0)
      )
        add("R12", index, product, variant, weight ?? null);
    }

    const tracked = variants.filter((v) => v?.inventoryTracked !== false);
    const totalStock = tracked.reduce(
      (sum, v) => sum + (typeof v?.inventory === "number" ? v.inventory : 0),
      0,
    );
    const hasStockData = tracked.some((v) => typeof v?.inventory === "number");
    if (hasStockData && tracked.length > 0 && totalStock <= 0)
      add("R05", index, product, null, totalStock);

    const images = Array.isArray(product?.images)
      ? product.images.filter((src) => text(src))
      : [];
    if (images.length === 0) add("R07", index, product, null, null);

    if (stripHtml(product?.description).length < 50)
      add("R08", index, product, null, stripHtml(product?.description).length);

    if (
      title.length < 10 ||
      (title && (titleOwners.get(normalizeKey(title)) || []).length > 1)
    )
      add("R09", index, product, null, title || null);

    if (!text(product?.type) && !text(product?.category))
      add("R10", index, product, null, null);

    // R13 : options dupliquées ou prix incohérent entre variantes
    const optionKeys = variants.map((v) =>
      (Array.isArray(v?.options) ? v.options : []).map(normalizeKey).join(" / "),
    );
    const hasDuplicateOptions =
      optionKeys.some(Boolean) &&
      new Set(optionKeys.filter(Boolean)).size !== optionKeys.filter(Boolean).length;
    const pricedCount = variants.filter(
      (v) => typeof v?.price === "number" && v.price > 0,
    ).length;
    if (hasDuplicateOptions || (variants.length > 1 && pricedCount > 0 && pricedCount < variants.length))
      add("R13", index, product, null, null);

    const handle = normalizeKey(product?.handle);
    if (
      (!text(product?.seoTitle) && !text(product?.seoDescription)) ||
      (handle && (handleOwners.get(handle) || []).length > 1)
    )
      add("R14", index, product, null, text(product?.handle) || null);
  });

  const analyzed = active.length;
  let penalty = 0;
  const ruleSummary = Object.keys(RULE_WEIGHTS).map((ruleId) => {
    const meta = getRuleMeta(ruleId, locale);
    const affectedCount = affected.get(ruleId)?.size || 0;
    const rulePenalty = analyzed > 0 ? meta.weight * (affectedCount / analyzed) : 0;
    penalty += rulePenalty;
    return {
      ruleId,
      name: meta.name,
      severity: meta.severity,
      weight: meta.weight,
      affectedProducts: affectedCount,
      findings: findings.filter((f) => f.ruleId === ruleId).length,
      penalty: Math.round(rulePenalty * 100) / 100,
      action: meta.action,
    };
  });

  const score = analyzed === 0 ? 100 : Math.max(0, Math.min(100, Math.round(100 - penalty)));
  const counts = { critical: 0, major: 0, minor: 0 };
  for (const finding of findings) counts[finding.severity] += 1;

  const severityRank = { critical: 0, major: 1, minor: 2 };
  findings.sort(
    (a, b) =>
      severityRank[a.severity] - severityRank[b.severity] ||
      a.ruleId.localeCompare(b.ruleId) ||
      a.productTitle.localeCompare(b.productTitle),
  );

  const topFixes = ruleSummary
    .filter((rule) => rule.affectedProducts > 0)
    .sort((a, b) => b.penalty - a.penalty || b.weight - a.weight)
    .slice(0, 3);

  return {
    score,
    label: scoreLabel(score, counts.critical > 0, locale),
    analyzedProducts: analyzed,
    skippedDrafts,
    counts,
    findings,
    ruleSummary,
    topFixes,
  };
}
