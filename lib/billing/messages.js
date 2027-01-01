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
    languages: "Français, darija, anglais, espagnol, portugais, arabe",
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
            "Oui. Le modèle répond dans la langue de votre dernier message : français, darija algérienne, anglais, espagnol, portugais ou arabe. Le français et la darija restent les langues de référence.",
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
    languages: "French, Darija, English, Spanish, Portuguese, Arabic",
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
            "Yes. The model answers in the language of your last message: English, French, Algerian Darija, Spanish, Portuguese or Arabic. French and Darija remain the reference languages.",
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
    languages: "الفرنسية والدارجة والإنجليزية والإسبانية والبرتغالية والعربية",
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
            "نعم. يجيب النموذج بلغة رسالتك الأخيرة: الإنجليزية أو الفرنسية أو الدارجة الجزائرية أو الإسبانية أو البرتغالية أو العربية. تبقى الفرنسية والدارجة لغتَي المرجع.",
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
  es: Object.freeze({
    pageTitle: "Precios — DAHKA IA",
    eyebrow: "SUSCRIPCIÓN",
    title: "Elige tu plan",
    subtitle: "Empieza gratis. Pasa a Pro cuando lo necesites.",
    localeLabel: "Idioma",
    free: "Gratis",
    pro: "Pro",
    business: "Business",
    enterprise: "Empresa",
    perMonth: "/ mes",
    perYear: "al año",
    freeMessages: "{count} mensajes al día",
    languages: "Francés, darija, inglés, español, portugués, árabe",
    noCard: "Sin tarjeta bancaria",
    proDailyMessages: "Hasta {count} mensajes al día",
    annualBadge: "La mejor opción",
    annualSavings: "Ahorra un {percent} %",
    cancelAnytime: "Sin permanencia, cancela cuando quieras",
    trialNote: "{count} días de prueba gratis",
    trialDays: "{count} días",
    onboarding: "Acompañamiento en el despliegue",
    privacy: "Privacidad",
    legalMentions: "Aviso legal",
    terms: "Condiciones de venta",
    contact: "Contacto",
    products: "Productos",
    affiliateDisclosure: "Transparencia de afiliación",
    activationKey: "Clave de activación para tus otros dispositivos",
    securePayment: "Pago seguro con {provider}",
    subscribeMonthly: "Suscribirme al mes",
    subscribeYearly: "Elegir el plan anual",
    comingSoon: "El pago estará disponible próximamente.",
    manualLicenses:
      "El pago en línea está cerrado. Puedes activar una clave DAHKA recibida directamente de nuestro equipo.",
    manualCta: "He recibido una clave DAHKA",
    manualBuy: "Pedir una licencia",
    manualBuySubject: "DAHKA Pro - pedido de licencia",
    manualBuyBody:
      "Hola,\n\nQuiero pedir una licencia DAHKA Pro.\n\nPlan: {interval}\nPrecio mostrado: {price}\n\nEnvíenme, por favor, las instrucciones de pago y mi clave de activación.",
    openInGmail: "Abrir en Gmail",
    openInWhatsApp: "Pedir por WhatsApp",
    copyOrder: "Copiar el pedido",
    copiedOrder: "Pedido copiado",
    orderHelp:
      "Si tu correo no se abre, usa Gmail o copia el pedido y envíalo a {email}.",
    manualOrder: {
      title: "Pedir una licencia",
      intro: "Déjanos tus datos: te enviamos las instrucciones de pago y tu clave DAHKA.",
      name: "Nombre",
      email: "Correo electrónico",
      interval: "Plan",
      monthly: "Mensual",
      yearly: "Anual (recomendado)",
      message: "Tu necesidad",
      messagePlaceholder: "Plazo, volumen, preguntas…",
      consent: "Acepto que me contacten sobre este pedido.",
      submit: "Enviar la solicitud",
      submitting: "Enviando…",
      success: "Solicitud enviada. Te respondemos en breve.",
      error: "No se pudo enviar. Inténtalo de nuevo o escríbenos directamente.",
      invalid: "Revisa los campos obligatorios.",
      close: "Cerrar",
      optional: "opcional",
      privacy: "Tus datos solo se usan para tramitar este pedido.",
    },
    manualSteps: {
      title: "Cómo pedir",
      items: [
        "Elige el plan anual y pulsa «Pedir una licencia».",
        "Te enviamos las instrucciones de pago por correo electrónico o WhatsApp.",
        "Tras el pago recibes tu clave DAHKA y la activas en este dispositivo.",
      ],
    },
    api: {
      title: "API DAHKA Apps",
      intro:
        "La misma lógica que nuestras herramientas, llamada desde tu código: presupuestos, reparación, cualificación, margen, IVA, ROAS. Aplicaciones deterministas, sin modelo de lenguaje ni red, por lo que son verificables y facturables por llamada.",
      included: "{count} llamadas API incluidas al mes",
      unlimited: "Cupo negociado en el contrato",
      notIncluded: "La API empieza con el plan Pro.",
      keys: "Crea y revoca tus claves desde tu cuenta: solo se guarda su huella.",
      cta: "Abrir mi cuenta",
      metering:
        "El consumo se cuenta por clave y por mes. Es un contador, todavía no una factura: el exceso no se factura hoy.",
    },
    notifyMe: "Avísame cuando abra el pago",
    notifySubject: "DAHKA Pro - apertura de pagos",
    taxes: "Precios en {currency}. Los impuestos aplicables se calculan al pagar.",
    priceIn: "Precio en {currency}",
    chargedIn: "Se te facturará en {currency}.",
    fallbackNote:
      "Precio local mostrado a título indicativo; la facturación sigue en {currency}.",
    currency: "Divisa",
    contactSales: "Contactar con ventas",
    included: "Incluido",
    teamSeats: "{count} licencias",
    apiAccess: "Acceso a la API",
    prioritySupport: "Soporte prioritario",
    manage: "Gestionar mi suscripción",
    alreadySubscribed: "Ya tengo una suscripción",
    noPrice: "Precio próximamente",
    freePlanCta: "Continuar",
    legalNote: "Los impuestos finales se calculan en el momento del pago.",
    businessDescription: "Para equipos pequeños",
    enterpriseDescription: "Para grandes organizaciones",
    faq: {
      title: "Preguntas frecuentes",
      noTrial: "no configurada",
      items: [
        {
          question: "¿Cuál es el límite del plan Pro?",
          answer:
            "El plan Pro permite hasta {proDaily} mensajes al día. El contador se reinicia a medianoche UTC.",
        },
        {
          question: "¿El plan gratuito es realmente gratis?",
          answer:
            "Sí. El plan gratuito ofrece {freeDaily} mensajes al día, sin tarjeta bancaria.",
        },
        {
          question: "¿En qué idioma responde el chat?",
          answer:
            "Responde en el idioma de tu último mensaje: español, francés, darija argelino, inglés, portugués o árabe. El francés y el darija siguen siendo las lenguas de referencia del asistente.",
        },
        {
          question: "¿Puedo usar mi suscripción en varios dispositivos?",
          answer:
            "Sí, con tu clave de activación DAHKA. Activa el mismo acceso en otro dispositivo.",
        },
        {
          question: "¿Puedo cancelar cuando quiera?",
          answer:
            "Sí. La cancelación se hace desde el portal del proveedor de pago; el acceso sigue activo hasta el final del periodo pagado.",
        },
        {
          question: "¿Hay prueba gratuita?",
          answer:
            "Prueba gratuita: {trial}. El plan gratuito sigue disponible sin tarjeta bancaria.",
        },
        {
          question: "¿En qué divisa se me factura?",
          answer:
            "El importe y la divisa se muestran al pagar. Si no hay precio local configurado, la facturación se mantiene en la divisa por defecto indicada en la página.",
        },
        {
          question: "¿Puedo obtener una factura?",
          answer:
            "Sí. Las facturas de Stripe están disponibles en «Mi acceso». Con Polar, usa el portal de cliente del proveedor.",
        },
      ],
    },
    checkout: {
      redirecting: "Redirigiendo…",
      unavailable: "El pago no está disponible.",
      consentTitle: "Consentimiento legal obligatorio:",
      consentLabel:
        "Acepto las condiciones de venta y uso, solicito el acceso inmediato al servicio digital y renuncio expresamente a mi derecho de desistimiento de 14 días (art. L221-28 del Código de Consumo francés, Directiva 2011/83/UE).",
      consentTermsLink: "Condiciones de venta",
      consentPrivacyLink: "Privacidad",
      errors: {
        BILLING_NOT_CONFIGURED: "El pago aún no está disponible.",
        LEGAL_NOT_CONFIGURED:
          "El aviso legal y las condiciones aún no están configurados: el pago en línea sigue cerrado.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "Marca la casilla de aceptación de las condiciones y de renuncia al derecho de desistimiento (art. L221-28) antes de pagar.",
        PLAN_NOT_AVAILABLE: "Este plan no está disponible para el pago en línea.",
        PRICE_NOT_CONFIGURED: "No hay tarifa configurada para esta divisa.",
        CHECKOUT_FAILED: "No se pudo crear la sesión de pago. Inténtalo de nuevo.",
      },
      success: "Pago confirmado. Tu acceso Pro está activo en este dispositivo.",
      incomplete: "El pago no se completó. No se ha cobrado ningún importe.",
      failed: "El pago ha fallado. No se ha cobrado ningún importe.",
    },
    lead: {
      title: "Hablar con el equipo",
      intro: "Cuéntanos qué necesitas y respondemos en un día laborable.",
      name: "Nombre",
      email: "Correo profesional",
      company: "Empresa",
      teamSize: "Tamaño del equipo",
      message: "Qué necesitas",
      messagePlaceholder: "Licencias, caso de uso, plazo…",
      consent: "Acepto que me contacten sobre esta solicitud.",
      submit: "Enviar la solicitud",
      submitting: "Enviando…",
      success: "Solicitud enviada. Te responderemos en breve.",
      error: "No se pudo enviar. Inténtalo de nuevo o escríbenos directamente.",
      invalid: "Revisa los campos obligatorios.",
      close: "Cerrar",
      optional: "opcional",
      privacy: "Tus datos solo se usan para responder a esta solicitud.",
    },
    license: {
      checking: "Comprobando tu suscripción…",
      activeTitle: "Mi acceso",
      inactiveTitle: "Ya tengo una suscripción",
      activeIntro:
        "Tu suscripción está activa. Usa esta clave para activar el mismo acceso en otro dispositivo.",
      manualActiveIntro: "Tu acceso Pro está activo en este dispositivo.",
      keyLabel: "Clave de activación",
      copy: "Copiar la clave",
      copied: "Clave copiada.",
      copyFailed: "No se pudo copiar. Selecciona la clave manualmente.",
      refresh: "Actualizar",
      manage: "Gestionar mi suscripción",
      invoices: "Mis facturas",
      loading: "Cargando…",
      noInvoices: "No hay facturas disponibles.",
      invoiceUnknown: "desconocido",
      invoiceStatus: {
        paid: "pagada",
        open: "pendiente",
        draft: "borrador",
        void: "anulada",
        uncollectible: "incobrable",
      },
      errors: {
        INVALID_LICENSE: "Esta clave de activación no es válida.",
        LICENSE_EXPIRED: "Esta clave de activación ha caducado.",
        MANUAL_LICENSE_DISABLED: "Las licencias manuales no están activadas.",
        SUBSCRIPTION_INACTIVE: "Esta suscripción ya no está activa.",
        ACTIVATION_FAILED: "No se pudo verificar la suscripción.",
        NO_ENTITLEMENT: "No hay ninguna suscripción activa en este dispositivo.",
        NO_CUSTOMER: "No hay ningún cliente asociado a esta suscripción.",
        PORTAL_FAILED: "Portal no disponible.",
        INVOICES_FAILED: "Facturas no disponibles.",
        INVOICES_PROVIDER_UNSUPPORTED:
          "Las facturas no están disponibles con este proveedor.",
      },
      view: "Ver",
      showKey: "Mostrar mi clave de activación",
      placeholder: "Pega tu clave de activación",
      recoverPrompt: "¿Perdiste el acceso en este dispositivo?",
      recoverButton: "Recibir un enlace por correo",
      recoverEmailLabel: "Correo electrónico de la compra",
      recoverSubmit: "Enviar el enlace",
      recoverSending: "Enviando…",
      recoverSent:
        "Si existe una suscripción para esta dirección, se acaba de enviar un enlace. Funciona una sola vez y caduca en 30 minutos.",
      recoverUnavailable:
        "La recuperación automática no está disponible. Escríbenos con tu referencia de pedido.",
      recoverInvalid: "Este enlace ya no es válido. Pide uno nuevo.",
      recoverInvalidEmail: "Esta dirección de correo no es válida.",
      recoverManual:
        "Tu licencia se emitió manualmente: escríbenos con tu referencia de pedido.",
      recoverExpired: "No hay ninguna suscripción activa asociada a esta dirección.",
      recoverOk: "Tu acceso se ha restaurado en este dispositivo.",
      activate: "Activar",
      activating: "Activando…",
      activated: "Suscripción activada en este dispositivo.",
      keyUnavailable: "Clave no disponible.",
      activationFailed: "Activación fallida.",
      invoicesUnavailable: "Facturas no disponibles.",
      portalUnavailable: "Portal no disponible.",
    },
  }),
  pt: Object.freeze({
    pageTitle: "Preços — DAHKA IA",
    eyebrow: "SUBSCRIÇÃO",
    title: "Escolha o seu plano",
    subtitle: "Comece grátis. Passe a Pro quando precisar.",
    localeLabel: "Idioma",
    free: "Grátis",
    pro: "Pro",
    business: "Business",
    enterprise: "Empresa",
    perMonth: "/ mês",
    perYear: "por ano",
    freeMessages: "{count} mensagens por dia",
    languages: "Francês, darja, inglês, espanhol, português, árabe",
    noCard: "Sem cartão bancário",
    proDailyMessages: "Até {count} mensagens por dia",
    annualBadge: "Melhor opção",
    annualSavings: "Poupe {percent} %",
    cancelAnytime: "Sem fidelização, cancele quando quiser",
    trialNote: "{count} dias de teste grátis",
    trialDays: "{count} dias",
    onboarding: "Acompanhamento na implementação",
    privacy: "Privacidade",
    legalMentions: "Informação legal",
    terms: "Condições de venda",
    contact: "Contacto",
    products: "Produtos",
    affiliateDisclosure: "Transparência de afiliação",
    activationKey: "Chave de ativação para os seus outros dispositivos",
    securePayment: "Pagamento seguro com {provider}",
    subscribeMonthly: "Subscrever mensal",
    subscribeYearly: "Escolher o anual",
    comingSoon: "O pagamento estará disponível em breve.",
    manualLicenses:
      "O pagamento online está fechado. Pode ativar uma chave DAHKA recebida diretamente da nossa equipa.",
    manualCta: "Recebi uma chave DAHKA",
    manualBuy: "Encomendar uma licença",
    manualBuySubject: "DAHKA Pro - encomenda de licença",
    manualBuyBody:
      "Olá,\n\nGostaria de encomendar uma licença DAHKA Pro.\n\nPlano: {interval}\nPreço apresentado: {price}\n\nEnviem-me, por favor, as instruções de pagamento e a minha chave de ativação.",
    openInGmail: "Abrir no Gmail",
    openInWhatsApp: "Encomendar por WhatsApp",
    copyOrder: "Copiar a encomenda",
    copiedOrder: "Encomenda copiada",
    orderHelp:
      "Se o seu programa de correio não abrir, use o Gmail ou copie a encomenda e envie-a para {email}.",
    manualOrder: {
      title: "Encomendar uma licença",
      intro:
        "Deixe os seus dados: enviamos as instruções de pagamento e a sua chave DAHKA.",
      name: "Nome",
      email: "E-mail",
      interval: "Plano",
      monthly: "Mensal",
      yearly: "Anual (recomendado)",
      message: "A sua necessidade",
      messagePlaceholder: "Prazo, volume, perguntas…",
      consent: "Aceito ser contactado sobre esta encomenda.",
      submit: "Enviar o pedido",
      submitting: "A enviar…",
      success: "Pedido enviado. Respondemos em breve.",
      error: "Não foi possível enviar. Tente novamente ou escreva-nos diretamente.",
      invalid: "Verifique os campos obrigatórios.",
      close: "Fechar",
      optional: "opcional",
      privacy: "Os seus dados servem apenas para tratar esta encomenda.",
    },
    manualSteps: {
      title: "Como encomendar",
      items: [
        "Escolha o plano anual e clique em «Encomendar uma licença».",
        "Enviamos as instruções de pagamento por e-mail ou WhatsApp.",
        "Após o pagamento recebe a sua chave DAHKA e ativa-a neste dispositivo.",
      ],
    },
    api: {
      title: "API DAHKA Apps",
      intro:
        "A mesma lógica das nossas ferramentas, chamada a partir do seu código: orçamentos, reparação, qualificação, margem, IVA, ROAS. Aplicações deterministas, sem modelo de linguagem e sem rede, por isso são verificáveis e faturáveis por chamada.",
      included: "{count} chamadas API incluídas por mês",
      unlimited: "Quota negociada em contrato",
      notIncluded: "A API começa no plano Pro.",
      keys: "Crie e revogue as suas chaves na sua conta: só a sua impressão digital é guardada.",
      cta: "Abrir a minha conta",
      metering:
        "O consumo é contado por chave e por mês. É um contador, ainda não uma fatura: o excesso não é faturado hoje.",
    },
    notifyMe: "Avisar-me quando o pagamento abrir",
    notifySubject: "DAHKA Pro - abertura dos pagamentos",
    taxes: "Preços em {currency}. Os impostos aplicáveis são calculados no pagamento.",
    priceIn: "Preço em {currency}",
    chargedIn: "Será faturado em {currency}.",
    fallbackNote:
      "Preço local apresentado a título indicativo; a faturação continua em {currency}.",
    currency: "Moeda",
    contactSales: "Contactar as vendas",
    included: "Incluído",
    teamSeats: "{count} lugares",
    apiAccess: "Acesso à API",
    prioritySupport: "Apoio prioritário",
    manage: "Gerir a subscrição",
    alreadySubscribed: "Já tenho uma subscrição",
    noPrice: "Preço em breve",
    freePlanCta: "Continuar",
    legalNote: "Os impostos finais são calculados no momento do pagamento.",
    businessDescription: "Para equipas pequenas",
    enterpriseDescription: "Para grandes organizações",
    faq: {
      title: "Perguntas frequentes",
      noTrial: "não configurado",
      items: [
        {
          question: "Qual é o limite do plano Pro?",
          answer:
            "O plano Pro permite até {proDaily} mensagens por dia. O contador reinicia à meia-noite UTC.",
        },
        {
          question: "O plano gratuito é realmente gratuito?",
          answer:
            "Sim. O plano gratuito dá {freeDaily} mensagens por dia, sem cartão bancário.",
        },
        {
          question: "Em que língua responde o chat?",
          answer:
            "Responde na língua da sua última mensagem: português, francês, darja argelina, inglês, espanhol ou árabe. O francês e a darja continuam a ser as línguas de referência do assistente.",
        },
        {
          question: "Posso usar a subscrição em vários dispositivos?",
          answer:
            "Sim, com a sua chave de ativação DAHKA. Ativa o mesmo acesso noutro dispositivo.",
        },
        {
          question: "Posso cancelar quando quiser?",
          answer:
            "Sim. O cancelamento faz-se no portal do fornecedor de pagamento; o acesso mantém-se ativo até ao fim do período pago.",
        },
        {
          question: "Existe teste gratuito?",
          answer:
            "Teste gratuito: {trial}. O plano gratuito continua disponível sem cartão bancário.",
        },
        {
          question: "Em que moeda sou faturado?",
          answer:
            "O valor e a moeda são apresentados no pagamento. Se não houver preço local configurado, a faturação mantém-se na moeda predefinida indicada na página.",
        },
        {
          question: "Posso obter uma fatura?",
          answer:
            "Sim. As faturas Stripe estão disponíveis em «O meu acesso». Com a Polar, use o portal de cliente do fornecedor.",
        },
      ],
    },
    checkout: {
      redirecting: "A redirecionar…",
      unavailable: "O pagamento não está disponível.",
      consentTitle: "Consentimento legal obrigatório:",
      consentLabel:
        "Aceito as condições de venda e utilização, peço o acesso imediato ao serviço digital e renuncio expressamente ao meu direito de livre resolução de 14 dias (art. L221-28 do Código do Consumo francês, Diretiva 2011/83/UE).",
      consentTermsLink: "Condições de venda",
      consentPrivacyLink: "Privacidade",
      errors: {
        BILLING_NOT_CONFIGURED: "O pagamento ainda não está disponível.",
        LEGAL_NOT_CONFIGURED:
          "A informação legal e as condições ainda não estão configuradas: o pagamento online continua fechado.",
        WITHDRAWAL_WAIVER_REQUIRED:
          "Assinale a caixa de aceitação das condições e de renúncia ao direito de livre resolução (art. L221-28) antes de pagar.",
        PLAN_NOT_AVAILABLE: "Este plano não está disponível para pagamento online.",
        PRICE_NOT_CONFIGURED: "Não há preço configurado para esta moeda.",
        CHECKOUT_FAILED: "Não foi possível criar a sessão de pagamento. Tente novamente.",
      },
      success: "Pagamento confirmado. O seu acesso Pro está ativo neste dispositivo.",
      incomplete: "O pagamento não foi concluído. Nenhum valor foi cobrado.",
      failed: "O pagamento falhou. Nenhum valor foi cobrado.",
    },
    lead: {
      title: "Falar com a equipa",
      intro: "Diga-nos o que precisa: respondemos no prazo de um dia útil.",
      name: "Nome",
      email: "E-mail profissional",
      company: "Empresa",
      teamSize: "Dimensão da equipa",
      message: "O que precisa",
      messagePlaceholder: "Lugares, caso de uso, prazo…",
      consent: "Aceito ser contactado sobre este pedido.",
      submit: "Enviar o pedido",
      submitting: "A enviar…",
      success: "Pedido enviado. Respondemos em breve.",
      error: "Não foi possível enviar. Tente novamente ou escreva-nos diretamente.",
      invalid: "Verifique os campos obrigatórios.",
      close: "Fechar",
      optional: "opcional",
      privacy: "Os seus dados servem apenas para responder a este pedido.",
    },
    license: {
      checking: "A verificar a sua subscrição…",
      activeTitle: "O meu acesso",
      inactiveTitle: "Já tenho uma subscrição",
      activeIntro:
        "A sua subscrição está ativa. Use esta chave para ativar o mesmo acesso noutro dispositivo.",
      manualActiveIntro: "O seu acesso Pro está ativo neste dispositivo.",
      keyLabel: "Chave de ativação",
      copy: "Copiar a chave",
      copied: "Chave copiada.",
      copyFailed: "Não foi possível copiar. Selecione a chave manualmente.",
      refresh: "Atualizar",
      manage: "Gerir a subscrição",
      invoices: "As minhas faturas",
      loading: "A carregar…",
      noInvoices: "Nenhuma fatura disponível.",
      invoiceUnknown: "desconhecido",
      invoiceStatus: {
        paid: "paga",
        open: "pendente",
        draft: "rascunho",
        void: "anulada",
        uncollectible: "incobrável",
      },
      errors: {
        INVALID_LICENSE: "Esta chave de ativação é inválida.",
        LICENSE_EXPIRED: "Esta chave de ativação expirou.",
        MANUAL_LICENSE_DISABLED: "As licenças manuais não estão ativadas.",
        SUBSCRIPTION_INACTIVE: "Esta subscrição já não está ativa.",
        ACTIVATION_FAILED: "Não foi possível verificar a subscrição.",
        NO_ENTITLEMENT: "Nenhuma subscrição ativa neste dispositivo.",
        NO_CUSTOMER: "Nenhum cliente está associado a esta subscrição.",
        PORTAL_FAILED: "Portal indisponível.",
        INVOICES_FAILED: "Faturas indisponíveis.",
        INVOICES_PROVIDER_UNSUPPORTED:
          "As faturas não estão disponíveis com este fornecedor.",
      },
      view: "Ver",
      showKey: "Mostrar a minha chave de ativação",
      placeholder: "Cole a sua chave de ativação",
      recoverPrompt: "Perdeu o acesso neste dispositivo?",
      recoverButton: "Receber uma ligação por e-mail",
      recoverEmailLabel: "E-mail usado na compra",
      recoverSubmit: "Enviar a ligação",
      recoverSending: "A enviar…",
      recoverSent:
        "Se existir uma subscrição para este endereço, acabou de ser enviada uma ligação. Funciona uma única vez e expira em 30 minutos.",
      recoverUnavailable:
        "A recuperação automática não está disponível. Escreva-nos com a referência da encomenda.",
      recoverInvalid: "Esta ligação já não é válida. Peça uma nova.",
      recoverInvalidEmail: "Este endereço de e-mail não é válido.",
      recoverManual:
        "A sua licença foi emitida manualmente: escreva-nos com a referência da encomenda.",
      recoverExpired: "Nenhuma subscrição ativa está associada a este endereço.",
      recoverOk: "O seu acesso foi restaurado neste dispositivo.",
      activate: "Ativar",
      activating: "A ativar…",
      activated: "Subscrição ativada neste dispositivo.",
      keyUnavailable: "Chave indisponível.",
      activationFailed: "Ativação falhada.",
      invoicesUnavailable: "Faturas indisponíveis.",
      portalUnavailable: "Portal indisponível.",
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
    languages: "فرونسي ودارجة وإنجليزي وإسباني وبرتغالي وعربي",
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
