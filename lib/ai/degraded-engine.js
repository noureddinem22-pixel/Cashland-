// Réponses de secours quand aucun moteur de langage ne peut être joint.
//
// Le chat garde le Worker comme moteur, puis la passerelle. Quand les deux
// tombent (quota Workers AI épuisé, clé absente), la route renvoyait un 503 nu :
// le visiteur repartait sans même savoir ce qu'est le produit, comment acheter
// ou comment activer sa clé. Ce module ne fait pas semblant de parler : il
// détecte une intention dans les six langues servies et répond avec des faits
// vérifiables (catalogues de prix, outils, pages légales), en annonçant le mode
// réduit. Aucun appel réseau, aucune invention, aucun quota consommé.

import { getBillingConfig } from "../billing/config.js";
import { formatMoney } from "../billing/format.js";
import {
  currencyLocale,
  getPrice,
  listDisplayCurrencies,
} from "../billing/pricing.js";

export const DEGRADED_LOCALES = ["fr", "en", "es", "pt", "ar", "dz"];

const DEGRADED_NOTICE = {
  fr: "Le moteur IA est momentanément indisponible : je réponds en mode réduit, avec les informations vérifiées du service.",
  en: "The AI engine is temporarily unavailable: I am answering in reduced mode, with the verified information about the service.",
  es: "El motor de IA no está disponible en este momento: respondo en modo reducido, con la información verificada del servicio.",
  pt: "O motor de IA está temporariamente indisponível: respondo em modo reduzido, com as informações verificadas do serviço.",
  ar: "محرك الذكاء الاصطناعي غير متاح مؤقتًا: أجيب في وضع محدود، بمعلومات الخدمة المؤكدة.",
};

const LINKS = {
  pricing: "/pricing",
  tools: "/outils",
  apps: "/apps",
  services: "/services",
  contact: "/contact",
  privacy: "/confidentialite",
  legal: "/mentions-legales",
  terms: "/cgv",
  affiliate: "/transparence-affiliation",
};

function languageList(locale) {
  const lists = {
    fr: "français, darija algérienne, anglais, espagnol, portugais et arabe",
    en: "French, Algerian Darija, English, Spanish, Portuguese and Arabic",
    es: "francés, darija argelino, inglés, español, portugués y árabe",
    pt: "francês, darija argelino, inglês, espanhol, português e árabe",
    ar: "الفرنسية، الدارجة الجزائرية، الإنجليزية، الإسبانية، البرتغالية والعربية",
  };
  return lists[locale] || lists.fr;
}

// Le prix vient du catalogue local (lib/billing/pricing.js), jamais d'un taux
// inventé : le chat annonce la devise réellement facturée et renvoie aux autres.
function proPriceLine(facts, locale) {
  if (!facts.monthlyPrice || !facts.yearlyPrice) return "";
  const { monthlyPrice: m, yearlyPrice: y, currencyLabel: cur } = facts;
  const lines = {
    fr: ` Pro coûte ${m} par mois ou ${y} par an, facturé en ${cur} ; chacune des ${facts.currencyCount} devises du catalogue a son propre prix local.`,
    en: ` Pro costs ${m} per month or ${y} per year, charged in ${cur}; each of the ${facts.currencyCount} catalogue currencies has its own local price.`,
    es: ` Pro cuesta ${m} al mes o ${y} al año, cobrado en ${cur}; cada una de las ${facts.currencyCount} monedas del catálogo tiene su precio local.`,
    pt: ` O Pro custa ${m} por mês ou ${y} por ano, cobrado em ${cur}; cada uma das ${facts.currencyCount} moedas do catálogo tem o seu preço local.`,
    ar: ` تكلف خطة Pro ${m} شهريًا أو ${y} سنويًا، والفوترة بـ${cur}؛ ولكل عملة من ${facts.currencyCount} عملات الكتالوج سعرها المحلي.`,
  };
  return lines[locale] || lines.fr;
}

// Chaque intention porte ses mots-clés dans les six langues : un visiteur qui
// écrit « cuanto cuesta » ou « كم الثمن » tombe sur la même réponse vérifiée.
const INTENTS = [
  {
    id: "pricing",
    keywords: [
      "prix",
      "tarif",
      "tarifs",
      "abonnement",
      "combien",
      "coute",
      "coûte",
      "cout",
      "price",
      "pricing",
      "subscription",
      "cost",
      "plan",
      "plans",
      "precio",
      "precios",
      "suscripcion",
      "suscripción",
      "cuanto",
      "cuánto",
      "cuesta",
      "preco",
      "preço",
      "precos",
      "preços",
      "assinatura",
      "quanto",
      "custa",
      "سعر",
      "الأسعار",
      "الثمن",
      "اشتراك",
      "كم",
    ],
    answer: {
      fr: (facts) =>
        `Le plan gratuit donne ${facts.freeDaily} messages par jour, sans carte bancaire. Pro en donne ${facts.proDaily} par jour, Business 500 par jour et Entreprise n'a pas de plafond applicatif (la limite du Worker reste la seule).${proPriceLine(facts, "fr")} Le détail par devise est sur ${LINKS.pricing}.`,
      en: (facts) =>
        `The free plan gives ${facts.freeDaily} messages a day, no card needed. Pro gives ${facts.proDaily} a day, Business 500 a day, and Enterprise has no application cap (the Worker limit is the only one).${proPriceLine(facts, "en")} The per-currency breakdown is on ${LINKS.pricing}.`,
      es: (facts) =>
        `El plan gratuito da ${facts.freeDaily} mensajes al día, sin tarjeta. Pro da ${facts.proDaily} al día, Business 500 al día y Empresa no tiene tope de aplicación (el límite del Worker sigue siendo el único).${proPriceLine(facts, "es")} El detalle por moneda está en ${LINKS.pricing}.`,
      pt: (facts) =>
        `O plano gratuito dá ${facts.freeDaily} mensagens por dia, sem cartão. O Pro dá ${facts.proDaily} por dia, o Business 500 por dia e o Enterprise não tem limite de aplicação (o limite do Worker continua a ser o único).${proPriceLine(facts, "pt")} O detalhe por moeda está em ${LINKS.pricing}.`,
      ar: (facts) =>
        `الخطة المجانية تمنح ${facts.freeDaily} رسائل يوميًا دون بطاقة بنكية. خطة Pro تمنح ${facts.proDaily} يوميًا، وBusiness 500 يوميًا، وخطة Enterprise دون سقف للتطبيقات (حدّ Worker يبقى الوحيد).${proPriceLine(facts, "ar")} التفاصيل بكل عملة على ${LINKS.pricing}.`,
    },
  },
  {
    id: "trial",
    keywords: [
      "essai",
      "trial",
      "prueba",
      "teste",
      "demo",
      "تجربة",
      "مجانية",
    ],
    answer: {
      fr: (facts) =>
        facts.trialDays > 0 && facts.checkoutOpen
          ? `Un essai de ${facts.trialDays} jours est configuré sur Pro : la facturation ne commence qu'après l'essai. Le plan gratuit reste disponible en parallèle (${facts.freeDaily} messages par jour). Détails sur ${LINKS.pricing}.`
          : `Aucun essai gratuit n'est activé aujourd'hui. Le plan gratuit donne ${facts.freeDaily} messages par jour sans carte bancaire, Pro en donne ${facts.proDaily}, et la commande d'une licence est expliquée sur ${LINKS.pricing}.`,
      en: (facts) =>
        facts.trialDays > 0 && facts.checkoutOpen
          ? `Pro comes with a ${facts.trialDays}-day trial: billing starts only after it ends. The free plan stays available too (${facts.freeDaily} messages a day). Details on ${LINKS.pricing}.`
          : `No free trial is active today. The free plan gives ${facts.freeDaily} messages a day without a card, Pro gives ${facts.proDaily}, and ordering a licence is explained on ${LINKS.pricing}.`,
      es: (facts) =>
        facts.trialDays > 0 && facts.checkoutOpen
          ? `Pro incluye una prueba de ${facts.trialDays} días: la facturación empieza al terminar. El plan gratuito sigue disponible (${facts.freeDaily} mensajes al día). Detalles en ${LINKS.pricing}.`
          : `Hoy no hay prueba gratuita activa. El plan gratuito da ${facts.freeDaily} mensajes al día sin tarjeta, Pro da ${facts.proDaily}, y la compra de una licencia se explica en ${LINKS.pricing}.`,
      pt: (facts) =>
        facts.trialDays > 0 && facts.checkoutOpen
          ? `O Pro inclui um teste de ${facts.trialDays} dias: a faturação só começa no fim. O plano gratuito continua disponível (${facts.freeDaily} mensagens por dia). Detalhes em ${LINKS.pricing}.`
          : `Hoje não há teste gratuito ativo. O plano gratuito dá ${facts.freeDaily} mensagens por dia sem cartão, o Pro dá ${facts.proDaily}, e a compra de uma licença está explicada em ${LINKS.pricing}.`,
      ar: (facts) =>
        facts.trialDays > 0 && facts.checkoutOpen
          ? `تتضمن خطة Pro تجربة مجانية لمدة ${facts.trialDays} يومًا، ولا تبدأ الفوترة إلا بعدها. وتبقى الخطة المجانية متاحة (${facts.freeDaily} رسائل يوميًا). التفاصيل على ${LINKS.pricing}.`
          : `لا توجد تجربة مجانية مفعّلة اليوم. الخطة المجانية تمنح ${facts.freeDaily} رسائل يوميًا دون بطاقة، وخطة Pro ${facts.proDaily}، وشراء رخصة مشروح على ${LINKS.pricing}.`,
    },
  },
  {
    id: "order",
    keywords: [
      "commander",
      "acheter",
      "achat",
      "payer",
      "paiement",
      "souscrire",
      "facture",
      "buy",
      "buying",
      "order",
      "purchase",
      "pay",
      "payment",
      "invoice",
      "comprar",
      "pedido",
      "pagar",
      "pago",
      "factura",
      "suscribirse",
      "comprar",
      "encomenda",
      "pagar",
      "pagamento",
      "fatura",
      "assinar",
      "شراء",
      "أشتري",
      "دفع",
      "فاتورة",
      "طلب",
    ],
    answer: {
      fr: () =>
        `Le paiement en ligne est fermé pour le moment. Sur ${LINKS.pricing}, le bouton « Commander une licence » ouvre un formulaire : nous répondons par e-mail ou WhatsApp avec les instructions de paiement, puis nous envoyons votre clé DAHKA après réception.`,
      en: () =>
        `Online payment is closed for now. On ${LINKS.pricing}, the "Commander une licence" button opens a short form: we reply by e-mail or WhatsApp with the payment instructions, then send your DAHKA key once payment is received.`,
      es: () =>
        `El pago en línea está cerrado por ahora. En ${LINKS.pricing}, el botón de pedido abre un formulario: respondemos por correo o WhatsApp con las instrucciones de pago y enviamos tu clave DAHKA al recibirlo.`,
      pt: () =>
        `O pagamento online está fechado por agora. Em ${LINKS.pricing}, o botão de encomenda abre um formulário: respondemos por e-mail ou WhatsApp com as instruções de pagamento e enviamos a sua chave DAHKA após a receção.`,
      ar: () =>
        `الدفع الإلكتروني مغلق حاليًا. في ${LINKS.pricing}، زر الطلب يفتح استمارة: نجيب عبر البريد أو واتساب بتعليمات الدفع، ثم نرسل مفتاح DAHKA بعد استلام المبلغ.`,
    },
  },
  {
    id: "activate",
    keywords: [
      "cle",
      "clé",
      "cles",
      "clés",
      "activation",
      "activer",
      "licence",
      "licencia",
      "key",
      "keys",
      "activate",
      "license",
      "licence key",
      "clave",
      "activar",
      "licencia",
      "chave",
      "ativar",
      "licenca",
      "licença",
      "مفتاح",
      "تفعيل",
      "رخصة",
    ],
    answer: {
      fr: () =>
        `Collez votre clé DAHKA dans le panneau « J'ai reçu une clé DAHKA » en bas de ${LINKS.pricing} (#license), puis validez. La clé est vérifiée hors ligne et active le même accès sur un autre appareil ; ne la publiez jamais.`,
      en: () =>
        `Paste your DAHKA key into the "J'ai reçu une clé DAHKA" panel at the bottom of ${LINKS.pricing} (#license) and confirm. The key is verified offline and unlocks the same access on another device; never post it publicly.`,
      es: () =>
        `Pega tu clave DAHKA en el panel « J'ai reçu une clé DAHKA » al final de ${LINKS.pricing} (#license) y valida. La clave se verifica sin conexión y activa el mismo acceso en otro dispositivo; no la publiques.`,
      pt: () =>
        `Cole a sua chave DAHKA no painel « J'ai reçu une clé DAHKA » no fim de ${LINKS.pricing} (#license) e confirme. A chave é verificada offline e ativa o mesmo acesso noutro dispositivo; nunca a publique.`,
      ar: () =>
        `ألصق مفتاح DAHKA في لوحة « J'ai reçu une clé DAHKA » أسفل ${LINKS.pricing} (#license) ثم أكّد. يُتحقَّق من المفتاح دون اتصال ويفعّل نفس الوصول على جهاز آخر؛ لا تنشره علنًا.`,
    },
  },
  {
    id: "languages",
    keywords: [
      "langue",
      "langues",
      "darija",
      "arabe",
      "anglais",
      "espagnol",
      "portugais",
      "francais",
      "français",
      "language",
      "languages",
      "arabic",
      "english",
      "spanish",
      "portuguese",
      "french",
      "idioma",
      "idiomas",
      "arabe",
      "ingles",
      "inglés",
      "espanol",
      "español",
      "portugues",
      "portugués",
      "frances",
      "francés",
      "lingua",
      "linguas",
      "línguas",
      "arabe",
      "ingles",
      "espanhol",
      "portugues",
      "frances",
      "لغة",
      "لغات",
      "دارجة",
      "عربية",
      "إنجليزية",
    ],
    answer: {
      fr: () =>
        `Le chat répond dans la langue de votre dernier message : ${languageList("fr")}.`,
      en: () =>
        `The chat replies in the language of your last message: ${languageList("en")}.`,
      es: () =>
        `El chat responde en el idioma de tu último mensaje: ${languageList("es")}.`,
      pt: () =>
        `O chat responde no idioma da sua última mensagem: ${languageList("pt")}.`,
      ar: () => `يجيب المحادثة بلغة رسالتك الأخيرة: ${languageList("ar")}.`,
    },
  },
  {
    id: "tools",
    keywords: [
      "outil",
      "outils",
      "calcul",
      "calculatrice",
      "tva",
      "marge",
      "roas",
      "prix de vente",
      "cod",
      "tool",
      "tools",
      "calculator",
      "margin",
      "vat",
      "sell price",
      "herramienta",
      "herramientas",
      "calculadora",
      "margen",
      "iva",
      "ferramenta",
      "ferramentas",
      "calculadora",
      "margem",
      "iva",
      "أداة",
      "أدوات",
      "حاسبة",
      "هامش",
    ],
    answer: {
      fr: () =>
        `Les outils gratuits sont sur ${LINKS.tools} : TVA, marge nette, ROAS, prix de vente, COD, commission d'affiliation, objectif de chiffre d'affaires, CAC/LTV. Ils calculent en local, sans compte.`,
      en: () =>
        `Free tools live on ${LINKS.tools}: VAT, net margin, ROAS, selling price, COD, affiliate commission, revenue target, CAC/LTV. They compute locally, no account needed.`,
      es: () =>
        `Las herramientas gratuitas están en ${LINKS.tools}: IVA, margen neto, ROAS, precio de venta, COD, comisión de afiliación, objetivo de facturación, CAC/LTV. Calculan en local, sin cuenta.`,
      pt: () =>
        `As ferramentas gratuitas estão em ${LINKS.tools}: IVA, margem líquida, ROAS, preço de venda, COD, comissão de afiliação, objetivo de faturação, CAC/LTV. Calculam localmente, sem conta.`,
      ar: () =>
        `الأدوات المجانية على ${LINKS.tools}: الضريبة، الهامش الصافي، ROAS، سعر البيع، COD، عمولة التسويق بالعمولة، هدف رقم الأعمال، CAC/LTV. تُحسب محليًا دون حساب.`,
    },
  },
  {
    id: "apps",
    keywords: [
      "application",
      "applications",
      "apps",
      "boalem",
      "dzirigpt",
      "aura",
      "dreaming",
      "nexus",
      "app",
      "apps",
      "aplicacion",
      "aplicación",
      "aplicaciones",
      "aplicacao",
      "aplicação",
      "aplicações",
      "تطبيق",
      "تطبيقات",
    ],
    answer: {
      fr: () =>
        `Douze applications sont sur ${LINKS.apps} : devis, réparation, qualification commerciale, marge, TVA, ROAS, contenu, veille. Elles sont déterministes : même entrée, même résultat, sans modèle de langage.`,
      en: () =>
        `Twelve applications are on ${LINKS.apps}: quotes, repair, lead qualification, margin, VAT, ROAS, content, watch. They are deterministic: same input, same result, no language model involved.`,
      es: () =>
        `Hay doce aplicaciones en ${LINKS.apps}: presupuestos, reparación, calificación comercial, margen, IVA, ROAS, contenido, vigilancia. Son deterministas: misma entrada, mismo resultado, sin modelo de lenguaje.`,
      pt: () =>
        `Há doze aplicações em ${LINKS.apps}: orçamentos, reparação, qualificação comercial, margem, IVA, ROAS, conteúdo, vigilância. São deterministas: mesma entrada, mesmo resultado, sem modelo de linguagem.`,
      ar: () =>
        `اثنا عشر تطبيقًا على ${LINKS.apps}: عروض أسعار، إصلاح، تأهيل تجاري، هامش، ضريبة، ROAS، محتوى، رصد. كلها حتمية: نفس المدخل، نفس النتيجة، دون نموذج لغوي.`,
    },
  },
  {
    id: "services",
    keywords: [
      "service",
      "services",
      "devis",
      "prestation",
      "accompagnement",
      "quote",
      "service",
      "consulting",
      "servicio",
      "servicios",
      "presupuesto",
      "servico",
      "serviço",
      "serviços",
      "orçamento",
      "خدمة",
      "خدمات",
      "عرض سعر",
    ],
    answer: {
      fr: () =>
        `Les prestations sont décrites sur ${LINKS.services} : audit, mise en place, accompagnement. Ce sont des demandes de devis, jamais un paiement en ligne.`,
      en: () =>
        `Services are described on ${LINKS.services}: audit, setup, coaching. They are quote requests, never an online payment.`,
      es: () =>
        `Los servicios están descritos en ${LINKS.services}: auditoría, implantación, acompañamiento. Son solicitudes de presupuesto, nunca un pago en línea.`,
      pt: () =>
        `Os serviços estão descritos em ${LINKS.services}: auditoria, implementação, acompanhamento. São pedidos de orçamento, nunca um pagamento online.`,
      ar: () =>
        `الخدمات مشروحة على ${LINKS.services}: تدقيق، تنفيذ، مواكبة. وهي طلبات عرض سعر، وليست دفعًا إلكترونيًا.`,
    },
  },
  {
    id: "capabilities",
    keywords: [
      "naviguer",
      "internet",
      "web",
      "image",
      "images",
      "photo",
      "api",
      "apis",
      "sso",
      "sieges",
      "sièges",
      "browse",
      "browsing",
      "image generation",
      "seats",
      "navegar",
      "imagen",
      "imagenes",
      "imágenes",
      "navegar",
      "imagem",
      "imagens",
      "تصفح",
      "صور",
      "واجهة برمجية",
    ],
    answer: {
      fr: () =>
        `Ce que le service ne fait pas : naviguer sur le web, générer des images. L'API DAHKA Apps existe à partir de Pro (5 000 appels par mois, 50 000 en Business) ; les sièges d'équipe et le SSO ne sont pas encore disponibles et ne sont donc pas vendus.`,
      en: () =>
        `What the service does not do: browse the web, generate images. The DAHKA Apps API starts with Pro (5,000 calls a month, 50,000 on Business); team seats and SSO are not available yet and are therefore not sold.`,
      es: () =>
        `Lo que el servicio no hace: navegar por la web ni generar imágenes. La API DAHKA Apps empieza en Pro (5 000 llamadas al mes, 50 000 en Business); los asientos de equipo y el SSO aún no existen y por eso no se venden.`,
      pt: () =>
        `O que o serviço não faz: navegar na web nem gerar imagens. A API DAHKA Apps começa no Pro (5 000 chamadas por mês, 50 000 no Business); lugares de equipa e SSO ainda não existem e por isso não são vendidos.`,
      ar: () =>
        `ما لا يفعله الخدمة: التصفح على الويب أو توليد الصور. واجهة DAHKA Apps تبدأ مع Pro (5000 نداء شهريًا، و50000 في Business)؛ مقاعد الفريق وSSO غير متاحة بعد ولذلك لا تُباع.`,
    },
  },
  {
    id: "identity",
    keywords: [
      "qui es-tu",
      "qui etes",
      "qui êtes",
      "c'est quoi",
      "presente",
      "présente",
      "dahka",
      "who are you",
      "what is",
      "about",
      "quien eres",
      "quién eres",
      "que es",
      "qué es",
      "quem es",
      "quem é",
      "o que e",
      "o que é",
      "من أنت",
      "ما هو",
      "دحكة",
    ],
    answer: {
      fr: () =>
        `Je suis l'assistant DAHKA : un chat pour les entrepreneurs et commerçants, en français et en darija d'abord. Le site propose aussi des outils de calcul gratuits (${LINKS.tools}) et douze applications déterministes (${LINKS.apps}).`,
      en: () =>
        `I am the DAHKA assistant: a chat for entrepreneurs and shop owners, French and Darija first. The site also offers free calculators (${LINKS.tools}) and twelve deterministic applications (${LINKS.apps}).`,
      es: () =>
        `Soy el asistente DAHKA: un chat para emprendedores y comerciantes, primero en francés y darija. El sitio ofrece además calculadoras gratuitas (${LINKS.tools}) y doce aplicaciones deterministas (${LINKS.apps}).`,
      pt: () =>
        `Sou o assistente DAHKA: um chat para empreendedores e comerciantes, primeiro em francês e darija. O site também oferece calculadoras gratuitas (${LINKS.tools}) e doze aplicações deterministas (${LINKS.apps}).`,
      ar: () =>
        `أنا مساعد DAHKA: محادثة لأصحاب الأعمال والتجار، بالفرنسية والدارجة أولًا. الموقع يقدّم أيضًا حاسبات مجانية (${LINKS.tools}) واثني عشر تطبيقًا حتميًا (${LINKS.apps}).`,
    },
  },
  {
    id: "privacy",
    keywords: [
      "donnees",
      "données",
      "confidentialite",
      "confidentialité",
      "rgpd",
      "vie privee",
      "vie privée",
      "privacy",
      "gdpr",
      "data",
      "privacidad",
      "datos",
      "rgpd",
      "privacidade",
      "dados",
      "rgpd",
      "خصوصية",
      "بيانات",
      "البيانات",
    ],
    answer: {
      fr: () =>
        `La politique de confidentialité est sur ${LINKS.privacy}. Aucune donnée de conversation n'est revendue.`,
      en: () =>
        `The privacy policy is on ${LINKS.privacy}. No conversation data is resold.`,
      es: () =>
        `La política de privacidad está en ${LINKS.privacy}. No se revenden datos de conversación.`,
      pt: () =>
        `A política de privacidade está em ${LINKS.privacy}. Nenhum dado de conversa é revendido.`,
      ar: () => `سياسة الخصوصية على ${LINKS.privacy}. لا تُباع بيانات المحادثات.`,
    },
  },
  {
    id: "legal",
    keywords: [
      "mentions legales",
      "mentions légales",
      "cgv",
      "cgu",
      "conditions",
      "retractation",
      "rétractation",
      "terms",
      "legal",
      "refund",
      "withdrawal",
      "terminos",
      "términos",
      "condiciones",
      "legal",
      "termos",
      "condicoes",
      "condições",
      "legal",
      "شروط",
      "قانوني",
      "إلغاء",
    ],
    answer: {
      fr: () =>
        `Les conditions de vente sont sur ${LINKS.terms} et les mentions légales sur ${LINKS.legal}. Le droit de rétractation de 14 jours ne s'applique pas à un contenu numérique exécuté immédiatement, avec accord exprès.`,
      en: () =>
        `Terms of sale are on ${LINKS.terms} and legal notice on ${LINKS.legal}. The 14-day withdrawal right does not apply to digital content performed immediately, with express consent.`,
      es: () =>
        `Las condiciones de venta están en ${LINKS.terms} y el aviso legal en ${LINKS.legal}. El derecho de desistimiento de 14 días no se aplica a contenido digital ejecutado de inmediato, con consentimiento expreso.`,
      pt: () =>
        `As condições de venda estão em ${LINKS.terms} e o aviso legal em ${LINKS.legal}. O direito de livre resolução de 14 dias não se aplica a conteúdo digital executado de imediato, com consentimento expresso.`,
      ar: () =>
        `شروط البيع على ${LINKS.terms} والإشعار القانوني على ${LINKS.legal}. حق العدول خلال 14 يومًا لا ينطبق على المحتوى الرقمي المنفّذ فورًا بموافقة صريحة.`,
    },
  },
  {
    id: "affiliate",
    keywords: [
      "affiliation",
      "affilie",
      "affilié",
      "commission",
      "lien sponsorise",
      "lien sponsorisé",
      "affiliate",
      "referral",
      "afiliacion",
      "afiliación",
      "comision",
      "comisión",
      "afiliacao",
      "afiliação",
      "comissao",
      "comissão",
      "العمولة",
      "تسويق بالعمولة",
      "شراكة",
    ],
    answer: {
      fr: () =>
        `Certains liens sont affiliés et rémunérés. La règle complète est publiée sur ${LINKS.affiliate}, page accessible même quand les pages légales sont fermées.`,
      en: () =>
        `Some links are affiliate links and earn a commission. The full rule is published on ${LINKS.affiliate}, reachable even while the legal pages are closed.`,
      es: () =>
        `Algunos enlaces son de afiliación y generan comisión. La regla completa está en ${LINKS.affiliate}, accesible incluso cuando las páginas legales están cerradas.`,
      pt: () =>
        `Alguns links são de afiliação e geram comissão. A regra completa está em ${LINKS.affiliate}, acessível mesmo quando as páginas legais estão fechadas.`,
      ar: () =>
        `بعض الروابط تابعة وتُدرّ عمولة. القاعدة الكاملة منشورة على ${LINKS.affiliate}، ويمكن الوصول إليها حتى عندما تكون الصفحات القانونية مغلقة.`,
    },
  },
  {
    id: "contact",
    keywords: [
      "contact",
      "contacter",
      "parler",
      "humain",
      "telephone",
      "téléphone",
      "whatsapp",
      "email",
      "e-mail",
      "human",
      "talk",
      "phone",
      "reach",
      "contacto",
      "hablar",
      "humano",
      "telefono",
      "teléfono",
      "correo",
      "contato",
      "falar",
      "humano",
      "telefone",
      "email",
      "اتصال",
      "تواصل",
      "هاتف",
      "واتساب",
      "بريد",
    ],
    answer: {
      fr: () =>
        `Écrivez-nous depuis ${LINKS.contact} : nous répondons par e-mail, et par WhatsApp quand le numéro est publié.`,
      en: () =>
        `Write to us from ${LINKS.contact}: we reply by e-mail, and on WhatsApp when a number is published.`,
      es: () =>
        `Escríbenos desde ${LINKS.contact}: respondemos por correo y por WhatsApp cuando hay número publicado.`,
      pt: () =>
        `Escreva-nos em ${LINKS.contact}: respondemos por e-mail e por WhatsApp quando há número publicado.`,
      ar: () =>
        `اكتب لنا من ${LINKS.contact}: نجيب بالبريد الإلكتروني وواتساب عندما يكون الرقم منشورًا.`,
    },
  },
];

const GENERIC = {
  fr: () =>
    `Je ne peux pas traiter cette question sans le moteur IA. Ce qui reste disponible tout de suite : les tarifs (${LINKS.pricing}), les outils gratuits (${LINKS.tools}), les applications (${LINKS.apps}) et le contact (${LINKS.contact}).`,
  en: () =>
    `I cannot answer this question without the AI engine. Still available right now: pricing (${LINKS.pricing}), free tools (${LINKS.tools}), applications (${LINKS.apps}) and contact (${LINKS.contact}).`,
  es: () =>
    `No puedo responder a esta pregunta sin el motor de IA. Sigue disponible ahora: tarifas (${LINKS.pricing}), herramientas gratuitas (${LINKS.tools}), aplicaciones (${LINKS.apps}) y contacto (${LINKS.contact}).`,
  pt: () =>
    `Não posso responder a esta pergunta sem o motor de IA. Continua disponível agora: preços (${LINKS.pricing}), ferramentas gratuitas (${LINKS.tools}), aplicações (${LINKS.apps}) e contacto (${LINKS.contact}).`,
  ar: () =>
    `لا أستطيع الإجابة عن هذا السؤال دون محرك الذكاء الاصطناعي. المتاح الآن: الأسعار (${LINKS.pricing})، الأدوات المجانية (${LINKS.tools})، التطبيقات (${LINKS.apps}) والتواصل (${LINKS.contact}).`,
};

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Les visiteurs écrivent rarement le mot-clé exact : « des factures »,
// « paiements », « invoices » ou « coûtent » ne doivent pas tomber sur « je ne
// sais pas ». On accepte donc une flexion finale courante des langues latines,
// jamais un préfixe. Les mots courts restent stricts : « cod » ne doit pas
// capturer « code », « data » ne doit pas capturer « date », « plan » ni « plante ».
function inflectionFor(needle, arabic) {
  if (arabic || needle.length < 4) return "";
  return needle.length === 4
    ? "(?:s|x)?"
    : "(?:s|x|e|es|ent|nt|er|ers|r|ant|ante|antes|ing|ed|ee|ees|ons|ez)?";
}

function containsKeyword(haystack, keyword) {
  const needle = normalize(keyword);
  if (!needle) return false;
  // Whole words only: "prix" must not match inside "caprix". Arabic glues the
  // definite article to the noun ("شراء" / "الشراء"), so the article is allowed
  // in front of an Arabic keyword instead of duplicating every entry.
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const arabic = /[\u0600-\u06FF]/.test(needle);
  // Grouped: `ال?` would make only the second letter optional.
  const article = arabic ? "(?:\u0627\u0644)?" : "";
  const inflection = inflectionFor(needle, arabic);
  return new RegExp(
    `(^|[^\\p{L}\\p{N}])${article}${escaped}${inflection}([^\\p{L}\\p{N}]|$)`,
    "u",
  ).test(haystack);
}

export function detectDegradedIntent(message) {
  const haystack = normalize(message);
  if (!haystack) return null;
  let best = null;
  for (const intent of INTENTS) {
    let score = 0;
    for (const keyword of intent.keywords) {
      if (containsKeyword(haystack, keyword)) score += 1;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { id: intent.id, score };
    }
  }
  return best ? best.id : null;
}

export function degradedFacts(env = process.env) {
  const billing = getBillingConfig(env);
  const currency = billing.currency || "eur";
  const monthly = getPrice("pro", "monthly", currency);
  const yearly = getPrice("pro", "yearly", currency);
  const money = (amount) =>
    amount === null ? "" : formatMoney(amount, currency, currencyLocale(currency));
  return {
    freeDaily: billing.freeDailyMessages,
    proDaily: billing.proDailyMessages,
    trialDays: billing.trialDays,
    // A trial is only real when a checkout can actually start it.
    checkoutOpen: Boolean(billing.ready),
    currency,
    currencyLabel: currency.toUpperCase(),
    monthlyPrice: money(monthly),
    yearlyPrice: money(yearly),
    currencyCount: listDisplayCurrencies().length,
  };
}

export function answerDegraded({ message, locale = "fr", env = process.env } = {}) {
  const text = String(message || "").trim();
  if (!text) return null;
  const resolved = DEGRADED_LOCALES.includes(locale) ? locale : "fr";
  const copyLocale = resolved === "dz" ? "ar" : resolved;
  const notice = DEGRADED_NOTICE[copyLocale] || DEGRADED_NOTICE.fr;

  const intentId = detectDegradedIntent(text);
  const intent = INTENTS.find((entry) => entry.id === intentId) || null;
  const facts = degradedFacts(env);
  const body = intent
    ? (intent.answer[copyLocale] || intent.answer.fr)(facts)
    : (GENERIC[copyLocale] || GENERIC.fr)();

  return {
    reply: `${notice}\n\n${body}`,
    intent: intent ? intent.id : "unknown",
    locale: resolved,
    degraded: true,
  };
}

export const DEGRADED_INTENTS = INTENTS.map((entry) => entry.id);
