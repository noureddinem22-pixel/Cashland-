const pricingMessagesBase = {
  fr: Object.freeze({
    pageTitle: "Tarifs — DAHKA IA",
    eyebrow: "ABONNEMENT",
    title: "Choisissez votre formule",
    subtitle: "Commencez gratuitement. Passez à Pro quand vous en avez besoin.",
    localeLabel: "Langue",
    free: "Gratuit",
    pro: "Pro",
    business: "Business",
    enterprise: "Entreprise",
    perMonth: "/ mois",
    perYear: "par an",
    freeMessages: "{count} messages par jour",
    languages: "Français et darija algérienne",
    noCard: "Sans carte bancaire",
    proDailyMessages: "Jusqu'à {count} messages par jour",
    annualBadge: "Le plus avantageux",
    annualSavings: "Économisez {percent} %",
    cancelAnytime: "Sans engagement, annulable à tout moment",
    trialNote: "{count} jours d'essai gratuit",
    trialDays: "{count} jours",
    onboarding: "Accompagnement au déploiement",
    privacy: "Confidentialité",
    legalMentions: "Mentions légales",
    terms: "CGV / CGU",
    contact: "Contact",
    products: "Produits",
    affiliateDisclosure: "Transparence affiliation",
    activationKey: "Clé d'activation pour vos autres appareils",
    securePayment: "Paiement sécurisé par {provider}",
    subscribeMonthly: "S'abonner au mensuel",
    subscribeYearly: "Choisir l'annuel",
    comingSoon: "Le paiement sera disponible prochainement.",
    manualLicenses:
      "Le paiement en ligne est fermé. Vous pouvez activer une clé DAHKA reçue directement de notre équipe.",
    manualCta: "J'ai reçu une clé DAHKA",
    manualBuy: "Commander une licence",
    manualBuySubject: "DAHKA Pro - commande de licence",
    manualBuyBody:
      "Bonjour,\n\nJe souhaite commander une licence DAHKA Pro.\n\nFormule : {interval}\nPrix affiché : {price}\n\nMerci de m'envoyer les instructions de paiement et ma clé d'activation.",
    openInGmail: "Ouvrir dans Gmail",
    openInWhatsApp: "Commander sur WhatsApp",
    copyOrder: "Copier la commande",
    copiedOrder: "Commande copiée",
    orderHelp:
      "Si votre messagerie ne s'ouvre pas, utilisez Gmail ou copiez la commande et envoyez-la à {email}.",
    manualOrder: {
      title: "Commander une licence",
      intro:
        "Laissez vos coordonnées : nous vous envoyons les instructions de paiement et votre clé DAHKA.",
      name: "Nom",
      email: "E-mail",
      interval: "Formule",
      monthly: "Mensuelle",
      yearly: "Annuelle (recommandée)",
      message: "Votre besoin",
      messagePlaceholder: "Échéance, volume, questions…",
      consent: "J'accepte d'être contacté au sujet de cette commande.",
      submit: "Envoyer la demande",
      submitting: "Envoi…",
      success: "Demande envoyée. Nous vous répondons rapidement.",
      error: "Envoi impossible. Réessayez ou écrivez-nous directement.",
      invalid: "Vérifiez les champs obligatoires.",
      close: "Fermer",
      optional: "facultatif",
      privacy: "Vos données servent uniquement à traiter cette commande.",
    },
    manualSteps: {
      title: "Comment commander",
      items: [
        "Choisissez la formule annuelle, puis « Commander une licence ».",
        "Nous vous envoyons les instructions de paiement par e-mail ou WhatsApp.",
        "Après paiement, vous recevez votre clé DAHKA et l’activez sur cet appareil.",
      ],
    },
    api: {
      title: "API DAHKA Apps",
      intro:
        "La même logique que nos outils, appelée depuis votre code : devis, réparation, qualification, marge, TVA, ROAS. Applications déterministes, sans modèle de langage ni réseau, donc vérifiables et facturables à l’appel.",
      included: "{count} appels API par mois inclus",
      unlimited: "Quota négocié au contrat",
      notIncluded: "L’API démarre avec l’offre Pro.",
      keys: "Créez et révoquez vos clés depuis votre compte : seul leur empreinte est conservée.",
      cta: "Ouvrir mon compte",
      metering:
        "La consommation est comptée par clé et par mois. C’est un compteur, pas encore une facture : le dépassement n’est pas facturé aujourd’hui.",
    },
    notifyMe: "Être prévenu de l’ouverture",
    notifySubject: "DAHKA Pro - ouverture des paiements",
    taxes: "Prix en {currency}. Taxes applicables calculées au paiement.",
    priceIn: "Prix en {currency}",
    chargedIn: "Vous serez facturé en {currency}.",
    fallbackNote:
      "Prix local affiché à titre indicatif ; la facturation reste en {currency}.",
    currency: "Devise",
    contactSales: "Contacter les ventes",
    included: "Inclus",
    teamSeats: "{count} sièges",
    apiAccess: "Accès API",
    prioritySupport: "Support prioritaire",
    manage: "Gérer mon abonnement",
    alreadySubscribed: "J'ai déjà un abonnement",
    noPrice: "Tarif à venir",
    freePlanCta: "Continuer",
    legalNote: "Les taxes finales sont calculées au moment du paiement.",
    businessDescription: "Pour les petites équipes",
    enterpriseDescription: "Pour les grandes organisations",
    faq: {
      title: "Questions fréquentes",
      noTrial: "non configuré",
      items: [
        {
          question: "Quel est le plafond du plan Pro ?",
          answer:
            "Le plan Pro autorise jusqu'à {proDaily} messages par jour. Le compteur se réinitialise à minuit UTC.",
        },
        {
          question: "Le plan gratuit est-il vraiment gratuit ?",
          answer:
            "Oui. Le plan gratuit donne {freeDaily} messages par jour, sans carte bancaire.",
        },
        {
          question: "Le chat répond-il en anglais ?",
          answer:
            "Non. L'interface peut être affichée en anglais, mais les réponses du modèle sont générées en français et en darija algérienne.",
        },
        {
          question: "Puis-je utiliser mon abonnement sur plusieurs appareils ?",
          answer:
            "Oui, avec votre clé d'activation DAHKA. Elle active le même accès sur un autre appareil.",
        },
        {
          question: "Puis-je annuler à tout moment ?",
          answer:
            "Oui. L'annulation se fait depuis le portail du prestataire de paiement ; l'accès reste actif jusqu'à la fin de la période payée.",
        },
        {
          question: "Y a-t-il un essai gratuit ?",
          answer:
            "Essai gratuit : {trial}. Le plan gratuit reste disponible sans carte bancaire.",
        },
        {
          question: "Dans quelle devise suis-je facturé ?",
          answer:
            "Le montant et la devise sont affichés au checkout. Si aucun prix local n'est configuré, la facturation reste dans la devise par défaut indiquée sur la page.",
        },
        {
          question: "Puis-je obtenir une facture ?",
          answer:
            "Oui. Les factures Stripe sont disponibles dans « Mon accès ». Avec Polar, utilisez le portail client du prestataire.",
        },
      ],
    },
    checkout: {
      redirecting: "Redirection…",
      unavailable: "Le paiement est indisponible.",
      consentTitle: "Consentement légal obligatoire :",
      consentLabel:
        "J'accepte les CGV/CGU, je demande l'accès immédiat au service numérique et je renonce expressément à mon droit de rétractation de 14 jours (article L221-28 du Code de la consommation).",
      consentTermsLink: "CGV / CGU",
      consentPrivacyLink: "Confidentialité",
      errors: {
        BILLING_NOT_CONFIGURED: "Le paiement n'est pas encore disponible.",
        LEGAL_NOT_CONFIGURED:
          "Les mentions légales et CGV ne sont pas encore configurées : le paiement en ligne reste fermé.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "Cochez la case d'acceptation des CGV/CGU et de renonciation au droit de rétractation (article L221-28) avant de payer.",
        PLAN_NOT_AVAILABLE: "Cette formule n'est pas disponible au paiement en ligne.",
        PRICE_NOT_CONFIGURED: "Aucun tarif n'est configuré pour cette devise.",
        CHECKOUT_FAILED: "Impossible de créer la session de paiement. Réessayez.",
      },
      success: "Paiement confirmé. Votre accès Pro est actif sur cet appareil.",
      incomplete: "Le paiement n'a pas été finalisé. Aucun montant n'a été débité.",
      failed: "Le paiement a échoué. Aucun montant n'a été débité.",
    },
    lead: {
      title: "Parler à l'équipe",
      intro: "Décrivez votre besoin : nous répondons sous un jour ouvré.",
      name: "Nom",
      email: "E-mail professionnel",
      company: "Entreprise",
      teamSize: "Taille de l'équipe",
      message: "Votre besoin",
      messagePlaceholder: "Nombre de sièges, cas d'usage, échéance…",
      consent: "J'accepte d'être contacté au sujet de cette demande.",
      submit: "Envoyer la demande",
      submitting: "Envoi…",
      success: "Demande envoyée. Nous vous répondons rapidement.",
      error: "Envoi impossible. Réessayez ou écrivez-nous directement.",
      invalid: "Vérifiez les champs obligatoires.",
      close: "Fermer",
      optional: "facultatif",
      privacy: "Vos données servent uniquement à répondre à cette demande.",
    },
    license: {
      checking: "Vérification de l'abonnement…",
      activeTitle: "Mon accès",
      inactiveTitle: "J'ai déjà un abonnement",
      activeIntro:
        "Votre abonnement est actif. Utilisez cette clé pour activer le même accès sur un autre appareil.",
      manualActiveIntro: "Votre accès Pro est actif sur cet appareil.",
      keyLabel: "Clé d'activation",
      copy: "Copier la clé",
      copied: "Clé copiée.",
      copyFailed: "Copie impossible. Sélectionnez la clé manuellement.",
      refresh: "Rafraîchir",
      manage: "Gérer mon abonnement",
      invoices: "Mes factures",
      loading: "Chargement…",
      noInvoices: "Aucune facture disponible.",
      invoiceUnknown: "inconnu",
      invoiceStatus: {
        paid: "payée",
        open: "en attente",
        draft: "brouillon",
        void: "annulée",
        uncollectible: "irrécouvrable",
      },
      errors: {
        INVALID_LICENSE: "Cette clé d'activation est invalide.",
        LICENSE_EXPIRED: "Cette clé d'activation a expiré.",
        MANUAL_LICENSE_DISABLED: "Les licences manuelles ne sont pas activées.",
        SUBSCRIPTION_INACTIVE: "Cet abonnement n'est plus actif.",
        ACTIVATION_FAILED: "Impossible de vérifier l'abonnement.",
        NO_ENTITLEMENT: "Aucun abonnement actif sur cet appareil.",
        NO_CUSTOMER: "Aucun client n'est associé à cet abonnement.",
        PORTAL_FAILED: "Portail indisponible.",
        INVOICES_FAILED: "Factures indisponibles.",
        INVOICES_PROVIDER_UNSUPPORTED:
          "Les factures ne sont pas disponibles avec ce prestataire.",
      },
      view: "Voir",
      showKey: "Afficher ma clé d'activation",
      placeholder: "Collez votre clé d'activation",
      recoverPrompt: "Accès perdu sur cet appareil ?",
      recoverButton: "Recevoir un lien par e-mail",
      recoverEmailLabel: "Adresse e-mail de l'achat",
      recoverSubmit: "Envoyer le lien",
      recoverSending: "Envoi…",
      recoverSent:
        "Si un abonnement existe pour cette adresse, un lien vient d'être envoyé. Il ne fonctionne qu'une fois et expire en 30 minutes.",
      recoverUnavailable:
        "La récupération automatique n'est pas disponible. Écrivez-nous avec votre référence de commande.",
      recoverInvalid: "Ce lien n'est plus valable. Demandez-en un nouveau.",
      recoverInvalidEmail: "Cette adresse e-mail n'est pas valide.",
      recoverManual:
        "Votre licence a été émise manuellement : écrivez-nous avec votre référence de commande.",
      recoverExpired: "Aucun abonnement actif n'est rattaché à cette adresse.",
      recoverOk: "Votre accès a été restauré sur cet appareil.",
      activate: "Activer",
      activating: "Activation…",
      activated: "Abonnement activé sur cet appareil.",
      keyUnavailable: "Clé indisponible.",
      activationFailed: "Activation impossible.",
      invoicesUnavailable: "Factures indisponibles.",
      portalUnavailable: "Portail indisponible.",
    },
  }),
  en: Object.freeze({
    pageTitle: "Pricing — DAHKA IA",
    eyebrow: "SUBSCRIPTION",
    title: "Choose your plan",
    subtitle: "Start free. Upgrade to Pro when you need it.",
    localeLabel: "Language",
    free: "Free",
    pro: "Pro",
    business: "Business",
    enterprise: "Enterprise",
    perMonth: "/ month",
    perYear: "per year",
    freeMessages: "{count} messages per day",
    languages: "French and Algerian Darija",
    noCard: "No credit card",
    proDailyMessages: "Up to {count} messages per day",
    annualBadge: "Best value",
    annualSavings: "Save {percent}%",
    cancelAnytime: "No commitment, cancel anytime",
    trialNote: "{count}-day free trial",
    trialDays: "{count} days",
    onboarding: "Onboarding support",
    privacy: "Privacy",
    legalMentions: "Legal notice",
    terms: "Terms (CGV / CGU)",
    contact: "Contact",
    products: "Products",
    affiliateDisclosure: "Affiliate disclosure",
    activationKey: "Activation key for your other devices",
    securePayment: "Secure payment by {provider}",
    subscribeMonthly: "Subscribe monthly",
    subscribeYearly: "Choose yearly",
    comingSoon: "Payment will be available soon.",
    manualLicenses:
      "Online payment is closed. You can activate a DAHKA key received directly from our team.",
    manualCta: "I received a DAHKA key",
    manualBuy: "Order a license",
    manualBuySubject: "DAHKA Pro - license order",
    manualBuyBody:
      "Hello,\n\nI would like to order a DAHKA Pro license.\n\nPlan: {interval}\nDisplayed price: {price}\n\nPlease send me the payment instructions and my activation key.",
    openInGmail: "Open in Gmail",
    openInWhatsApp: "Order on WhatsApp",
    copyOrder: "Copy the order",
    copiedOrder: "Order copied",
    orderHelp:
      "If your mail app does not open, use Gmail or copy the order and send it to {email}.",
    manualOrder: {
      title: "Order a license",
      intro: "Leave your details: we send payment instructions and your DAHKA key.",
      name: "Name",
      email: "Email",
      interval: "Plan",
      monthly: "Monthly",
      yearly: "Yearly (recommended)",
      message: "Your need",
      messagePlaceholder: "Timeline, volume, questions…",
      consent: "I agree to be contacted about this order.",
      submit: "Send request",
      submitting: "Sending…",
      success: "Request sent. We will reply shortly.",
      error: "Could not send. Retry or email us directly.",
      invalid: "Check the required fields.",
      close: "Close",
      optional: "optional",
      privacy: "Your data is only used to process this order.",
    },
    manualSteps: {
      title: "How to order",
      items: [
        "Choose the yearly plan, then “Order a license”.",
        "We send you the payment instructions by email or WhatsApp.",
        "After payment, you receive your DAHKA key and activate it on this device.",
      ],
    },
    api: {
      title: "DAHKA Apps API",
      intro:
        "The same logic as our tools, called from your code: quotes, repair, qualification, margin, VAT, ROAS. Deterministic applications with no language model and no network, so they are verifiable and safe to bill per call.",
      included: "{count} API calls included per month",
      unlimited: "Quota negotiated in the contract",
      notIncluded: "The API starts with the Pro plan.",
      keys: "Create and revoke your keys from your account: only their fingerprint is stored.",
      cta: "Open my account",
      metering:
        "Usage is counted per key and per month. That is a meter, not yet an invoice: overage is not billed today.",
    },
    notifyMe: "Get notified when payments open",
    notifySubject: "DAHKA Pro - payments opening",
    taxes: "Prices in {currency}. Taxes calculated at checkout.",
    priceIn: "Price in {currency}",
    chargedIn: "You will be billed in {currency}.",
    fallbackNote: "Local price shown for reference; billing remains in {currency}.",
    currency: "Currency",
    contactSales: "Contact sales",
    included: "Included",
    teamSeats: "{count} seats",
    apiAccess: "API access",
    prioritySupport: "Priority support",
    manage: "Manage subscription",
    alreadySubscribed: "I already have a subscription",
    noPrice: "Price coming soon",
    freePlanCta: "Continue",
    legalNote: "Final taxes are calculated at checkout.",
    businessDescription: "For small teams",
    enterpriseDescription: "For large organizations",
    faq: {
      title: "Frequently asked questions",
      noTrial: "not configured",
      items: [
        {
          question: "What is the Pro daily cap?",
          answer:
            "Pro allows up to {proDaily} messages per day. The counter resets at midnight UTC.",
        },
        {
          question: "Is the free plan really free?",
          answer:
            "Yes. The free plan gives {freeDaily} messages per day, with no credit card.",
        },
        {
          question: "Does the chat answer in English?",
          answer:
            "No. The interface can be displayed in English, but model replies are generated in French and Algerian Darija.",
        },
        {
          question: "Can I use my subscription on several devices?",
          answer:
            "Yes, with your DAHKA activation key. It activates the same access on another device.",
        },
        {
          question: "Can I cancel anytime?",
          answer:
            "Yes. Cancel from the payment provider portal; access remains active until the end of the paid period.",
        },
        {
          question: "Is there a free trial?",
          answer:
            "Free trial: {trial}. The free plan remains available with no credit card.",
        },
        {
          question: "Which currency am I billed in?",
          answer:
            "The amount and currency are shown at checkout. If no local price is configured, billing remains in the default currency shown on the page.",
        },
        {
          question: "Can I get an invoice?",
          answer:
            "Yes. Stripe invoices are available in “My access”. With Polar, use the provider customer portal.",
        },
      ],
    },
    checkout: {
      redirecting: "Redirecting…",
      unavailable: "Payment is unavailable.",
      consentTitle: "Required legal consent:",
      consentLabel:
        "I accept the Terms of Sale & Use, request immediate access to the digital service, and expressly waive my 14-day right of withdrawal (French Consumer Code, Art. L221-28).",
      consentTermsLink: "Terms (CGV / CGU)",
      consentPrivacyLink: "Privacy",
      errors: {
        BILLING_NOT_CONFIGURED: "Payment is not available yet.",
        LEGAL_NOT_CONFIGURED:
          "Legal notice and terms are not configured yet: online checkout remains closed.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "Please check the box accepting the Terms and waiving the 14-day withdrawal right (Art. L221-28) before paying.",
        PLAN_NOT_AVAILABLE: "This plan is not available for online payment.",
        PRICE_NOT_CONFIGURED: "No price is configured for this currency.",
        CHECKOUT_FAILED: "Unable to create the payment session. Try again.",
      },
      success: "Payment confirmed. Your Pro access is active on this device.",
      incomplete: "The payment was not completed. No amount was charged.",
      failed: "The payment failed. No amount was charged.",
    },
    lead: {
      title: "Talk to the team",
      intro: "Tell us what you need and we will reply within one business day.",
      name: "Name",
      email: "Work email",
      company: "Company",
      teamSize: "Team size",
      message: "What you need",
      messagePlaceholder: "Seats, use case, timeline…",
      consent: "I agree to be contacted about this request.",
      submit: "Send request",
      submitting: "Sending…",
      success: "Request sent. We will get back to you shortly.",
      error: "Could not send. Try again or email us directly.",
      invalid: "Check the required fields.",
      close: "Close",
      optional: "optional",
      privacy: "Your data is only used to answer this request.",
    },
    license: {
      checking: "Checking your subscription…",
      activeTitle: "My access",
      inactiveTitle: "I already have a subscription",
      activeIntro:
        "Your subscription is active. Use this key to activate the same access on another device.",
      manualActiveIntro: "Your Pro access is active on this device.",
      keyLabel: "Activation key",
      copy: "Copy key",
      copied: "Key copied.",
      copyFailed: "Copy failed. Select the key manually.",
      refresh: "Refresh",
      manage: "Manage subscription",
      invoices: "My invoices",
      loading: "Loading…",
      noInvoices: "No invoice available.",
      invoiceUnknown: "unknown",
      invoiceStatus: {
        paid: "paid",
        open: "open",
        draft: "draft",
        void: "void",
        uncollectible: "uncollectible",
      },
      errors: {
        INVALID_LICENSE: "This activation key is invalid.",
        LICENSE_EXPIRED: "This activation key has expired.",
        MANUAL_LICENSE_DISABLED: "Manual licenses are not enabled.",
        SUBSCRIPTION_INACTIVE: "This subscription is no longer active.",
        ACTIVATION_FAILED: "Unable to verify the subscription.",
        NO_ENTITLEMENT: "No active subscription on this device.",
        NO_CUSTOMER: "No customer is linked to this subscription.",
        PORTAL_FAILED: "Portal unavailable.",
        INVOICES_FAILED: "Invoices unavailable.",
        INVOICES_PROVIDER_UNSUPPORTED: "Invoices are not available with this provider.",
      },
      view: "View",
      showKey: "Show my activation key",
      placeholder: "Paste your activation key",
      recoverPrompt: "Lost access on this device?",
      recoverButton: "Get a link by e-mail",
      recoverEmailLabel: "E-mail used for the purchase",
      recoverSubmit: "Send the link",
      recoverSending: "Sending…",
      recoverSent:
        "If a subscription exists for this address, a link has just been sent. It works once and expires in 30 minutes.",
      recoverUnavailable:
        "Automatic recovery is not available. Contact us with your order reference.",
      recoverInvalid: "This link is no longer valid. Request a new one.",
      recoverInvalidEmail: "This e-mail address is not valid.",
      recoverManual:
        "Your licence was issued manually: contact us with your order reference.",
      recoverExpired: "No active subscription is attached to this address.",
      recoverOk: "Your access has been restored on this device.",
      activate: "Activate",
      activating: "Activating…",
      activated: "Subscription activated on this device.",
      keyUnavailable: "Key unavailable.",
      activationFailed: "Activation failed.",
      invoicesUnavailable: "Invoices unavailable.",
      portalUnavailable: "Portal unavailable.",
    },
  }),
  ar: Object.freeze({
    pageTitle: "الأسعار — DAHKA IA",
    eyebrow: "الاشتراك",
    title: "اختر خطتك",
    subtitle: "ابدأ مجانًا. انتقل إلى Pro عند الحاجة.",
    localeLabel: "اللغة",
    free: "مجاني",
    pro: "Pro",
    business: "Business",
    enterprise: "المؤسسات",
    perMonth: "/ شهر",
    perYear: "سنويًا",
    freeMessages: "{count} رسالة يوميًا",
    languages: "الفرنسية والدارجة الجزائرية",
    noCard: "بدون بطاقة بنكية",
    proDailyMessages: "حتى {count} رسالة يوميًا",
    annualBadge: "الأفضل قيمة",
    annualSavings: "وفّر {percent}%",
    cancelAnytime: "دون التزام، يمكن الإلغاء في أي وقت",
    trialNote: "تجربة مجانية لمدة {count} أيام",
    trialDays: "{count} أيام",
    onboarding: "دعم عند الإطلاق",
    privacy: "الخصوصية",
    legalMentions: "البيانات القانونية",
    terms: "شروط البيع والاستخدام",
    contact: "اتصل بنا",
    products: "المنتجات",
    affiliateDisclosure: "شفافية التسويق بالعمولة",
    activationKey: "مفتاح تنشيط لأجهزتك الأخرى",
    securePayment: "دفع آمن عبر {provider}",
    subscribeMonthly: "اشترك شهريًا",
    subscribeYearly: "اختر السنوي",
    comingSoon: "سيتوفر الدفع قريبًا.",
    manualLicenses:
      "الدفع عبر الإنترنت مغلق. يمكنك تنشيط مفتاح DAHKA استلمته مباشرة من فريقنا.",
    manualCta: "لدي مفتاح DAHKA",
    manualBuy: "اطلب ترخيصًا",
    manualBuySubject: "DAHKA Pro - طلب ترخيص",
    manualBuyBody:
      "مرحبًا،\n\nأرغب في طلب ترخيص DAHKA Pro.\n\nالصيغة: {interval}\nالسعر المعروض: {price}\n\nيرجى إرسال تعليمات الدفع ومفتاح التنشيط.",
    openInGmail: "افتح في Gmail",
    openInWhatsApp: "اطلب عبر واتساب",
    copyOrder: "انسخ الطلب",
    copiedOrder: "تم نسخ الطلب",
    orderHelp: "إذا لم يفتح تطبيق البريد، استخدم Gmail أو انسخ الطلب وأرسله إلى {email}.",
    manualOrder: {
      title: "اطلب ترخيصًا",
      intro: "اترك بياناتك: نرسل لك تعليمات الدفع ومفتاح DAHKA.",
      name: "الاسم",
      email: "البريد الإلكتروني",
      interval: "الصيغة",
      monthly: "شهرية",
      yearly: "سنوية (موصى بها)",
      message: "احتياجك",
      messagePlaceholder: "الموعد، الحجم، الأسئلة…",
      consent: "أوافق على التواصل معي بخصوص هذا الطلب.",
      submit: "إرسال الطلب",
      submitting: "جارٍ الإرسال…",
      success: "تم إرسال الطلب. سنرد قريبًا.",
      error: "تعذر الإرسال. أعد المحاولة أو راسلنا مباشرة.",
      invalid: "تحقق من الحقول المطلوبة.",
      close: "إغلاق",
      optional: "اختياري",
      privacy: "تُستخدم بياناتك فقط لمعالجة هذا الطلب.",
    },
    manualSteps: {
      title: "كيفية الطلب",
      items: [
        "اختر الخطة السنوية ثم «اطلب ترخيصًا».",
        "نرسل لك تعليمات الدفع عبر البريد الإلكتروني أو واتساب.",
        "بعد الدفع، تستلم مفتاح DAHKA وتفعّله على هذا الجهاز.",
      ],
    },
    api: {
      title: "واجهة DAHKA Apps",
      intro:
        "نفس منطق أدواتنا، من داخل الكود الخاص بك: عروض أسعار، إصلاح، تأهيل العملاء، هامش، ضريبة، ROAS. تطبيقات حتمية بلا نموذج لغوي وبلا شبكة، لذا يمكن التحقق منها ومحاسبتها على كل نداء.",
      included: "{count} نداء شهريًا مشمول",
      unlimited: "حصة تُتفاوض في العقد",
      notIncluded: "تبدأ الواجهة مع خطة Pro.",
      keys: "أنشئ مفاتيحك وألغِها من حسابك: يُحفظ أثرها فقط.",
      cta: "افتح حسابي",
      metering:
        "تُحسب الاستهلاك لكل مفتاح ولكل شهر. هذا عدّاد وليس فاتورة بعد: لا تُحاسب اليوم على التجاوز.",
    },
    notifyMe: "أبلغني عند فتح الدفع",
    notifySubject: "DAHKA Pro - فتح الدفع",
    taxes: "الأسعار بالـ {currency}. تُحسب الضرائب عند الدفع.",
    priceIn: "السعر بالـ {currency}",
    chargedIn: "ستتم الفاتورة بالـ {currency}.",
    fallbackNote: "السعر المحلي للاسترشاد فقط؛ الفاتورة بالـ {currency}.",
    currency: "العملة",
    contactSales: "اتصل بالمبيعات",
    included: "متضمن",
    teamSeats: "{count} مقاعد",
    apiAccess: "وصول API",
    prioritySupport: "دعم ذو أولوية",
    manage: "إدارة الاشتراك",
    alreadySubscribed: "لدي اشتراك بالفعل",
    noPrice: "السعر قريبًا",
    freePlanCta: "متابعة",
    legalNote: "تُحسب الضرائب النهائية عند الدفع.",
    businessDescription: "للفرق الصغيرة",
    enterpriseDescription: "للمؤسسات الكبيرة",
    faq: {
      title: "الأسئلة الشائعة",
      noTrial: "غير مُعد",
      items: [
        {
          question: "ما هو سقف خطة Pro اليومي؟",
          answer:
            "تسمح خطة Pro بما يصل إلى {proDaily} رسالة يوميًا. يُعاد ضبط العداد عند منتصف الليل UTC.",
        },
        {
          question: "هل الخطة المجانية مجانية فعلاً؟",
          answer: "نعم. تمنح الخطة المجانية {freeDaily} رسائل يوميًا دون بطاقة بنكية.",
        },
        {
          question: "هل يجيب الدردشة باللغة الإنجليزية؟",
          answer:
            "لا. يمكن عرض الواجهة بالإنجليزية، لكن ردود النموذج تُولَّد بالفرنسية والدارجة الجزائرية.",
        },
        {
          question: "هل يمكنني استخدام اشتراكي على عدة أجهزة؟",
          answer: "نعم، باستخدام مفتاح تنشيط DAHKA. يفعّل نفس الوصول على جهاز آخر.",
        },
        {
          question: "هل يمكنني الإلغاء في أي وقت؟",
          answer:
            "نعم. يتم الإلغاء من بوابة مزود الدفع؛ يبقى الوصول نشطًا حتى نهاية الفترة المدفوعة.",
        },
        {
          question: "هل هناك تجربة مجانية؟",
          answer: "التجربة المجانية: {trial}. تبقى الخطة المجانية متاحة دون بطاقة بنكية.",
        },
        {
          question: "بأي عملة تتم الفاتورة؟",
          answer:
            "يُعرض المبلغ والعملة عند الدفع. إذا لم يكن هناك سعر محلي مُعد، تبقى الفاتورة بالعملة الافتراضية الموضحة في الصفحة.",
        },
        {
          question: "هل يمكنني الحصول على فاتورة؟",
          answer:
            "نعم. فواتير Stripe متاحة في «وصولي». مع Polar، استخدم بوابة العميل لدى المزود.",
        },
      ],
    },
    checkout: {
      redirecting: "جارٍ إعادة التوجيه…",
      unavailable: "الدفع غير متاح.",
      consentTitle: "موافقة قانونية إلزامية:",
      consentLabel:
        "أوافق على شروط البيع والاستخدام، وأطلب التفعيل الفوري للخدمة الرقمية وأتنازل صراحةً عن حق التراجع لمدة 14 يومًا (المادة L221-28 من قانون الاستهلاك الفرنسي).",
      consentTermsLink: "شروط البيع والاستخدام",
      consentPrivacyLink: "الخصوصية",
      errors: {
        BILLING_NOT_CONFIGURED: "الدفع غير متاح بعد.",
        LEGAL_NOT_CONFIGURED:
          "البيانات القانونية وشروط البيع غير مُعدّة بعد؛ يبقى الدفع عبر الإنترنت مغلقًا.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "يرجى تحديد خانة قبول الشروط والتنازل عن حق التراجع (المادة L221-28) قبل الدفع.",
        PLAN_NOT_AVAILABLE: "هذه الخطة غير متاحة للدفع عبر الإنترنت.",
        PRICE_NOT_CONFIGURED: "لا يوجد سعر مُعد لهذه العملة.",
        CHECKOUT_FAILED: "تعذر إنشاء جلسة الدفع. حاول مرة أخرى.",
      },
      success: "تم تأكيد الدفع. وصول Pro نشط على هذا الجهاز.",
      incomplete: "لم يكتمل الدفع. لم يتم خصم أي مبلغ.",
      failed: "فشل الدفع. لم يتم خصم أي مبلغ.",
    },
    lead: {
      title: "تحدث إلى الفريق",
      intro: "صف احتياجك وسنرد خلال يوم عمل واحد.",
      name: "الاسم",
      email: "البريد المهني",
      company: "الشركة",
      teamSize: "حجم الفريق",
      message: "احتياجك",
      messagePlaceholder: "عدد المقاعد، حالة الاستخدام، الموعد…",
      consent: "أوافق على التواصل معي بخصوص هذا الطلب.",
      submit: "إرسال الطلب",
      submitting: "جارٍ الإرسال…",
      success: "تم إرسال الطلب. سنعود إليك قريبًا.",
      error: "تعذر الإرسال. حاول مرة أخرى أو راسلنا مباشرة.",
      invalid: "تحقق من الحقول المطلوبة.",
      close: "إغلاق",
      optional: "اختياري",
      privacy: "تُستخدم بياناتك فقط للرد على هذا الطلب.",
    },
    license: {
      checking: "جارٍ التحقق من الاشتراك…",
      activeTitle: "وصولي",
      inactiveTitle: "لدي اشتراك بالفعل",
      activeIntro: "اشتراكك نشط. استخدم هذا المفتاح لتفعيل نفس الوصول على جهاز آخر.",
      manualActiveIntro: "وصول Pro نشط على هذا الجهاز.",
      keyLabel: "مفتاح التنشيط",
      copy: "نسخ المفتاح",
      copied: "تم نسخ المفتاح.",
      copyFailed: "تعذر النسخ. حدد المفتاح يدويًا.",
      refresh: "تحديث",
      manage: "إدارة الاشتراك",
      invoices: "فواتيري",
      loading: "جارٍ التحميل…",
      noInvoices: "لا توجد فاتورة متاحة.",
      invoiceUnknown: "غير معروف",
      invoiceStatus: {
        paid: "مدفوعة",
        open: "قيد الانتظار",
        draft: "مسودة",
        void: "ملغاة",
        uncollectible: "غير قابلة للتحصيل",
      },
      errors: {
        INVALID_LICENSE: "مفتاح التنشيط هذا غير صالح.",
        LICENSE_EXPIRED: "انتهت صلاحية مفتاح التنشيط هذا.",
        MANUAL_LICENSE_DISABLED: "تراخيص التنشيط اليدوية غير مفعّلة.",
        SUBSCRIPTION_INACTIVE: "هذا الاشتراك لم يعد نشطًا.",
        ACTIVATION_FAILED: "تعذر التحقق من الاشتراك.",
        NO_ENTITLEMENT: "لا يوجد اشتراك نشط على هذا الجهاز.",
        NO_CUSTOMER: "لا يوجد عميل مرتبط بهذا الاشتراك.",
        PORTAL_FAILED: "البوابة غير متاحة.",
        INVOICES_FAILED: "الفواتير غير متاحة.",
        INVOICES_PROVIDER_UNSUPPORTED: "الفواتير غير متاحة مع هذا المزود.",
      },
      view: "عرض",
      showKey: "إظهار مفتاح التنشيط",
      placeholder: "الصق مفتاح التنشيط",
      recoverPrompt: "فقدت الوصول على هذا الجهاز؟",
      recoverButton: "استلام رابط بالبريد الإلكتروني",
      recoverEmailLabel: "البريد الإلكتروني المستخدم في الشراء",
      recoverSubmit: "إرسال الرابط",
      recoverSending: "جارٍ الإرسال…",
      recoverSent:
        "إذا كان هناك اشتراك بهذا العنوان فقد أُرسل رابط للتو. يعمل مرة واحدة فقط وينتهي بعد 30 دقيقة.",
      recoverUnavailable: "الاستعادة التلقائية غير متاحة. راسلنا مع رقم طلبك.",
      recoverInvalid: "هذا الرابط لم يعد صالحًا. اطلب رابطًا جديدًا.",
      recoverInvalidEmail: "عنوان البريد الإلكتروني غير صالح.",
      recoverManual: "تم إصدار ترخيصك يدويًا: راسلنا مع رقم طلبك.",
      recoverExpired: "لا يوجد اشتراك نشط مرتبط بهذا العنوان.",
      recoverOk: "تمت استعادة وصولك على هذا الجهاز.",
      activate: "تنشيط",
      activating: "جارٍ التنشيط…",
      activated: "تم تنشيط الاشتراك على هذا الجهاز.",
      keyUnavailable: "المفتاح غير متاح.",
      activationFailed: "تعذر التنشيط.",
      invoicesUnavailable: "الفواتير غير متاحة.",
      portalUnavailable: "البوابة غير متاحة.",
    },
  }),
};

const dzPricing = Object.freeze(
  mergePricingMessages(pricingMessagesBase.ar, {
    pageTitle: "الأسعار — DAHKA IA",
    eyebrow: "الاشتراك",
    title: "اختار الخطة لي تناسبك",
    subtitle: "ابدا مجاني، وروح لـ Pro كي تحتاج.",
    localeLabel: "اللغة",
    free: "مجاني",
    business: "خدمة للشركات",
    enterprise: "المؤسسات",
    perMonth: "/ الشهر",
    perYear: "في العام",
    languages: "فرونسي ودارجة جزائرية",
    noCard: "بلا كارت بنكية",
    legalMentions: "المعلومات القانونية",
    terms: "شروط البيع والاستعمال",
    contact: "اتصل بنا",
    comingSoon: "الخلاص يولي متاح قريب.",
    manualLicenses: "الخلاص أونلاين مسكر. تقدر تفعّل مفتاح DAHKA استلمتو من الفريق.",
    manualCta: "عندي مفتاح DAHKA",
    manualBuy: "اطلب لايسونس",
    currency: "العملة",
    contactSales: "اتصل بالمبيعات",
    included: "داخل في العرض",
    manage: "سيّر الاشتراك",
    noPrice: "السعر يبان قريب",
    freePlanCta: "كمّل",
    legalNote: "الضرائب النهائية تتحسب وقت الدفع.",
    businessDescription: "للفرق الصغيرة",
    enterpriseDescription: "للمؤسسات الكبيرة",
    checkout: {
      consentTitle: "موافقة قانونية إجبارية:",
      consentLabel:
        "نوافق على شروط البيع والاستعمال، نطلب الخدمة الرقمية تبدا دروك ونتنازل صراحة على حق التراجع تاع 14 يوم (المادة L221-28 من قانون الاستهلاك الفرنسي).",
      consentTermsLink: "شروط البيع والاستعمال",
      consentPrivacyLink: "الخصوصية",
      errors: {
        LEGAL_NOT_CONFIGURED:
          "المعلومات القانونية وشروط البيع مازال ما تريغلاوش: الخلاص أونلاين يبقى مسكر.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "لازم تعلّم خانة قبول الشروط والتنازل على حق التراجع (المادة L221-28) قبل الخلاص.",
      },
    },
  }),
);

function mergePricingMessages(base, override) {
  if (!base || typeof base !== "object" || Array.isArray(base)) return override;
  const out = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      base[key] &&
      typeof base[key] === "object" &&
      !Array.isArray(base[key])
    ) {
      out[key] = mergePricingMessages(base[key], value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export const PRICING_MESSAGES = Object.freeze({ ...pricingMessagesBase, dz: dzPricing });

export function normalizePricingLocale(value) {
  const base = String(value || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return Object.hasOwn(PRICING_MESSAGES, base) ? base : null;
}

// Money formatting can keep a browser locale, while copy and document language stay aligned.
export function pricingContentLocale(value) {
  return normalizePricingLocale(value) || "fr";
}

export function pricingMessages(locale) {
  const base = String(locale || "fr")
    .slice(0, 2)
    .toLowerCase();
  return PRICING_MESSAGES[base] || PRICING_MESSAGES.fr;
}

export function pricingDirection(locale) {
  const normalized = String(locale || "").toLowerCase();
  return normalized.startsWith("ar") || normalized.startsWith("dz") ? "rtl" : "ltr";
}

export function checkoutErrorMessage(checkoutMessages, code) {
  return checkoutMessages?.errors?.[code] || checkoutMessages?.unavailable || "";
}

export function licenseErrorMessage(
  licenseMessages,
  code,
  fallback = "activationFailed",
) {
  return licenseMessages?.errors?.[code] || licenseMessages?.[fallback] || "";
}

export function invoiceStatusLabel(licenseMessages, status) {
  const key = typeof status === "string" ? status.toLowerCase() : "";
  return (
    licenseMessages?.invoiceStatus?.[key] ||
    status ||
    licenseMessages?.invoiceUnknown ||
    ""
  );
}
