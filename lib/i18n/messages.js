import { DEFAULT_LOCALE, normalizeLocale } from "./locales.js";
import { esOverride } from "./messages-es.js";
import { ptOverride } from "./messages-pt.js";

const fr = {
  meta: {
    title: "DAHKA Chatbot",
    description:
      "Assistant conversationnel DAHKA : il répond dans votre langue — français, darija algérienne, anglais, espagnol, portugais ou arabe.",
  },
  brand: "DAHKA + AI",
  a11y: { skipToContent: "Aller au contenu principal" },
  notFound: {
    title: "Cette page n'existe pas",
    body: "Le lien est peut-être ancien ou mal orthographié. Le reste du site fonctionne : reprenez depuis l'accueil, les outils gratuits ou les tarifs.",
    home: "Retour à l'accueil",
    tools: "Les outils gratuits",
    pricing: "Voir les tarifs",
  },
  locale: {
    label: "Langue",
    fr: "Français",
    en: "English",
    es: "Español",
    pt: "Português",
    ar: "العربية",
    dz: "دارجة DZ",
  },
  status: {
    checking: "Vérification du moteur IA…",
    ready: "Moteur IA connecté",
    degraded: "Moteur IA dégradé",
    down: "Moteur IA indisponible",
    unknown: "Diagnostic indisponible",
  },
  hero: {
    eyebrow: "ASSISTANT INTELLIGENT",
    title: "Votre espace DAHKA IA",
    subtitle:
      "Français, darija algérienne, anglais, espagnol, portugais. Posez une question pour commencer.",
    notice: null,
    proCta: "Passer à Pro",
  },
  chat: {
    label: "Conversation",
    greeting:
      "Bonjour ! Je suis DAHKA IA. Je réponds dans votre langue : français, darija algérienne, anglais, espagnol, portugais ou arabe. Que souhaitez-vous faire ?",
    typing: "DAHKA IA prépare une réponse…",
    proNudge:
      "Vous aimez DAHKA IA ? Le plan Pro vous donne une clé d'activation pour vos autres appareils.",
    dismiss: "Masquer",
  },
  chatModes: {
    label: "Modes métier BOALEM AI",
    quickPromptsLabel: "Invites rapides 1-clic",
    quoteCtaLabel: "Demander un devis clé en main",
    quoteCtaHint: "Besoin d'une mise en place personnalisée pour votre activité ?",
    items: {
      general: {
        label: "Général",
        badge: "Défaut",
        description:
          "Conversation libre dans votre langue, dont le français et la darija algérienne, pour vos questions du quotidien.",
        placeholder: "Écrivez votre message…",
        prompts: [
          "Explique-moi la différence entre micro-entreprise et SASU en France simplement.",
          "Reformule ce message pour qu'il soit poli, clair et professionnel.",
          "ترجملي هاذ الجملة للدارجة الجزائرية بطريقة طبيعية.",
        ],
      },
      ecommerce: {
        label: "E-commerce FR / Darija",
        badge: "Boutique",
        description:
          "Fiches produits, réponses clients WhatsApp/Shopify, livraison et retours en français ou darija algérienne.",
        placeholder: "Produit, question client ou scénario boutique…",
        prompts: [
          "Rédige une fiche produit claire pour un sac à dos urbain imperméable (bénéfices, entretien, livraison sans promesse inventée).",
          "اكتب رد محترم بالدارجة الجزائرية لزبون يسقسي على التوصيل لولاية وهران والدفع عند الاستلام.",
          "Prépare un message rassurant de suivi colis pour un client dont la livraison a 48 h de retard.",
        ],
      },
      b2b_quote: {
        label: "Devis & Pro B2B",
        badge: "EUR/USD/DZD",
        description:
          "Structure de devis, propositions commerciales et e-mails B2B multi-devises (EUR, USD, DZD indicatif).",
        placeholder: "Prestation, périmètre, délai et devise (EUR/USD/DZD)…",
        prompts: [
          "Rédige un e-mail pro pour envoyer un devis d'audit technique à 49 EUR avec délai de livraison sous 5 jours ouvrés.",
          "Prépare une trame de proposition B2B en USD pour une automatisation simple (périmètre, livrables, conditions sans TVA inventée).",
          "اكتب رسالة بريد احترافية لزبون في الجزائر فيها عرض سعر مرجعي بالدينار الجزائري مع توضيح أن الدفع الإلكتروني غير مفعّل.",
        ],
      },
      support: {
        label: "Support Client",
        badge: "Clé en main",
        description:
          "Réponses empathiques et structurées en étapes concrètes, en français ou darija algérienne, sans jamais demander de données sensibles.",
        placeholder: "Décrivez le ticket ou le problème client…",
        prompts: [
          "Réponds à un client qui n'a pas reçu son e-mail de confirmation de commande en 4 étapes simples.",
          "اكتب رد هادئ بالدارجة الجزائرية لزبون وصلو منتج ناقص وطلب التبديل ولا الاسترجاع.",
          "Prépare un message d'escalade support technique clair pour demander une capture d'écran sans jamais demander de mot de passe.",
        ],
      },
    },
  },
  speaker: { you: "Vous", info: "Information", assistant: "DAHKA IA" },
  form: {
    label: "Votre message",
    placeholder: "Écrivez votre message…",
    send: "Envoyer",
  },
  errors: {
    timeout: "Le moteur IA met trop de temps à répondre. Réessayez.",
    unavailable: "Le service est temporairement indisponible.",
    network: "Connexion impossible. Réessayez.",
    quota:
      "Votre quota gratuit du jour est atteint. Passez à Pro pour continuer maintenant.",
    proQuota: "Votre plafond quotidien est atteint. Il se réinitialise à minuit UTC.",
    upgrade: "Voir les offres Pro",
  },
  footer: {
    hint: "Entrée pour envoyer, Maj + Entrée pour un saut de ligne. Ne partagez pas de mots de passe ni de données bancaires.",
    pricing: "Tarifs",
    services: "Prestations",
    products: "Produits",
    org: "Organigramme",
    apps: "Applications",
    legal: "Mentions légales",
    terms: "CGV",
    privacy: "Confidentialité",
    contact: "Contact",
    affiliate: "Transparence affiliation",
    guides: "Guides",
    guideDarija: "Assistant darija",
    guideFrench: "Chatbot français",
    guideBusiness: "Chatbot entreprise",
    guideAlternative: "Alternative ChatGPT",
  },
  affiliate: {
    title: "Transparence affiliation",
    eyebrow: "TRANSPARENCE",
    updatedAt: "Dernière mise à jour : 15 décembre 2026",
    intro:
      "DAHKA développe ses activités de commerce en ligne et de marketing d’affiliation. Cette page explique, en toute transparence, comment ces liens fonctionnent et ce qu’ils changent pour vous.",
    sections: [
      {
        heading: "1. Qu’est-ce qu’un lien affilié ?",
        body: "Un lien affilié est un lien vers une boutique partenaire qui contient un identifiant de suivi. Si vous effectuez un achat après avoir utilisé ce lien, la boutique peut verser une commission à DAHKA. La commission est versée par la boutique, pas par vous.",
      },
      {
        heading: "2. Ce que cela change pour vous",
        body: "Le prix que vous payez est identique, que vous passiez par un lien affilié ou non. Une commission ne modifie ni le prix affiché, ni les conditions de vente, ni les droits dont vous disposez auprès du vendeur.",
      },
      {
        heading: "3. Statut actuel",
        body: "Les liens affiliés actifs sont signalés sur la page Produits et portent la mention « sponsorisé ». Si aucun lien ne peut être suivi, aucun bouton d’offre n’est affiché.",
      },
      {
        heading: "4. Canaux concernés",
        body: "Les liens suivis peuvent être utilisés sur la boutique Clic Dino et sur nos publications TikTok. Ils contiennent uniquement des paramètres de campagne (source, support, campagne) et ne transmettent aucune donnée personnelle supplémentaire.",
      },
      {
        heading: "5. Contact",
        body: "Pour toute question sur cette page ou sur un lien affilié, écrivez-nous. Nous répondons dans les meilleurs délais.",
      },
    ],
    back: "Retour à l’assistant",
  },
  catalog: {
    metaTitle: "Produits Clic Dino — DAHKA IA",
    metaDescription:
      "Sélection de produits Clic Dino : prix, disponibilité et liens affiliés transparents.",
    eyebrow: "SÉLECTION PRODUITS",
    title: "Produits Clic Dino",
    subtitle: "Une sélection de produits mise à jour depuis le catalogue Clic Dino.",
    disclosure:
      "Certains liens sont affiliés : DAHKA peut recevoir une commission si vous achetez, sans coût supplémentaire pour vous.",
    empty: "Aucun produit n’est disponible pour le moment.",
    unavailable:
      "Le catalogue est temporairement indisponible. Réessayez dans quelques minutes.",
    viewOffer: "Voir l’offre",
    outOfStock: "Rupture de stock",
    linkPending: "Lien affilié en cours d’activation.",
    back: "Retour à l’assistant",
  },
  services: {
    metaTitle: "Prestations DAHKA — sites, automatisation, IA",
    metaDescription:
      "Prestations DAHKA : diagnostic technique, automatisation, site vitrine et maintenance. Tarifs de départ et demande de devis.",
    eyebrow: "PRESTATIONS",
    title: "Faites réaliser votre projet par DAHKA",
    intro:
      "En complément de l’assistant, DAHKA réalise des prestations numériques : diagnostic technique, automatisation de processus, création de site vitrine et maintenance. Chaque mission commence par un devis validé.",
    notice:
      "Tarifs de départ indicatifs. Le devis précise le périmètre, le montant final et les taxes applicables. Aucun paiement n’est encaissé depuis cette page.",
    fromLabel: "à partir de",
    oneOff: "forfait",
    perMonth: "/ mois",
    offers: {
      diagnostic: {
        name: "Diagnostic technique",
        detail:
          "Analyse d’un site, d’un outil ou d’un processus, avec un rapport de priorités.",
      },
      "commerce-guardian": {
        name: "DAHKA Commerce Guardian — Offre Pilote",
        detail:
          "Diagnostic qualité de catalogue e-commerce sur export CSV sans données personnelles, jusqu’à 5 000 références : 14 contrôles qualité, score de santé, rapport écrit priorisé et point de suivi de 30 minutes. Sans accès admin boutique ni modification automatique.",
      },
      automation: {
        name: "Automatisation simple",
        detail:
          "Connexion d’outils et suppression des tâches répétitives les plus coûteuses.",
      },
      website: {
        name: "Site vitrine",
        detail:
          "Site de présentation responsive, pages essentielles, mise en ligne et prise en main.",
      },
      maintenance: {
        name: "Maintenance technique",
        detail: "Suivi mensuel : mises à jour, sauvegardes, surveillance et corrections.",
      },
    },
    guardianPilot: {
      eyebrow: "OFFRE PILOTE E-COMMERCE · PAIEMENT UNIQUE",
      title: "DAHKA Commerce Guardian — Diagnostic catalogue 149 €",
      detail:
        "Prestation ponctuelle à 149 € en paiement unique, sur devis écrit validé (sans abonnement ni prélèvement automatique) : analyse complète de votre catalogue jusqu’à 5 000 références, à partir d’un export CSV expurgé de données personnelles.",
      bullets: [
        "Analyse complète du catalogue jusqu’à 5 000 références, 14 contrôles qualité et score de santé",
        "Rapport écrit priorisé : corrections les plus importantes d’abord, avec actions concrètes",
        "Point de suivi de 30 minutes et second passage dans les 30 jours, livraison sous 3 jours ouvrés",
        "Aucun accès administrateur Shopify/TikTok Shop, aucune modification automatique et aucune garantie de chiffre d’affaires ou de bénéfice",
      ],
      cta: "Demander l’offre pilote 149 €",
    },
    cta: "Demander un devis",
    note: "Devis gratuit. Aucun engagement avant validation écrite.",
    pending: "La demande de devis sera disponible prochainement.",
    contactCta: "Nous écrire",
    openInGmail: "Ouvrir dans Gmail",
    openInWhatsApp: "Demander sur WhatsApp",
    contactBody:
      "Bonjour,\n\nJe souhaite un devis pour une prestation DAHKA.\n\nPrestation : \nDélai souhaité : \nBudget indicatif : \n\nMerci.",
    contactHelp:
      "Si votre messagerie ne s'ouvre pas, utilisez Gmail ou copiez le message et envoyez-le à {email}.",
    copyOrder: "Copier le message",
    copiedOrder: "Message copié",
    back: "Retour à l’assistant",
    lead: {
      title: "Demander un devis",
      intro: "Décrivez votre besoin : nous revenons vers vous avec un devis.",
      name: "Nom",
      email: "E-mail",
      phone: "Téléphone / WhatsApp (optionnel)",
      phonePlaceholder: "Ex. +33 6 00 00 00 00 ou +213 5 00 00 00 00",
      company: "Entreprise ou projet (optionnel)",
      companyPlaceholder: "Nom de société, boutique ou activité",
      offer: "Prestation",
      currency: "Devise souhaitée",
      timeline: "Délai souhaité",
      timelines: {
        flexible: "Flexible",
        urgent: "Urgent (sous 7 jours)",
        "2-4w": "2 à 4 semaines",
        "1-3m": "1 à 3 mois",
      },
      message: "Votre projet",
      messagePlaceholder:
        "Contexte, objectifs, contraintes techniques ou budget indicatif (min. 10 caractères)…",
      consent: "J’accepte d’être contacté au sujet de ce devis.",
      submit: "Envoyer la demande",
      prepareSubmit: "Préparer le récapitulatif",
      submitting: "Envoi…",
      success: "Demande envoyée. Nous vous répondons rapidement.",
      successStored:
        "Demande enregistrée (référence {reference}). Nous revenons vers vous rapidement.",
      referenceLabel: "Référence dossier",
      modeContext: "Origine BOALEM AI : {mode}",
      error: "Envoi impossible. Réessayez ou écrivez-nous directement.",
      rateLimited:
        "Trop de demandes envoyées récemment. Patientez quelques minutes ou utilisez le récapitulatif ci-dessous.",
      invalid: "Vérifiez les champs obligatoires.",
      invalidDetail:
        "Complétez un nom (2+ caractères), un e-mail valide, une description d'au moins 10 caractères et cochez l'accord de contact.",
      failClosedNotice:
        "L'envoi automatique en ligne n'est pas encore activé sur cet environnement. Aucun e-mail n'est envoyé automatiquement : validez le formulaire pour générer votre récapitulatif prêt à copier ou à envoyer via les liens directs.",
      preparedNotice:
        "Récapitulatif prêt (aucun e-mail envoyé automatiquement). Copiez-le ou utilisez un lien direct ci-dessous pour nous le transmettre.",
      summaryTitle: "Récapitulatif de votre demande",
      copySummary: "Copier le récapitulatif",
      copiedSummary: "Récapitulatif copié",
      directTitle: "Transmission directe",
      reset: "Modifier la demande",
      close: "Fermer",
      privacy: "Vos données servent uniquement à traiter cette demande de devis.",
    },
  },
  marketing: {
    nav: {
      pricing: "Voir les tarifs",
      tryFree: "Essayer gratuitement",
      home: "Retour au chat",
      guides: "Guides",
    },
    faqTitle: "Questions fréquentes",
    pages: {
      assistantDarija: {
        navLabel: "Darija",
        metaTitle: "Assistant IA en darija algérienne — DAHKA IA",
        metaDescription:
          "Posez vos questions en français ou en darija algérienne. DAHKA IA répond dans les deux langues, avec un plan gratuit sans carte bancaire.",
        eyebrow: "DARIJA + FRANÇAIS",
        title: "Un assistant IA qui comprend la darija algérienne",
        intro:
          "DAHKA IA répond dans votre langue — français, darija algérienne, anglais, espagnol, portugais ou arabe — dans la même conversation. Écrivez comme vous parlez : pas de configuration, pas de compte à créer pour commencer.",
        notice: null,
        highlights: [
          "Réponses dans votre langue : français, darija, anglais, espagnol, portugais",
          "5 messages par jour avec le plan gratuit",
          "Jusqu'à 100 messages par jour avec Pro",
          "Sans engagement",
        ],
        sections: [
          {
            heading: "À qui s'adresse DAHKA IA ?",
            body: "Aux personnes qui vivent en France, au Maghreb ou ailleurs et qui veulent poser une question en darija sans changer de langue. L'interface reste simple : un champ, une réponse, une conversation qui continue.",
          },
          {
            heading: "Ce que vous pouvez demander",
            body: "Reformuler un message, expliquer un mot, préparer un texte, comparer deux options ou obtenir une réponse rapide sur une question du quotidien. DAHKA IA est un assistant conversationnel, pas un moteur de recherche.",
          },
          {
            heading: "Ce que DAHKA IA ne fait pas",
            body: "DAHKA IA ne génère pas d'images et ne navigue pas sur le web. Il répond dans la langue de votre dernier message : français, darija algérienne, anglais, espagnol, portugais ou arabe.",
          },
          {
            heading: "Combien ça coûte ?",
            body: "Le plan gratuit donne 5 messages par jour, sans carte bancaire. Le plan Pro augmente le plafond à 100 messages par jour. Les tarifs et la devise facturée sont affichés sur la page Tarifs.",
          },
        ],
        faq: [
          {
            question: "DAHKA IA répond-il vraiment en darija ?",
            answer:
              "Oui. Le modèle répond dans la langue de votre message : français, darija algérienne, anglais, espagnol, portugais ou arabe.",
          },
          {
            question: "Puis-je utiliser DAHKA IA sans compte ?",
            answer: "Oui. Le plan gratuit ne demande ni compte ni carte bancaire.",
          },
          {
            question: "Y a-t-il une application mobile ?",
            answer:
              "L'interface est une web app installable depuis le navigateur. Aucune application native n'est publiée à ce jour.",
          },
          {
            question: "Mes conversations sont-elles conservées ?",
            answer:
              "DAHKA ne crée pas de base de données de conversations. L'historique reste dans votre navigateur et seuls les derniers messages nécessaires sont transmis au moteur IA.",
          },
          {
            question: "Comment gérer mon abonnement ?",
            answer:
              "Avec le paiement en ligne, depuis le portail du prestataire. Avec une licence manuelle, la clé expire à la date indiquée et n'est pas renouvelée automatiquement.",
          },
        ],
        ctaLabel: "Voir les tarifs",
        ctaHref: "/pricing",
        ctaNote: "Plan gratuit sans carte bancaire.",
      },
      chatbotFrancais: {
        navLabel: "Français",
        metaTitle: "Chatbot IA en français — DAHKA IA",
        metaDescription:
          "Un assistant conversationnel en français, simple et sans configuration. Plan gratuit sans carte bancaire, plan Pro jusqu'à 100 messages par jour.",
        eyebrow: "ASSISTANT FRANCOPHONE",
        title: "Un chatbot IA en français, sans configuration",
        intro:
          "DAHKA IA répond en français dans une interface épurée. Posez votre question, obtenez une réponse, continuez la conversation.",
        notice: null,
        highlights: [
          "Réponses dans votre langue",
          "Aucune installation",
          "Plan gratuit sans carte bancaire",
          "Clé d'activation multi-appareils avec Pro",
        ],
        sections: [
          {
            heading: "Pourquoi un chatbot en français ?",
            body: "Parce qu'une réponse dans sa langue est plus rapide à lire et à corriger. DAHKA IA est pensé pour les francophones, avec une attention particulière à la darija algérienne.",
          },
          {
            heading: "Ce que vous pouvez demander",
            body: "Rédiger un message, reformuler un texte, expliquer une notion, préparer une liste ou comparer deux options. L'assistant reste conversationnel : il ne remplace pas un professionnel.",
          },
          {
            heading: "Confidentialité et limites",
            body: "DAHKA ne demande pas de compte pour le plan gratuit et ne stocke pas vos conversations dans une base de données. Les réponses peuvent contenir des erreurs : vérifiez les informations importantes.",
          },
          {
            heading: "Tarifs",
            body: "Le plan gratuit donne 5 messages par jour. Pro augmente le plafond à 100 messages par jour et ajoute une clé d'activation pour vos autres appareils. Les prix sont affichés sur la page Tarifs.",
          },
        ],
        faq: [
          {
            question: "DAHKA IA est-il gratuit ?",
            answer: "Le plan gratuit donne 5 messages par jour, sans carte bancaire.",
          },
          {
            question: "Quelle est la différence avec ChatGPT ?",
            answer:
              "DAHKA IA est un assistant conversationnel multilingue, spécialisé dans la conversation. Il ne génère pas d'images et ne navigue pas sur le web.",
          },
          {
            question: "Puis-je l'utiliser sur mobile ?",
            answer:
              "Oui, l'interface fonctionne dans le navigateur mobile et peut être installée comme web app.",
          },
          {
            question: "Le chat répond-il en anglais ?",
            answer:
              "Non. L'interface peut être en anglais, mais les réponses sont en français et en darija.",
          },
          {
            question: "Comment passer à Pro ?",
            answer:
              "Depuis la page Tarifs, choisissez l'abonnement mensuel ou annuel. Le paiement en ligne passe par le prestataire configuré ; une licence manuelle peut aussi être commandée.",
          },
        ],
        ctaLabel: "Voir les tarifs",
        ctaHref: "/pricing",
        ctaNote: "Sans engagement.",
      },
      chatbotEntreprise: {
        navLabel: "Entreprise",
        metaTitle: "Chatbot IA pour entreprises — DAHKA IA",
        metaDescription:
          "Un assistant IA pour les petites équipes : plan Business, 500 messages par jour, support prioritaire. Contactez les ventes pour une mise en route accompagnée.",
        eyebrow: "ÉQUIPES",
        title: "Un assistant IA pour vos équipes",
        intro:
          "DAHKA IA peut servir de point d'entrée conversationnel pour une petite équipe. Le plan Business augmente le plafond et ajoute un accompagnement au déploiement.",
        notice: null,
        highlights: [
          "Jusqu'à 500 messages par jour avec Business",
          "Accompagnement au déploiement",
          "Support prioritaire",
          "Facturation et gestion via le prestataire",
        ],
        sections: [
          {
            heading: "Ce que couvre le plan Business",
            body: "Le plan Business s'adresse aux petites équipes : jusqu'à 500 messages par jour, un accompagnement au déploiement et un support prioritaire. Les conditions exactes sont confirmées avec l'équipe commerciale.",
          },
          {
            heading: "Ce que DAHKA IA ne vend pas encore",
            body: "DAHKA IA ne propose pas d'API publique, de SSO ni de gestion de sièges en libre-service. Ces options ne doivent pas être achetées avant d'être disponibles.",
          },
          {
            heading: "Mise en route",
            body: "La demande passe par le formulaire Business de la page Tarifs ou par e-mail. L'équipe confirme le périmètre, le nombre d'utilisateurs et la facturation avant l'ouverture.",
          },
          {
            heading: "Support et facturation",
            body: "Le support prioritaire est inclus dans Business. Les factures et la gestion de l'abonnement passent par le prestataire de paiement configuré, ou par l'équipe DAHKA pour une licence manuelle.",
          },
        ],
        faq: [
          {
            question: "Combien d'utilisateurs puis-je ajouter ?",
            answer:
              "Le plan Business est prévu pour cinq sièges selon la grille tarifaire. La gestion des sièges n'étant pas encore en libre-service, l'équipe commerciale confirme les accès.",
          },
          {
            question: "Y a-t-il une API ?",
            answer: "Non. Aucune API publique n'est proposée aujourd'hui.",
          },
          {
            question: "Proposez-vous du SSO ?",
            answer: "Non. Le SSO n'est pas disponible.",
          },
          {
            question: "Comment demander une démonstration ?",
            answer:
              "Utilisez le formulaire Business sur la page Tarifs ou écrivez à l'adresse commerciale affichée.",
          },
          {
            question: "Puis-je annuler ?",
            answer:
              "Oui. Les conditions d'annulation sont confirmées lors de la mise en route et la gestion passe par le prestataire de paiement.",
          },
        ],
        ctaLabel: "Voir le plan Business",
        ctaHref: "/pricing#business",
        ctaNote: "Réponse sous un jour ouvré.",
      },
      alternativeChatgpt: {
        navLabel: "Alternative ChatGPT",
        metaTitle: "Alternative à ChatGPT en français et darija — DAHKA IA",
        metaDescription:
          "DAHKA IA est un assistant francophone et darija, pas un clone de ChatGPT. Comparez les usages, les limites et le prix avant de choisir.",
        eyebrow: "COMPARATIF",
        title: "Une alternative francophone à ChatGPT, pas un clone",
        intro:
          "ChatGPT est un assistant généraliste d'OpenAI. DAHKA IA est un assistant conversationnel francophone et darija, avec un plafond clair et un prix affiché. Les deux outils ne répondent pas aux mêmes besoins.",
        notice: null,
        highlights: [
          "Réponses dans votre langue, dont le français et la darija",
          "Plafond quotidien explicite",
          "Pas de génération d'images",
          "Pas de navigation web",
        ],
        sections: [
          {
            heading: "Ce que DAHKA IA fait différemment",
            body: "DAHKA IA se concentre sur la conversation multilingue, dont le français et la darija algérienne. Le plafond quotidien est affiché, le prix est affiché, et l'interface reste volontairement simple.",
          },
          {
            heading: "Ce que ChatGPT fait et que DAHKA IA ne fait pas",
            body: "ChatGPT propose des fonctions multimodales, de génération d'images et de navigation web selon l'offre. DAHKA IA ne propose pas ces fonctions. DAHKA IA n'est pas affilié à OpenAI.",
          },
          {
            heading: "Quand choisir DAHKA IA",
            body: "Si vous voulez un assistant francophone et darija simple, avec un plan gratuit sans carte bancaire et un plafond transparent.",
          },
          {
            heading: "Quand choisir ChatGPT",
            body: "Si vous avez besoin de génération d'images, de navigation web, de réponses en anglais ou d'un écosystème d'outils plus large.",
          },
        ],
        faq: [
          {
            question: "DAHKA IA est-il aussi puissant que ChatGPT ?",
            answer:
              "Non. DAHKA IA est un assistant spécialisé francophone et darija, pas un modèle généraliste multimodal. Les capacités diffèrent.",
          },
          {
            question: "Puis-je importer mes conversations ChatGPT ?",
            answer: "Non. DAHKA IA ne propose pas d'import de conversations.",
          },
          {
            question: "DAHKA IA génère-t-il des images ?",
            answer: "Non.",
          },
          {
            question: "DAHKA IA navigue-t-il sur le web ?",
            answer:
              "Non. L'assistant répond à partir du moteur conversationnel configuré.",
          },
          {
            question: "DAHKA IA est-il affilié à OpenAI ?",
            answer:
              "Non. ChatGPT est un produit d'OpenAI ; DAHKA IA est un produit indépendant.",
          },
        ],
        ctaLabel: "Voir les tarifs",
        ctaHref: "/pricing",
        ctaNote: "Plan gratuit sans carte bancaire.",
      },
    },
  },
};

const en = {
  meta: {
    title: "DAHKA Chatbot",
    description:
      "DAHKA conversational assistant. It answers in the language you write in: English, French, Algerian Darija, Spanish, Portuguese or Arabic.",
  },
  brand: "DAHKA + AI",
  a11y: { skipToContent: "Skip to main content" },
  notFound: {
    title: "This page does not exist",
    body: "The link may be old or misspelled. Nothing else is broken: start again from the home page, the free tools or the pricing page.",
    home: "Back to home",
    tools: "Free tools",
    pricing: "See pricing",
  },
  locale: {
    label: "Language",
    fr: "Français",
    en: "English",
    es: "Spanish",
    pt: "Portuguese",
    ar: "Arabic",
    dz: "Algerian Darija",
  },
  status: {
    checking: "Checking the AI engine…",
    ready: "AI engine connected",
    degraded: "AI engine degraded",
    down: "AI engine unavailable",
    unknown: "Diagnostics unavailable",
  },
  hero: {
    eyebrow: "SMART ASSISTANT",
    title: "Your DAHKA AI workspace",
    subtitle:
      "English, French, Algerian Darija, Spanish, Portuguese. Ask a question to get started.",
    notice: null,
    proCta: "Go Pro",
  },
  chat: {
    label: "Conversation",
    greeting:
      "Hello! I am DAHKA IA. I answer in your language: English, French, Algerian Darija, Spanish, Portuguese or Arabic. What would you like to do?",
    typing: "DAHKA IA is preparing a reply…",
    proNudge:
      "Enjoying DAHKA IA? Pro gives you an activation key for your other devices.",
    dismiss: "Dismiss",
  },
  chatModes: {
    label: "BOALEM AI business modes",
    quickPromptsLabel: "One-click quick prompts",
    quoteCtaLabel: "Request a turnkey quote",
    quoteCtaHint: "Need a tailored setup for your business?",
    items: {
      general: {
        label: "General",
        badge: "Default",
        description: "Open conversation in your language for everyday questions.",
        placeholder: "Write your message…",
        prompts: [
          "Explique-moi la différence entre micro-entreprise et SASU en France simplement.",
          "Reformule ce message pour qu'il soit poli, clair et professionnel.",
          "ترجملي هاذ الجملة للدارجة الجزائرية بطريقة طبيعية.",
        ],
      },
      ecommerce: {
        label: "E-commerce FR / Darija",
        badge: "Store",
        description:
          "Product sheets, Shopify/WhatsApp customer replies, delivery and returns in French or Algerian Darija.",
        placeholder: "Product, customer question or store scenario…",
        prompts: [
          "Rédige une fiche produit claire pour un sac à dos urbain imperméable (bénéfices, entretien, livraison sans promesse inventée).",
          "اكتب رد محترم بالدارجة الجزائرية لزبون يسقسي على التوصيل لولاية وهران والدفع عند الاستلام.",
          "Prépare un message rassurant de suivi colis pour un client dont la livraison a 48 h de retard.",
        ],
      },
      b2b_quote: {
        label: "B2B Quotes & Pro",
        badge: "EUR/USD/DZD",
        description:
          "Structured quotes, commercial proposals and B2B emails in EUR, USD and indicative DZD.",
        placeholder: "Service, scope, timeline and currency (EUR/USD/DZD)…",
        prompts: [
          "Rédige un e-mail pro pour envoyer un devis d'audit technique à 49 EUR avec délai de livraison sous 5 jours ouvrés.",
          "Prépare une trame de proposition B2B en USD pour une automatisation simple (périmètre, livrables, conditions sans TVA inventée).",
          "اكتب رسالة بريد احترافية لزبون في الجزائر فيها عرض سعر مرجعي بالدينار الجزائري مع توضيح أن الدفع الإلكتروني غير مفعّل.",
        ],
      },
      support: {
        label: "Customer Support",
        badge: "Turnkey",
        description:
          "Calm step-by-step customer replies in French or Algerian Darija without ever asking for sensitive data.",
        placeholder: "Describe the customer ticket or issue…",
        prompts: [
          "Réponds à un client qui n'a pas reçu son e-mail de confirmation de commande en 4 étapes simples.",
          "اكتب رد هادئ بالدارجة الجزائرية لزبون وصلو منتج ناقص وطلب التبديل ولا الاسترجاع.",
          "Prépare un message d'escalade support technique clair pour demander une capture d'écran sans jamais demander de mot de passe.",
        ],
      },
    },
  },
  speaker: { you: "You", info: "Information", assistant: "DAHKA IA" },
  form: {
    label: "Your message",
    placeholder: "Write your message…",
    send: "Send",
  },
  errors: {
    timeout: "The AI engine is taking too long to answer. Please try again.",
    unavailable: "The service is temporarily unavailable.",
    network: "Connection failed. Please try again.",
    quota: "Your free daily quota is reached. Upgrade to Pro to continue now.",
    proQuota: "Your daily cap is reached. It resets at midnight UTC.",
    upgrade: "See Pro plans",
  },
  footer: {
    hint: "Enter to send, Shift + Enter for a new line. Never share passwords or banking details.",
    pricing: "Pricing",
    services: "Services",
    products: "Products",
    org: "Organisation",
    apps: "Applications",
    legal: "Legal notice",
    terms: "Terms of sale",
    privacy: "Privacy",
    contact: "Contact",
    affiliate: "Affiliate disclosure",
    guides: "Guides",
    guideDarija: "Darija assistant",
    guideFrench: "French chatbot",
    guideBusiness: "Business chatbot",
    guideAlternative: "ChatGPT alternative",
  },
  affiliate: {
    title: "Affiliate disclosure",
    eyebrow: "TRANSPARENCY",
    updatedAt: "Last updated: 15 December 2026",
    intro:
      "DAHKA operates in online commerce and affiliate marketing. This page explains, transparently, how those links work and what they change for you.",
    sections: [
      {
        heading: "1. What is an affiliate link?",
        body: "An affiliate link points to a partner store and carries a tracking identifier. If you make a purchase after using that link, the store may pay a commission to DAHKA. The commission is paid by the store, not by you.",
      },
      {
        heading: "2. What it changes for you",
        body: "You pay the same price whether or not you use an affiliate link. A commission does not change the displayed price, the terms of sale, or your rights with the seller.",
      },
      {
        heading: "3. Current status",
        body: "Active affiliate links are labelled on the Products page and marked as sponsored. If a link cannot be tracked, no offer button is shown.",
      },
      {
        heading: "4. Channels involved",
        body: "Tracked links may be used on the Clic Dino store and in our TikTok posts. They only carry campaign parameters (source, medium, campaign) and transmit no additional personal data.",
      },
      {
        heading: "5. Contact",
        body: "For any question about this page or an affiliate link, write to us. We answer as quickly as we can.",
      },
    ],
    back: "Back to the assistant",
  },
  catalog: {
    metaTitle: "Clic Dino products — DAHKA IA",
    metaDescription:
      "Clic Dino product selection: prices, availability and transparent affiliate links.",
    eyebrow: "PRODUCT SELECTION",
    title: "Clic Dino products",
    subtitle: "A product selection refreshed from the Clic Dino catalog.",
    disclosure:
      "Some links are affiliate links: DAHKA may earn a commission if you buy, at no extra cost to you.",
    empty: "No product is available right now.",
    unavailable: "The catalog is temporarily unavailable. Try again in a few minutes.",
    viewOffer: "View offer",
    outOfStock: "Out of stock",
    linkPending: "Affiliate link is being activated.",
    back: "Back to the assistant",
  },
  services: {
    metaTitle: "DAHKA services — websites, automation, AI",
    metaDescription:
      "DAHKA services: technical audit, automation, showcase website and maintenance. Starting prices and quote request.",
    eyebrow: "SERVICES",
    title: "Have your project built by DAHKA",
    intro:
      "Alongside the assistant, DAHKA delivers digital services: technical audit, process automation, showcase website and maintenance. Every engagement starts with an approved quote.",
    notice:
      "Starting prices are indicative. The quote states the scope, final amount and applicable taxes. No payment is collected from this page.",
    fromLabel: "from",
    oneOff: "fixed price",
    perMonth: "/ month",
    offers: {
      diagnostic: {
        name: "Technical audit",
        detail: "Review of a website, tool or process, with a prioritised report.",
      },
      "commerce-guardian": {
        name: "DAHKA Commerce Guardian — Pilot Offer",
        detail:
          "E-commerce catalogue quality diagnostic from a personal-data-free CSV export, up to 5,000 references: 14 quality checks, health score, prioritised written report and 30-minute follow-up. No store admin access or automatic edits.",
      },
      automation: {
        name: "Simple automation",
        detail: "Connecting tools and removing the most costly repetitive tasks.",
      },
      website: {
        name: "Showcase website",
        detail: "Responsive presentation site, essential pages, go-live and handover.",
      },
      maintenance: {
        name: "Technical maintenance",
        detail: "Monthly follow-up: updates, backups, monitoring and fixes.",
      },
    },
    guardianPilot: {
      eyebrow: "E-COMMERCE PILOT OFFER · ONE-OFF PAYMENT",
      title: "DAHKA Commerce Guardian — Catalogue Diagnostic (149 €)",
      detail:
        "One-off €149 engagement subject to an approved written quote (no subscription or automatic charge): full analysis of your catalogue up to 5,000 references, from a CSV export stripped of personal data.",
      bullets: [
        "Full catalogue analysis up to 5,000 references, 14 quality checks and health score",
        "Prioritised written report: the most important fixes first, with concrete actions",
        "30-minute follow-up and a second pass within 30 days, delivered within 3 working days",
        "No Shopify/TikTok Shop admin access, no automatic store changes and no guarantee of revenue or profit",
      ],
      cta: "Request the 149 € pilot offer",
    },
    cta: "Request a quote",
    note: "Free quote. No commitment before written approval.",
    pending: "The quote request will be available soon.",
    contactCta: "Email us",
    openInGmail: "Open in Gmail",
    openInWhatsApp: "Ask on WhatsApp",
    contactBody:
      "Hello,\n\nI would like a quote for a DAHKA service.\n\nService: \nTimeline: \nIndicative budget: \n\nThank you.",
    contactHelp:
      "If your mail app does not open, use Gmail or copy the message and send it to {email}.",
    copyOrder: "Copy the message",
    copiedOrder: "Message copied",
    back: "Back to the assistant",
    lead: {
      title: "Request a quote",
      intro: "Describe your need: we reply with a quote.",
      name: "Name",
      email: "Email",
      phone: "Phone / WhatsApp (optional)",
      phonePlaceholder: "e.g. +33 6 00 00 00 00 or +213 5 00 00 00 00",
      company: "Company or project (optional)",
      companyPlaceholder: "Company, store or activity name",
      offer: "Service",
      currency: "Preferred currency",
      timeline: "Target timeline",
      timelines: {
        flexible: "Flexible",
        urgent: "Urgent (within 7 days)",
        "2-4w": "2 to 4 weeks",
        "1-3m": "1 to 3 months",
      },
      message: "Your project",
      messagePlaceholder:
        "Context, goals, technical constraints or indicative budget (min. 10 characters)…",
      consent: "I agree to be contacted about this quote.",
      submit: "Send the request",
      prepareSubmit: "Prepare the summary",
      submitting: "Sending…",
      success: "Request sent. We will reply shortly.",
      successStored: "Request saved (reference {reference}). We will reply shortly.",
      referenceLabel: "Request reference",
      modeContext: "BOALEM AI source mode: {mode}",
      error: "Could not send. Try again or email us directly.",
      rateLimited:
        "Too many requests sent recently. Wait a few minutes or use the summary below.",
      invalid: "Check the required fields.",
      invalidDetail:
        "Provide a name (2+ characters), a valid email, a project description of at least 10 characters, and check the contact consent box.",
      failClosedNotice:
        "Automatic online submission is not enabled in this environment yet. No email is sent automatically: submit the form to build a structured summary ready to copy or send through the direct links.",
      preparedNotice:
        "Summary ready (no email was sent automatically). Copy it or use one of the direct links below to send it to us.",
      summaryTitle: "Your request summary",
      copySummary: "Copy summary",
      copiedSummary: "Summary copied",
      directTitle: "Direct contact",
      reset: "Edit request",
      close: "Close",
      privacy: "Your data is only used to process this quote request.",
    },
  },
  marketing: {
    nav: {
      pricing: "See pricing",
      tryFree: "Try for free",
      home: "Back to chat",
      guides: "Guides",
    },
    faqTitle: "Frequently asked questions",
    pages: {
      assistantDarija: {
        navLabel: "Darija",
        metaTitle: "AI assistant in Algerian Darija — DAHKA IA",
        metaDescription:
          "Ask questions in French or Algerian Darija. DAHKA IA replies in both languages, with a free plan and no credit card.",
        eyebrow: "DARIJA + FRENCH",
        title: "An AI assistant that understands Algerian Darija",
        intro:
          "DAHKA IA replies in your language — English, French, Algerian Darija, Spanish, Portuguese or Arabic — in the same conversation. Write the way you speak: no setup and no account needed to start.",
        notice: null,
        highlights: [
          "Replies in your language: French, Darija, English, Spanish, Portuguese",
          "5 messages per day on the free plan",
          "Up to 100 messages per day with Pro",
          "No commitment",
        ],
        sections: [
          {
            heading: "Who is DAHKA IA for?",
            body: "For people living in France, the Maghreb or elsewhere who want to ask a question in Darija without switching languages. The interface stays simple: one field, one reply, and the conversation continues.",
          },
          {
            heading: "What you can ask",
            body: "Rewrite a message, explain a word, draft a text, compare two options or get a quick answer to an everyday question. DAHKA IA is a conversational assistant, not a search engine.",
          },
          {
            heading: "What DAHKA IA does not do",
            body: "DAHKA IA does not generate images and does not browse the web. It answers in the language of your last message: English, French, Algerian Darija, Spanish, Portuguese or Arabic.",
          },
          {
            heading: "How much does it cost?",
            body: "The free plan gives 5 messages per day with no credit card. Pro raises the cap to 100 messages per day. Prices and the billing currency are shown on the pricing page.",
          },
        ],
        faq: [
          {
            question: "Does DAHKA IA really reply in Darija?",
            answer:
              "Yes. The model replies in the language of your message: English, French, Algerian Darija, Spanish, Portuguese or Arabic.",
          },
          {
            question: "Can I use DAHKA IA without an account?",
            answer: "Yes. The free plan requires neither an account nor a credit card.",
          },
          {
            question: "Is there a mobile app?",
            answer:
              "The interface is a web app that can be installed from the browser. No native app is published today.",
          },
          {
            question: "Are my conversations stored?",
            answer:
              "DAHKA does not create a conversation database. History stays in your browser and only the latest messages needed for context are sent to the AI engine.",
          },
          {
            question: "How do I manage my subscription?",
            answer:
              "With online payment, from the provider portal. With a manual license, the key expires on the stated date and is not renewed automatically.",
          },
        ],
        ctaLabel: "See pricing",
        ctaHref: "/pricing",
        ctaNote: "Free plan, no credit card.",
      },
      chatbotFrancais: {
        navLabel: "French",
        metaTitle: "French AI chatbot — DAHKA IA",
        metaDescription:
          "A French conversational assistant, simple and ready to use. Free plan without a credit card, Pro up to 100 messages per day.",
        eyebrow: "FRENCH ASSISTANT",
        title: "A French AI chatbot, ready to use",
        intro:
          "DAHKA IA replies in French in a clean interface. Ask a question, get an answer, keep the conversation going.",
        notice: null,
        highlights: [
          "Replies in your language",
          "No installation",
          "Free plan without a credit card",
          "Multi-device activation key with Pro",
        ],
        sections: [
          {
            heading: "Why a French chatbot?",
            body: "Because an answer in your own language is faster to read and correct. DAHKA IA is built for French speakers, with particular attention to Algerian Darija.",
          },
          {
            heading: "What you can ask",
            body: "Draft a message, rewrite a text, explain a concept, prepare a list or compare two options. The assistant stays conversational: it does not replace a professional.",
          },
          {
            heading: "Privacy and limits",
            body: "DAHKA does not require an account for the free plan and does not store your conversations in a database. Replies can contain errors: check important information.",
          },
          {
            heading: "Pricing",
            body: "The free plan gives 5 messages per day. Pro raises the cap to 100 messages per day and adds an activation key for your other devices. Prices are shown on the pricing page.",
          },
        ],
        faq: [
          {
            question: "Is DAHKA IA free?",
            answer: "The free plan gives 5 messages per day, with no credit card.",
          },
          {
            question: "How is it different from ChatGPT?",
            answer:
              "DAHKA IA is a French and Darija assistant focused on conversation. It does not generate images and does not browse the web.",
          },
          {
            question: "Can I use it on mobile?",
            answer:
              "Yes, the interface works in a mobile browser and can be installed as a web app.",
          },
          {
            question: "Does the chat reply in English?",
            answer:
              "Yes. Replies follow the language of your last message, English included.",
          },
          {
            question: "How do I upgrade to Pro?",
            answer:
              "From the pricing page, choose the monthly or yearly subscription. Online payment goes through the configured provider; a manual license can also be ordered.",
          },
        ],
        ctaLabel: "See pricing",
        ctaHref: "/pricing",
        ctaNote: "No commitment.",
      },
      chatbotEntreprise: {
        navLabel: "Business",
        metaTitle: "AI chatbot for small teams — DAHKA IA",
        metaDescription:
          "An AI assistant for small teams: Business plan, 500 messages per day, priority support. Contact sales for a guided rollout.",
        eyebrow: "TEAMS",
        title: "An AI assistant for your team",
        intro:
          "DAHKA IA can serve as a conversational entry point for a small team. The Business plan raises the cap and adds guided rollout support.",
        notice: null,
        highlights: [
          "Up to 500 messages per day with Business",
          "Guided rollout",
          "Priority support",
          "Billing and management through the provider",
        ],
        sections: [
          {
            heading: "What the Business plan covers",
            body: "The Business plan is designed for small teams: up to 500 messages per day, guided rollout and priority support. Exact terms are confirmed with the sales team.",
          },
          {
            heading: "What DAHKA IA does not sell yet",
            body: "DAHKA IA does not offer a public API, SSO or self-service seat management. These options should not be purchased before they are available.",
          },
          {
            heading: "Getting started",
            body: "Requests go through the Business form on the pricing page or by email. The team confirms scope, number of users and billing before opening access.",
          },
          {
            heading: "Support and billing",
            body: "Priority support is included in Business. Invoices and subscription management go through the configured payment provider, or through the DAHKA team for a manual license.",
          },
        ],
        faq: [
          {
            question: "How many users can I add?",
            answer:
              "The Business plan is listed for five seats in the price grid. Seat management is not self-service yet, so the sales team confirms access.",
          },
          {
            question: "Is there an API?",
            answer: "No. No public API is offered today.",
          },
          {
            question: "Do you offer SSO?",
            answer: "No. SSO is not available.",
          },
          {
            question: "How do I request a demo?",
            answer:
              "Use the Business form on the pricing page or write to the sales address shown there.",
          },
          {
            question: "Can I cancel?",
            answer:
              "Yes. Cancellation terms are confirmed during rollout and management goes through the payment provider.",
          },
        ],
        ctaLabel: "See the Business plan",
        ctaHref: "/pricing#business",
        ctaNote: "Reply within one business day.",
      },
      alternativeChatgpt: {
        navLabel: "ChatGPT alternative",
        metaTitle: "French and Darija alternative to ChatGPT — DAHKA IA",
        metaDescription:
          "DAHKA IA is a French and Darija assistant, not a ChatGPT clone. Compare use cases, limits and pricing before choosing.",
        eyebrow: "COMPARISON",
        title: "A French-speaking alternative to ChatGPT, not a clone",
        intro:
          "ChatGPT is a general-purpose assistant from OpenAI. DAHKA IA is a French and Darija conversational assistant with an explicit daily cap and a displayed price. The two tools serve different needs.",
        notice: null,
        highlights: [
          "Replies in your language, including French and Darija",
          "Explicit daily cap",
          "No image generation",
          "No web browsing",
        ],
        sections: [
          {
            heading: "What DAHKA IA does differently",
            body: "DAHKA IA focuses on multilingual conversation, including French and Algerian Darija. The daily cap is displayed, the price is displayed, and the interface stays deliberately simple.",
          },
          {
            heading: "What ChatGPT does and DAHKA IA does not",
            body: "ChatGPT offers multimodal features, image generation and web browsing depending on the plan. DAHKA IA does not offer these features. DAHKA IA is not affiliated with OpenAI.",
          },
          {
            heading: "When to choose DAHKA IA",
            body: "If you want a simple French and Darija assistant with a free plan, no credit card and a transparent cap.",
          },
          {
            heading: "When to choose ChatGPT",
            body: "If you need image generation, web browsing, English replies or a broader tool ecosystem.",
          },
        ],
        faq: [
          {
            question: "Is DAHKA IA as powerful as ChatGPT?",
            answer:
              "No. DAHKA IA is a specialised French and Darija assistant, not a general-purpose multimodal model. Capabilities differ.",
          },
          {
            question: "Can I import my ChatGPT conversations?",
            answer: "No. DAHKA IA does not offer conversation import.",
          },
          {
            question: "Does DAHKA IA generate images?",
            answer: "No.",
          },
          {
            question: "Does DAHKA IA browse the web?",
            answer:
              "No. The assistant replies from the configured conversational engine.",
          },
          {
            question: "Is DAHKA IA affiliated with OpenAI?",
            answer:
              "No. ChatGPT is an OpenAI product; DAHKA IA is an independent product.",
          },
        ],
        ctaLabel: "See pricing",
        ctaHref: "/pricing",
        ctaNote: "Free plan, no credit card.",
      },
    },
  },
};

const ar = mergeMessages(fr, {
  meta: {
    title: "مساعد DAHKA",
    description:
      "مساعد DAHKA للمحادثة: يجيب بلغتك — العربية والفرنسية والدارجة الجزائرية والإنجليزية والإسبانية والبرتغالية.",
  },
  brand: "DAHKA + AI",
  a11y: { skipToContent: "تخطَّ إلى المحتوى الرئيسي" },
  notFound: {
    title: "هذه الصفحة غير موجودة",
    body: "قد يكون الرابط قديمًا أو مكتوبًا بشكل خاطئ. بقية الموقع تعمل: ابدأ من الصفحة الرئيسية أو الأدوات المجانية أو الأسعار.",
    home: "العودة إلى الرئيسية",
    tools: "الأدوات المجانية",
    pricing: "عرض الأسعار",
  },
  locale: {
    label: "اللغة",
    fr: "الفرنسية",
    en: "الإنجليزية",
    es: "الإسبانية",
    pt: "البرتغالية",
    ar: "العربية",
    dz: "دارجة DZ",
  },
  hero: {
    eyebrow: "مساعد ذكي",
    title: "مساحتك مع DAHKA IA",
    subtitle: "اطرح سؤالك للبدء.",
    proCta: "الترقية إلى Pro",
  },
  chat: {
    label: "المحادثة",
    greeting:
      "مرحبًا! أنا DAHKA IA. أجيب بلغتك: العربية والفرنسية والدارجة والإنجليزية والإسبانية والبرتغالية. ماذا تريد أن تفعل؟",
    typing: "DAHKA IA يحضّر الرد…",
    dismiss: "إخفاء",
  },
  chatModes: {
    label: "أوضاع الأعمال BOALEM AI",
    quickPromptsLabel: "طلبات سريعة بنقرة واحدة",
    quoteCtaLabel: "اطلب عرض سعر جاهز",
    quoteCtaHint: "هل تحتاج إلى إعداد مخصص لنشاطك؟",
    items: {
      general: {
        label: "عام",
        badge: "افتراضي",
        description: "محادثة حرة بالفرنسية والدارجة الجزائرية لأسئلتك اليومية.",
        placeholder: "اكتب رسالتك…",
        prompts: [
          "اشرح لي ببساطة الفرق بين المؤسسة الفردية وشركة SASU في فرنسا.",
          "أعد صياغة هذه الرسالة لتكون مهذبة وواضحة ومهنية.",
          "ترجم لي هذه الجملة إلى الدارجة الجزائرية بشكل طبيعي.",
        ],
      },
      ecommerce: {
        label: "التجارة الإلكترونية",
        badge: "متجر",
        description:
          "بطاقات المنتجات وردود عملاء المتجر وواتساب والتوصيل والإرجاع بالفرنسية أو الدارجة الجزائرية.",
        placeholder: "اكتب تفاصيل المنتج أو سؤال العميل…",
        prompts: [
          "اكتب بطاقة منتج واضحة لحقيبة ظهر مقاومة للماء دون وعود غير مؤكدة.",
          "اكتب رد محترم بالدارجة الجزائرية لزبون يسقسي على التوصيل لولاية وهران والدفع عند الاستلام.",
          "حضّر رسالة متابعة مطمئنة لعميل تأخر طرده 48 ساعة.",
        ],
      },
      b2b_quote: {
        label: "عروض الأسعار وB2B",
        badge: "EUR/USD/DZD",
        description:
          "هيكلة عروض الأسعار والمراسلات المهنية B2B بعملات EUR وUSD وDZD الإرشادي.",
        placeholder: "الخدمة والنطاق والمهلة والعملة (EUR/USD/DZD)…",
        prompts: [
          "اكتب بريدًا مهنيًا لإرسال عرض سعر تدقيق تقني بقيمة 49 يورو مع تسليم خلال 5 أيام عمل.",
          "حضّر هيكلة عرض B2B بالدولار لأتمتة بسيطة مع توضيح النطاق والتسليمات والشروط.",
          "اكتب رسالة بريد احترافية لزبون في الجزائر فيها عرض سعر مرجعي بالدينار الجزائري مع توضيح أن الدفع الإلكتروني غير مفعّل.",
        ],
      },
      support: {
        label: "دعم العملاء",
        badge: "جاهز",
        description:
          "ردود هادئة ومنظمة في خطوات عملية دون طلب كلمات المرور أو بيانات البطاقة البنكية.",
        placeholder: "صف مشكلة العميل أو التذكرة…",
        prompts: [
          "أجب عميلاً لم يستلم بريد تأكيد الطلب في 4 خطوات واضحة.",
          "اكتب رد هادئ بالدارجة الجزائرية لزبون وصلو منتج ناقص وطلب التبديل ولا الاسترجاع.",
          "حضّر رسالة تصعيد للدعم التقني تطلب لقطة شاشة دون طلب كلمة المرور مطلقًا.",
        ],
      },
    },
  },
  form: { label: "رسالتك", placeholder: "اكتب رسالتك…", send: "إرسال" },
  footer: {
    pricing: "الأسعار",
    services: "الخدمات",
    products: "المنتجات",
    contact: "اتصل بنا",
    privacy: "الخصوصية",
    legal: "الإشعارات القانونية",
    terms: "شروط البيع",
    affiliate: "شفافية التسويق بالعمولة",
    guides: "الأدلة",
  },
  catalog: {
    eyebrow: "اختيار المنتجات",
    title: "منتجات Clic Dino",
    subtitle: "مجموعة منتجات محدّثة من كتالوج Clic Dino.",
    disclosure:
      "قد تكون بعض الروابط تابعة؛ قد تحصل DAHKA على عمولة دون تكلفة إضافية عليك.",
    empty: "لا يوجد أي منتج متاح حاليًا.",
    unavailable: "الكتالوج غير متاح مؤقتًا. حاول بعد قليل.",
    viewOffer: "عرض المنتج",
    outOfStock: "نفد المخزون",
    linkPending: "يجري تفعيل الرابط.",
    back: "العودة إلى المساعد",
  },
  services: {
    metaTitle: "خدمات DAHKA — مواقع وأتمتة وذكاء اصطناعي",
    metaDescription: "خدمات DAHKA: تدقيق تقني وأتمتة وموقع وصيانة.",
    eyebrow: "الخدمات",
    title: "أنجز مشروعك مع DAHKA",
    intro:
      "تقدم DAHKA خدمات رقمية تشمل التدقيق التقني والأتمتة وإنشاء المواقع والصيانة. تبدأ كل مهمة بعرض سعر معتمد.",
    notice:
      "الأسعار الابتدائية إرشادية. يحدد عرض السعر النطاق والمبلغ النهائي والضرائب المطبقة. لا يتم تحصيل أي دفع من هذه الصفحة.",
    fromLabel: "ابتداءً من",
    oneOff: "سعر ثابت",
    perMonth: "/ شهريًا",
    cta: "اطلب عرض سعر",
    note: "عرض السعر مجاني. لا يوجد التزام قبل الموافقة الكتابية.",
    pending: "سيصبح طلب عرض السعر متاحًا قريبًا.",
    contactCta: "راسلنا",
    openInGmail: "فتح في Gmail",
    openInWhatsApp: "اطلب عبر واتساب",
    copyOrder: "نسخ الرسالة",
    copiedOrder: "تم نسخ الرسالة",
    back: "العودة إلى المساعد",
    offers: {
      diagnostic: {
        name: "تدقيق تقني",
        detail: "تحليل موقع أو أداة أو عملية مع تقرير بالأولويات.",
      },
      "commerce-guardian": {
        name: "DAHKA Commerce Guardian — العرض التجريبي",
        detail:
          "تشخيص جودة كتالوج التجارة الإلكترونية من ملف CSV خالٍ من البيانات الشخصية، حتى 5 000 مرجع: 14 فحص جودة ودرجة صحة وتقرير مكتوب بالأولويات ومراجعة متابعة 30 دقيقة، دون صلاحية إدارة أو تعديل تلقائي.",
      },
      automation: {
        name: "أتمتة بسيطة",
        detail: "ربط الأدوات وإزالة أكثر المهام المتكررة كلفة.",
      },
      website: {
        name: "موقع تعريفي",
        detail: "موقع متجاوب مع الصفحات الأساسية والنشر والتسليم.",
      },
      maintenance: {
        name: "صيانة تقنية",
        detail: "متابعة شهرية تشمل التحديثات والنسخ الاحتياطية والمراقبة والإصلاحات.",
      },
    },
    guardianPilot: {
      eyebrow: "عرض تجريبي للتجارة الإلكترونية · دفعة واحدة",
      title: "DAHKA Commerce Guardian — تشخيص الكتالوج 149 €",
      detail:
        "خدمة لمرة واحدة بـ149 € بناءً على عرض سعر مكتوب ومعتمد (دون اشتراك أو خصم تلقائي): تحليل كامل لكتالوجك حتى 5 000 مرجع، من ملف CSV خالٍ من البيانات الشخصية.",
      bullets: [
        "تحليل كامل للكتالوج حتى 5 000 مرجع، 14 فحص جودة ودرجة صحة",
        "تقرير مكتوب بالأولويات: التصحيحات الأهم أولًا، مع إجراءات عملية",
        "مراجعة متابعة 30 دقيقة ومرور ثانٍ خلال 30 يومًا، والتسليم خلال 3 أيام عمل",
        "دون وصول إداري إلى Shopify أو TikTok Shop ودون أي تعديل تلقائي أو ضمان لرقم الأعمال أو الأرباح",
      ],
      cta: "اطلب العرض التجريبي 149 €",
    },
    lead: {
      title: "اطلب عرض سعر",
      intro: "اشرح حاجتك لنعود إليك بعرض سعر واضح.",
      name: "الاسم",
      email: "البريد الإلكتروني",
      phone: "الهاتف / واتساب (اختياري)",
      phonePlaceholder: "مثال: +213 5 00 00 00 00 أو +33 6 00 00 00 00",
      company: "الشركة أو المشروع (اختياري)",
      companyPlaceholder: "اسم الشركة أو المتجر أو النشاط",
      offer: "الخدمة",
      currency: "العملة المطلوبة",
      timeline: "المهلة المطلوبة",
      timelines: {
        flexible: "مرنة",
        urgent: "مستعجل (خلال 7 أيام)",
        "2-4w": "من أسبوعين إلى 4 أسابيع",
        "1-3m": "من شهر إلى 3 أشهر",
      },
      message: "تفاصيل مشروعك",
      messagePlaceholder:
        "السياق والأهداف والقيود التقنية أو الميزانية الإرشادية (10 أحرف على الأقل)…",
      consent: "أوافق على التواصل معي بخصوص عرض السعر هذا.",
      submit: "إرسال الطلب",
      prepareSubmit: "تجهيز الملخص",
      submitting: "جارٍ الإرسال…",
      success: "تم إرسال الطلب. سنرد عليك قريبًا.",
      successStored: "تم تسجيل الطلب (المرجع {reference}). سنرد عليك قريبًا.",
      referenceLabel: "مرجع الطلب",
      modeContext: "مصدر الطلب من BOALEM AI: {mode}",
      error: "تعذر الإرسال. حاول مجددًا أو راسلنا مباشرة.",
      rateLimited: "تم إرسال طلبات كثيرة مؤخرًا. انتظر بضع دقائق أو استخدم الملخص أدناه.",
      invalid: "تحقق من الحقول المطلوبة.",
      invalidDetail:
        "أدخل اسمًا (حرفين على الأقل) وبريدًا صحيحًا ووصفًا لا يقل عن 10 أحرف مع الموافقة على التواصل.",
      failClosedNotice:
        "الإرسال التلقائي عبر الإنترنت غير مفعّل بعد في هذه البيئة. لا يُرسل أي بريد تلقائيًا: أكمل النموذج لتوليد ملخص جاهز للنسخ أو الإرسال عبر الروابط المباشرة.",
      preparedNotice:
        "الملخص جاهز (لم يُرسل أي بريد تلقائيًا). انسخه أو استخدم أحد الروابط المباشرة أدناه لإرساله إلينا.",
      summaryTitle: "ملخص طلبك",
      copySummary: "نسخ الملخص",
      copiedSummary: "تم نسخ الملخص",
      directTitle: "إرسال مباشر",
      reset: "تعديل الطلب",
      close: "إغلاق",
      privacy: "تُستخدم بياناتك فقط لمعالجة طلب عرض السعر هذا.",
    },
  },
});
const dz = mergeMessages(fr, {
  meta: {
    title: "مساعد DAHKA",
    description:
      "مساعد DAHKA: يجاوبك بلغتك — العربية والفرنسية والدارجة والإنجليزية والإسبانية والبرتغالية.",
  },
  a11y: { skipToContent: "روح للمحتوى الرئيسي" },
  notFound: {
    title: "هاد الصفحة ماكانش",
    body: "يمكن الرابط قديم ولا مكتوب غلط. باقي الموقع يخدم: ابدا من الرئيسية، الأدوات المجانية ولا الأسعار.",
    home: "روح للرئيسية",
    tools: "الأدوات المجانية",
    pricing: "شوف الأسعار",
  },
  locale: {
    label: "اللغة",
    fr: "فرونسي",
    en: "إنجليزي",
    es: "إسباني",
    pt: "برتغالي",
    ar: "العربية",
    dz: "دارجة DZ",
  },
  hero: {
    eyebrow: "خدمة ذكية",
    title: "مساحتك مع DAHKA IA",
    subtitle: "واش حاب تسقسي؟ ابدا درك. كاين بزاف حلول.",
    proCta: "روح لـ Pro",
  },
  chat: {
    label: "الهدرة",
    greeting:
      "مرحبا بيك! أنا DAHKA IA. نجاوبك بالعربية وبالفرونسي وبالدارجة وبالإنجليزي وبالإسباني وبالبرتغالي. واش حاب تدير؟",
    typing: "DAHKA IA راه يوجّد الرد…",
    dismiss: "خبي",
  },
  chatModes: {
    label: "أوضاع الخدمة BOALEM AI",
    quickPromptsLabel: "أسئلة سريعة بنقرة وحدة",
    quoteCtaLabel: "اطلب عرض سعر جاهز",
    quoteCtaHint: "تحب نوجّدولك الخدمة كاملة لنشاطك؟",
    items: {
      general: {
        label: "عام",
        badge: "عادي",
        description:
          "هدرة حرة بالفرونسي وبالدارجة الجزائرية باش نعاونك في أسئلتك اليومية.",
        placeholder: "اكتب واش حاب تقول…",
        prompts: [
          "فهمني ببساطة الفرق بين micro-entreprise وSASU في فرنسا.",
          "عاود صيغ هاذ الرسالة باش تكون محترمة وواضحة ومهنية.",
          "ترجملي هاذ الجملة للدارجة الجزائرية بطريقة طبيعية.",
        ],
      },
      ecommerce: {
        label: "تجارة إلكترونية",
        badge: "بوتيك",
        description:
          "وصف المنتجات، ردود الزبائن في واتساب وShopify، التوصيل والروتور بالدارجة الجزائرية ولا الفرونسي.",
        placeholder: "اكتب المنتج ولا سؤال الزبون…",
        prompts: [
          "اكتب وصف منتج واضح لساك أدو ما يدخلش الماء بلا وعود زايدة.",
          "اكتب رد محترم بالدارجة الجزائرية لزبون يسقسي على التوصيل لولاية وهران والدفع عند الاستلام.",
          "وجّد رسالة مطمئنة لزبون تأخر الطرد تاعو بـ 48 ساعة.",
        ],
      },
      b2b_quote: {
        label: "عروض أسعار وB2B",
        badge: "EUR/USD/DZD",
        description: "عروض أسعار ورسائل خدمة B2B بعملات EUR وUSD ودينار جزائري مرجعي.",
        placeholder: "الخدمة، الوقت، والعملة (EUR/USD/DZD)…",
        prompts: [
          "اكتب إيميل مهني باش تبعث عرض سعر تدقيق تقني بـ 49 يورو مع تسليم في 5 أيام خدمة.",
          "وجّد خطة عرض B2B بالدولار لأتمتة بسيطة مع توضيح الخدمة والشروط.",
          "اكتب رسالة بريد احترافية لزبون في الجزائر فيها عرض سعر مرجعي بالدينار الجزائري مع توضيح أن الخلاص أونلاين ما راهوش مفعّل.",
        ],
      },
      support: {
        label: "دعم الزبائن",
        badge: "ساهل",
        description:
          "ردود هادئة ومنظمة في خطوات واضحة بلا ما تطلب كلمة السر ولا البطاقة البنكية.",
        placeholder: "احكيلي مشكل الزبون…",
        prompts: [
          "جاوب زبون ما لحقوش إيميل تأكيد الطلبية في 4 خطوات ساهلين.",
          "اكتب رد هادئ بالدارجة الجزائرية لزبون وصلو منتج ناقص وطلب التبديل ولا الاسترجاع.",
          "وجّد رسالة للدعم التقني تطلب صورة للشاشة بلا ما تطلب كلمة السر أبدًا.",
        ],
      },
    },
  },
  form: { label: "رسالتك", placeholder: "اكتب واش حاب تقول…", send: "ابعث" },
  footer: {
    pricing: "الأسعار",
    services: "الخدمات",
    products: "المنتجات",
    contact: "اتصل بينا",
    privacy: "الخصوصية",
    legal: "المعلومات القانونية",
    terms: "شروط البيع",
    affiliate: "شفافية الروابط",
    guides: "الأدلة",
  },
  catalog: {
    eyebrow: "اختيار المنتجات",
    title: "منتجات Clic Dino",
    subtitle: "منتجات مختارة ومحدّثة من كتالوج Clic Dino.",
    disclosure: "كاين روابط تابعة؛ DAHKA تقدر تتحصل على عمولة بلا تكلفة زايدة عليك.",
    empty: "ما كاين حتى منتج متاح درك.",
    unavailable: "الكتالوج ما راهوش متاح مؤقتًا. عاود حاول بعد شوية.",
    viewOffer: "شوف العرض",
    outOfStock: "ما كاش في الستوك",
    linkPending: "الرابط راه يتفعّل.",
    back: "ارجع للمساعد",
  },
  services: {
    metaTitle: "خدمات DAHKA — مواقع وأتمتة وذكاء اصطناعي",
    metaDescription: "خدمات DAHKA: تدقيق وتأمين وإصلاح تقني، أتمتة، مواقع وصيانة.",
    eyebrow: "الخدمات",
    title: "خلّي مشروعك على DAHKA",
    intro:
      "DAHKA تدير خدمات رقمية: تدقيق وتأمين وإصلاح تقني، أتمتة، موقع تعريفي وصيانة. كل خدمة تبدا بعرض سعر توافق عليه.",
    notice:
      "الأسعار اللي تبان غير مرجعية. عرض السعر يحدد الخدمة والمبلغ والضرائب. ما كاين حتى خلاص من هاذ الصفحة. الأسعار بالدينار الجزائري (دينار جزائري) غير مرجعية، والخدمة تبدا بعرض سعر.",
    fromLabel: "ابتداءً من",
    oneOff: "سعر الخدمة",
    perMonth: "/ الشهر",
    cta: "اطلب عرض سعر",
    note: "عرض السعر مجاني. ما كاين حتى التزام قبل الموافقة المكتوبة.",
    pending: "طلب عرض السعر يولي متاح قريب.",
    contactCta: "اكتب لينا",
    openInGmail: "حل Gmail",
    openInWhatsApp: "اطلب في واتساب",
    copyOrder: "انسخ الرسالة",
    copiedOrder: "تنسخت الرسالة",
    back: "ارجع للمساعد",
    offers: {
      diagnostic: {
        name: "تدقيق تقني",
        detail: "تحليل موقع ولا أداة ولا خدمة مع تقرير بالأولويات.",
      },
      "commerce-guardian": {
        name: "DAHKA Commerce Guardian — العرض التجريبي",
        detail:
          "تدقيق جودة كاتالوغ البوتيك من ملف CSV بلا معطيات شخصية، حتى 5 000 مرجع: 14 فحص جودة ودرجة صحة وتقرير مكتوب بالأولويات ومتابعة 30 دقيقة، بلا دخول لحساب البوتيك وبلا تبديل تلقائي.",
      },
      automation: {
        name: "أتمتة بسيطة",
        detail: "ربط الأدوات ونحّيو المهام اللي تعاود بزاف.",
      },
      website: {
        name: "موقع تعريفي",
        detail: "موقع يخدم مليح في الهاتف، الصفحات الأساسية، النشر والتسليم.",
      },
      maintenance: {
        name: "صيانة تقنية",
        detail: "خدمة شهرية: تحديثات، نسخ احتياطية، مراقبة وتصليحات.",
      },
    },
    guardianPilot: {
      eyebrow: "عرض تجريبي للبوتيك · دفعة وحدة",
      title: "DAHKA Commerce Guardian — تدقيق الكاتالوغ 149 €",
      detail:
        "خدمة مرة وحدة بـ149 € بعرض سعر مكتوب وموافق عليه (بلا اشتراك وبلا خلاص تلقائي): تحليل كامل للكاتالوغ حتى 5 000 مرجع، من ملف CSV بلا معطيات شخصية.",
      bullets: [
        "تحليل كامل للكاتالوغ حتى 5 000 مرجع، 14 فحص جودة ودرجة صحة",
        "تقرير مكتوب بالأولويات: التصحيحات الأهم أولًا، مع خطوات عملية",
        "متابعة 30 دقيقة ومرور ثانٍ خلال 30 يوم، والتسليم في 3 أيام خدمة",
        "بلا دخول لإدارة Shopify ولا TikTok Shop وبلا حتى تبديل تلقائي ولا وعد مضمون بالمداخيل ولا الربح",
      ],
      cta: "اطلب العرض التجريبي 149 €",
    },
    lead: {
      title: "اطلب عرض سعر",
      intro: "احكيلنا واش تحتاج ونرجعولك بعرض سعر واضح.",
      name: "الاسم",
      email: "الإيميل",
      phone: "التليفون / واتساب (اختياري)",
      phonePlaceholder: "مثال: +213 5 00 00 00 00 ولا +33 6 00 00 00 00",
      company: "الشركة ولا المشروع (اختياري)",
      companyPlaceholder: "اسم الشركة ولا البوتيك",
      offer: "الخدمة",
      currency: "العملة المطلوبة",
      timeline: "الوقت المطلوب",
      timelines: {
        flexible: "مرن",
        urgent: "مستعجل (في 7 أيام)",
        "2-4w": "من أسبوعين لـ 4 أسابيع",
        "1-3m": "من شهر لـ 3 أشهر",
      },
      message: "تفاصيل المشروع",
      messagePlaceholder:
        "واش حاب تدير، الوقت ولا الميزانية المرجعية (على الأقل 10 حروف)…",
      consent: "موافق تتواصلو معايا على هاذ عرض السعر.",
      submit: "ابعث الطلب",
      prepareSubmit: "وجّد الملخص",
      submitting: "راه يتبعث…",
      success: "الطلب تبعث. نجاوبوك قريب.",
      successStored: "الطلب تسجّل (المرجع {reference}). نجاوبوك قريب.",
      referenceLabel: "مرجع الطلب",
      modeContext: "جاي من BOALEM AI: {mode}",
      error: "ما قدرناش نبعثو درك. عاود حاول ولا اكتب لينا مباشرة.",
      rateLimited: "تبعثو بزاف طلبات درك. استنا شوية ولا استعمل الملخص لتحت.",
      invalid: "تحقق من الخانات المطلوبة.",
      invalidDetail:
        "عمّر الاسم (حرفين على الأقل)، إيميل صحيح، وصف فيه 10 حروف على الأقل، وعلّم خانة الموافقة.",
      failClosedNotice:
        "الإرسال التلقائي أونلاين ما راهوش مفعّل درك. ما يتبعث حتى إيميل وحدو: عمّر الفورميلار باش يوجّدلك ملخص واجد تنسخو ولا تبعثو مباشرة.",
      preparedNotice:
        "الملخص راه واجد (ما تبعث حتى إيميل تلقائيًا). انسخو ولا استعمل الروابط المباشرة لتحت باش تبعثوهولنا.",
      summaryTitle: "ملخص الطلب تاعك",
      copySummary: "انسخ الملخص",
      copiedSummary: "تنسخ الملخص",
      directTitle: "إرسال مباشر",
      reset: "عدّل الطلب",
      close: "غلق",
      privacy: "المعلومات تاعك نستعملوها غير باش نعالجو هاذ الطلب.",
    },
  },
});

const es = mergeMessages(fr, esOverride);
const pt = mergeMessages(fr, ptOverride);

export const MESSAGES = Object.freeze({ fr, en, es, pt, ar, dz });

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function mergeMessages(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = key in base ? mergeMessages(base[key], value) : value;
  }
  return merged;
}

export function getMessages(locale) {
  const normalized = normalizeLocale(locale);
  if (normalized === DEFAULT_LOCALE) return MESSAGES[DEFAULT_LOCALE];
  return mergeMessages(MESSAGES[DEFAULT_LOCALE], MESSAGES[normalized]);
}

export function flattenKeys(messages, prefix = "") {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) return flattenKeys(value, path);
    return [path];
  });
}
