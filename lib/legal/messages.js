import { normalizeLegalLocale } from "./locale.js";

function providerLabel(provider) {
  return provider === "polar" ? "Polar" : "Stripe";
}

function formatText(template, values = {}) {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value ?? "")),
    template
  );
}

const LEGAL_MESSAGES = Object.freeze({
  fr: Object.freeze({
    layout: Object.freeze({
      pill: "Informations légales",
      localeLabel: "Langue",
      navLabel: "Navigation des informations légales",
      mentions: "Mentions légales (LCEN)",
      cgv: "CGV / CGU",
      privacy: "Confidentialité (RGPD)",
      contact: "Contact",
      affiliate: "Transparence affiliation",
      pricing: "Tarifs",
      updatedPrefix: "Dernière mise à jour :",
    }),
    mentions: Object.freeze({
      title: "Mentions légales",
      intro:
        "Informations publiées conformément à l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN).",
      publisherHeading: "1. Éditeur du site",
      siretLabel: "SIRET :",
      vatLabel: "Numéro de TVA intracommunautaire :",
      contactLabel: "Contact :",
      directorHeading: "2. Directeur de la publication",
      hostHeading: "3. Hébergeur",
      serviceHeading: "4. Objet du service",
      serviceBody:
        "Le site met à disposition un assistant conversationnel fondé sur l'intelligence artificielle (DAHKA IA / BOALEM AI), accessible en français, anglais, arabe et darija algérienne. Les réponses sont générées automatiquement, peuvent contenir des inexactitudes et ne constituent ni un conseil médical, ni un conseil juridique, ni un conseil financier.",
      ipHeading: "5. Propriété intellectuelle",
      ipBody:
        "L'ensemble des éléments du site (textes, interface, marques, logos, code source et bases de données) est protégé par le droit de la propriété intellectuelle. Toute reproduction ou représentation, totale ou partielle, sans autorisation écrite préalable est interdite.",
      privacyHeading: "6. Données personnelles",
      privacyPrefix: "Les traitements de données personnelles (RGPD) sont détaillés dans la ",
      privacyLink: "politique de confidentialité",
      privacySuffix: ".",
      mediatorLabel: "Médiateur de la consommation :",
      disputesHeading: "7. Droit applicable et médiation de la consommation",
      disputesFrance:
        "Le présent site est soumis au droit français. En cas de litige, une solution amiable est recherchée en priorité. Le consommateur peut saisir le médiateur de la consommation compétent dans les conditions prévues par le Code de la consommation ; ses coordonnées doivent être communiquées par le professionnel avant la conclusion du contrat.",
      disputesOther:
        "Le présent site est soumis au droit de {country}. En cas de litige, une solution amiable est recherchée en priorité et le consommateur résidant dans l'Union européenne conserve le bénéfice des dispositions impératives applicables et du recours à la médiation de la consommation.",
    }),
    cgv: Object.freeze({
      title: "Conditions générales de vente et d'utilisation (CGV / CGU)",
      s1Title: "1. Objet et champ d'application",
      s1Body:
        "Les présentes conditions générales de vente et d'utilisation (CGV/CGU) régissent l'accès et la souscription aux services numériques DAHKA IA / BOALEM AI édités par {name} (« l'éditeur »). Toute utilisation du service ou souscription d'un abonnement implique l'acceptation préalable, expresse et sans réserve des présentes conditions.",
      s2Title: "2. Description du service",
      s2Body:
        "Le service propose un assistant conversationnel par intelligence artificielle ainsi que des outils et services professionnels associés. Les réponses générées sont automatisées, peuvent comporter des erreurs et ne remplacent pas un avis médical, juridique, fiscal ou financier. L'utilisateur demeure seul responsable de l'usage qu'il en fait.",
      s3Title: "3. Offres et tarification multi-devises (EUR / USD / DZD)",
      s3Body:
        "Le service propose une offre gratuite avec quota quotidien, des abonnements Pro (mensuel ou annuel) ainsi que des offres Business, Entreprise et services d'audit/réparation sur devis. Les tarifs sont consultables sur la page ",
      s3Link: "Tarifs",
      s3Suffix:
        " dans plusieurs devises internationales, dont l'euro (EUR), le dollar américain (USD) et le dinar algérien (DZD). Le montant exact, la devise effectivement facturée (EUR par défaut si aucun tarif local n'est activé chez le prestataire) et les taxes applicables sont toujours affichés avant validation finale du paiement.",
      s4Title: "4. Commande, paiement sécurisé et facturation",
      s4Stripe:
        "Les paiements en ligne sont traités par Stripe, prestataire de services de paiement sécurisé. L'éditeur ne reçoit ni ne stocke les numéros de carte bancaire. Les taxes applicables (dont la TVA selon le pays de facturation et le statut professionnel renseigné) et les factures sont gérées via le parcours de paiement et le portail client Stripe.",
      s4Polar:
        "Les paiements en ligne sont traités par Polar, agissant en qualité de marchand de référence (Merchant of Record). Polar encaisse le paiement, calcule les taxes applicables et émet la facture. L'éditeur ne reçoit ni ne stocke les numéros de carte bancaire.",
      s4Disabled:
        "À la date de consultation, le paiement en ligne est désactivé sur le site. Aucune carte bancaire n'est collectée depuis ce parcours ; toute commande manuelle éventuelle fait l'objet d'instructions et d'une confirmation écrite séparées.",
      s5Title: "5. Durée, reconduction et résiliation",
      s5Body:
        "L'abonnement est souscrit pour la périodicité choisie (mensuelle ou annuelle) et se reconduit tacitement à chaque échéance, sauf résiliation préalable. La résiliation s'effectue à tout moment depuis le portail client du prestataire de paiement ({provider}) et prend effet à la fin de la période en cours. Sauf disposition légale impérative contraire, toute période entamée reste due.",
      s5Disabled:
        "Le paiement en ligne et le portail client du prestataire sont actuellement désactivés. Tout accès éventuellement accordé manuellement est soumis à la durée et aux conditions confirmées par écrit lors de la commande.",
      s6Title: "6. Droit de rétractation et renonciation expresse (Article L221-28)",
      s6Body:
        "Conformément aux articles L221-18 et suivants du Code de la consommation, le consommateur résidant dans l'Union européenne dispose d'un délai de 14 jours à compter de la conclusion du contrat pour exercer son droit de rétractation. Toutefois, conformément à l'article L221-28 (1° et 13°) du Code de la consommation, l'accès immédiat au service et au contenu numérique avant l'expiration du délai de 14 jours nécessite l'accord préalable exprès du consommateur et sa renonciation expresse à son droit de rétractation, recueillis par case à cocher obligatoire non pré-cochée lors du checkout et horodatés dans les métadonnées de commande. Pour toute demande recevable de rétractation, écrivez à ",
      s6Suffix: ".",
      s7Title: "7. Conditions d'utilisation (CGU) et usage raisonnable",
      s7Body:
        "Chaque offre est soumise à des quotas quotidiens et à un usage raisonnable afin de garantir la stabilité du service. Sont strictement interdits : le contournement des quotas, l'automatisation massive non autorisée, la revente d'accès sans accord écrit, l'extraction abusive de données ou tout usage illicite. Tout manquement grave peut entraîner la suspension immédiate de l'accès.",
      s8Title: "8. Disponibilité et maintenance",
      s8Body:
        "L'éditeur met en œuvre des moyens raisonnables pour maintenir le service accessible. Des interruptions ponctuelles peuvent intervenir pour maintenance, mise à jour de sécurité ou incident chez un hébergeur ou prestataire tiers. L'offre gratuite ne comporte aucune garantie de disponibilité.",
      s9Title: "9. Responsabilité",
      s9Body:
        "L'éditeur n'est pas responsable des décisions prises à partir des réponses générées automatiquement. Dans les limites autorisées par la loi applicable, et sans préjudice des droits impératifs des consommateurs, la responsabilité totale de l'éditeur au titre d'un abonnement payant est plafonnée aux sommes effectivement payées au cours des douze (12) derniers mois.",
      s10Title: "10. Propriété intellectuelle",
      s10Body:
        "L'abonnement confère un droit d'utilisation personnel, non exclusif et non cessible de l'interface. L'application, son code, sa documentation et ses marques restent la propriété exclusive de l'éditeur.",
      s11Title: "11. Données personnelles",
      s11Prefix: "Les modalités de traitement et vos droits RGPD figurent dans la ",
      s11Link: "politique de confidentialité",
      s11Suffix: ".",
      mediatorLabel: "Médiateur de la consommation :",
      s12Title: "12. Réclamations, médiation et droit applicable",
      s12Prefix: "Toute réclamation préalable peut être envoyée à ",
      s12Middle:
        ". Le client consommateur peut recourir gratuitement à un médiateur de la consommation (art. L612-1 du Code de la consommation). Les présentes CGV/CGU sont régies par le droit ",
      s12France: "français",
      s12Other: "de {country}",
      s12Suffix:
        ", sous réserve des dispositions impératives plus protectrices du pays de résidence du consommateur au sein de l'UE.",
    }),
    privacy: Object.freeze({
      title: "Politique de confidentialité (RGPD)",
      intro:
        "La présente politique décrit les traitements de données à caractère personnel effectués conformément au Règlement (UE) 2016/679 (RGPD) et à la loi française « Informatique et Libertés ».",
      controllerHeading: "1. Responsable du traitement",
      controllerContact: "Contact RGPD :",
      dataHeading: "2. Données traitées, finalités et bases légales",
      colData: "Catégorie de données",
      colPurpose: "Finalité",
      colBasis: "Base légale (art. 6 RGPD)",
      rows: Object.freeze([
        Object.freeze({
          data: "Messages transmis à l'assistant IA",
          purpose: "Générer la réponse demandée",
          basis: "Exécution du contrat (art. 6.1.b)",
        }),
        Object.freeze({
          data: "Adresse IP et journaux techniques",
          purpose: "Sécurité, lutte contre les abus et limitation de débit",
          basis: "Intérêt légitime (art. 6.1.f)",
        }),
        Object.freeze({
          data: "Cookies fonctionnels (quota, accès Pro, langue, devise, attribution)",
          purpose: "Maintenir la session, les préférences d'affichage et le quota",
          basis: "Exécution du contrat / intérêt légitime",
        }),
        Object.freeze({
          data: "Identifiants de facturation et preuve de consentement L221-28",
          purpose: "Gérer l'abonnement, la facturation et la preuve de renonciation au droit de rétractation",
          basis: "Exécution du contrat (art. 6.1.b) et obligation légale (art. 6.1.c)",
        }),
      ]),
      noCardNote:
        "Aucune donnée de carte bancaire n'est reçue ni stockée par l'éditeur : le paiement est intégralement traité par {provider}.",
      noCardNoteDisabled:
        "Le paiement en ligne est actuellement désactivé. Aucune donnée de carte bancaire n'est collectée par ce site.",
      processorsHeading: "3. Destinataires et sous-traitants",
      processors: Object.freeze({
        vercel: "Vercel Inc. — hébergement de l'application web et des routes serveur.",
        cloudflare: "Cloudflare, Inc. — inférence du modèle IA, passerelle edge et limitation de débit.",
        stripe: "Stripe — traitement sécurisé des paiements, TVA et portail de facturation.",
        polar: "Polar — marchand de référence (Merchant of Record), encaissement et facturation.",
        upstash: "Upstash — compteurs de quotas côté serveur, lorsqu'il est configuré.",
        postgres: "Base PostgreSQL managée (ex. Neon) — persistance des comptes et événements de facturation, lorsque activée.",
      }),
      processorsFooter:
        "Chaque sous-traitant agit sur instruction documentée et présente des garanties contractuelles conformes au RGPD.",
      transfersHeading: "4. Transferts hors Union européenne",
      transfersBody:
        "Certains prestataires techniques étant établis aux États-Unis, tout transfert hors EEE est encadré par des clauses contractuelles types (CCT) de la Commission européenne ou un mécanisme d'adéquation reconnu.",
      retentionHeading: "5. Durées de conservation",
      retentionItems: Object.freeze([
        "Messages du chat public : traités à la volée pour produire la réponse et non conservés dans une base d'historique applicative.",
        "Journaux techniques et compteurs de quota : conservés uniquement pour la durée nécessaire à la sécurité, au diagnostic et à la réinitialisation quotidienne (UTC).",
        "Données de facturation et justificatifs comptables : conservés pendant la relation contractuelle puis 10 ans conformément aux obligations comptables françaises.",
        "Preuves de consentement CGV/L221-28 : conservées dans les métadonnées de commande pendant la durée légale de prescription applicable.",
      ]),
      cookiesHeading: "6. Cookies",
      cookiesBody:
        "Le site utilise exclusivement des cookies fonctionnels strictement nécessaires au service et aux préférences utilisateur (langue, devise, quota, accès Pro, attribution première partie). Aucun traceur publicitaire tiers ni profilage comportemental n'est déposé.",
      rightsHeading: "7. Vos droits",
      rightsPrefix:
        "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition, de portabilité ainsi que du droit de définir des directives relatives au sort de vos données après votre décès. Pour exercer vos droits, écrivez à ",
      rightsSuffix:
        ". Une réponse est fournie dans le délai légal d'un mois. Vous pouvez également introduire une réclamation auprès de la CNIL (www.cnil.fr) ou de votre autorité européenne de contrôle.",
      moreHeading: "8. Documents liés",
      morePrefix: "Consultez également les ",
      moreCgv: "CGV / CGU",
      moreMiddle: " et les ",
      moreMentions: "mentions légales",
      moreSuffix: ".",
    }),
    contact: Object.freeze({
      title: "Contact",
      introPrefix:
        "Pour toute question relative au service, à une facture, à l'exercice du droit de rétractation ou à vos données personnelles (RGPD), écrivez à ",
      introSuffix: ".",
      supportHeading: "Support & demandes légales",
      supportBody:
        "Précisez l'objet de votre demande (support technique, facturation, rétractation, demande RGPD) ainsi que l'adresse e-mail utilisée lors de votre commande. Ne transmettez jamais de mot de passe ni de numéro de carte bancaire par e-mail.",
      billingHeading: "Abonnement et facturation",
      billingBody:
        "La gestion de l'abonnement, la résiliation et le téléchargement des factures s'effectuent depuis le portail client {provider} accessible depuis la page Tarifs (« Mon accès »).",
      billingDisabledBody:
        "Le paiement en ligne est actuellement désactivé. Pour toute question sur une demande manuelle ou une facture existante, contactez l'adresse e-mail indiquée ci-dessus.",
      linksHeading: "Informations légales",
      linksPrefix: "Consultez les ",
      mentions: "mentions légales",
      cgv: "CGV / CGU",
      privacy: "politique de confidentialité",
      linksAnd: " et la ",
      linksSuffix: ".",
    }),
  }),

  en: Object.freeze({
    layout: Object.freeze({
      pill: "Legal information",
      localeLabel: "Language",
      navLabel: "Legal information navigation",
      mentions: "Legal notice (LCEN)",
      cgv: "Terms of Sale & Use",
      privacy: "Privacy Policy (GDPR)",
      contact: "Contact",
      affiliate: "Affiliate disclosure",
      pricing: "Pricing",
      updatedPrefix: "Last updated:",
    }),
    mentions: Object.freeze({
      title: "Legal notice",
      intro:
        "Mandatory publisher information provided under Article 6 of French Law No. 2004-575 of 21 June 2004 on Confidence in the Digital Economy (LCEN).",
      publisherHeading: "1. Publisher",
      siretLabel: "SIRET:",
      vatLabel: "EU VAT number:",
      contactLabel: "Contact:",
      directorHeading: "2. Publication Director",
      hostHeading: "3. Hosting Provider",
      serviceHeading: "4. Purpose of the Service",
      serviceBody:
        "This website provides an AI conversational assistant (DAHKA IA / BOALEM AI) supporting French, English, Arabic, and Algerian Darija. Replies are generated automatically, may contain inaccuracies, and do not constitute medical, legal, or financial advice.",
      ipHeading: "5. Intellectual Property",
      ipBody:
        "All elements of the website (texts, interface, trademarks, logos, source code, and databases) are protected by intellectual property law. Any reproduction or representation, in whole or in part, without prior written consent is prohibited.",
      privacyHeading: "6. Personal Data",
      privacyPrefix: "Personal data processing under the GDPR is described in the ",
      privacyLink: "privacy policy",
      privacySuffix: ".",
      mediatorLabel: "Consumer mediation entity:",
      disputesHeading: "7. Governing Law & Consumer Mediation",
      disputesFrance:
        "This website is governed by French law. In the event of a dispute, an amicable resolution is sought first. Consumers may refer an eligible dispute to the competent consumer alternative dispute resolution entity under applicable law; where required, the trader must provide that entity's contact details before the contract is concluded.",
      disputesOther:
        "This website is governed by the law of {country}. An amicable resolution is sought first, and EU consumers retain mandatory statutory protections and access to consumer mediation.",
    }),
    cgv: Object.freeze({
      title: "General Terms of Sale and Use (Terms)",
      s1Title: "1. Purpose and Scope",
      s1Body:
        "These General Terms of Sale and Use govern access to and subscriptions for DAHKA IA / BOALEM AI digital services published by {name} (“the publisher”). Using the service or subscribing implies full and prior acceptance of these terms.",
      s2Title: "2. Service Description",
      s2Body:
        "The service provides an AI conversational assistant and related professional tools. Generated responses are automated, may contain errors, and do not replace medical, legal, tax, or financial advice. Users remain solely responsible for how they use generated outputs.",
      s3Title: "3. Plans and Multi-Currency Pricing (EUR / USD / DZD)",
      s3Body:
        "The service offers a free tier with a daily quota, Pro subscriptions (monthly or yearly), and Business, Enterprise, and audit/repair services on quote. Prices are published on the ",
      s3Link: "Pricing",
      s3Suffix:
        " page across multiple international currencies including EUR, USD, and DZD. The exact charge amount, actual settlement currency (EUR by default when no local provider price is enabled), and applicable taxes are always displayed before final payment confirmation.",
      s4Title: "4. Order, Secure Payment and Invoicing",
      s4Stripe:
        "Online payments are processed by Stripe, a PCI-compliant payment processor. The publisher never receives or stores payment card numbers. Applicable taxes (including VAT based on billing country and tax ID) and invoices are handled through Stripe checkout and customer portal.",
      s4Polar:
        "Online payments are processed by Polar acting as Merchant of Record. Polar collects payment, calculates applicable taxes, and issues invoices. The publisher never receives or stores payment card numbers.",
      s4Disabled:
        "As of this page visit, online payment is disabled on this website. No payment card is collected through this flow; any manual order, if offered, requires separate instructions and written confirmation.",
      s5Title: "5. Term, Renewal and Cancellation",
      s5Body:
        "Subscriptions run for the selected billing cycle (monthly or yearly) and renew automatically unless cancelled beforehand. You can cancel anytime via the {provider} customer portal; cancellation takes effect at the end of the current paid period. Unless required by mandatory law, periods already started are not refunded pro rata.",
      s5Disabled:
        "Online billing and the payment-provider customer portal are currently disabled. Any manually granted access is subject to the term and conditions confirmed in writing at the time of order.",
      s6Title: "6. Right of Withdrawal & Express Waiver (Article L221-28)",
      s6Body:
        "Under Articles L221-18 et seq. of the French Consumer Code (EU Directive 2011/83/EU), EU consumers have a 14-day withdrawal period from contract conclusion. However, under Article L221-28 (1° and 13°), immediate supply of digital services/content before the 14-day period expires requires your prior express consent and express waiver of the right of withdrawal, collected via a mandatory unchecked checkbox at checkout and timestamped in order metadata. Eligible withdrawal requests may be sent to ",
      s6Suffix: ".",
      s7Title: "7. Terms of Use and Fair Usage",
      s7Body:
        "Each tier is subject to daily caps and fair usage to protect service reliability. Bypassing quotas, unauthorized automated scraping, reselling access without written permission, or unlawful use is strictly prohibited and may result in immediate suspension.",
      s8Title: "8. Availability and Maintenance",
      s8Body:
        "The publisher uses reasonable efforts to keep the service available. Temporary interruptions may occur for maintenance, security updates, or third-party provider incidents. The free tier includes no availability SLA.",
      s9Title: "9. Liability",
      s9Body:
        "The publisher is not liable for decisions made based on automated AI outputs. To the maximum extent permitted by law, and without limiting mandatory consumer rights, total liability for paid subscriptions is capped at the amounts paid over the preceding twelve (12) months.",
      s10Title: "10. Intellectual Property",
      s10Body:
        "A subscription grants a personal, non-exclusive, non-transferable license to use the service. The application, source code, documentation, and trademarks remain the exclusive property of the publisher.",
      s11Title: "11. Personal Data",
      s11Prefix: "Data processing details and your GDPR rights are set out in the ",
      s11Link: "privacy policy",
      s11Suffix: ".",
      mediatorLabel: "Consumer mediation entity:",
      s12Title: "12. Complaints, Mediation and Governing Law",
      s12Prefix: "Complaints should first be sent to ",
      s12Middle:
        ". EU/France consumers may use free consumer mediation (Art. L612-1 French Consumer Code). These terms are governed by the law of ",
      s12France: "France",
      s12Other: "{country}",
      s12Suffix:
        ", without prejudice to mandatory consumer protection rules of your EU country of residence.",
    }),
    privacy: Object.freeze({
      title: "Privacy Policy (GDPR)",
      intro:
        "This policy explains how personal data is processed in compliance with Regulation (EU) 2016/679 (GDPR) and the French Data Protection Act.",
      controllerHeading: "1. Data Controller",
      controllerContact: "GDPR Contact:",
      dataHeading: "2. Data Processed, Purposes and Legal Bases",
      colData: "Data category",
      colPurpose: "Purpose",
      colBasis: "Legal basis (GDPR Art. 6)",
      rows: Object.freeze([
        Object.freeze({
          data: "Messages sent to the AI assistant",
          purpose: "Generate the requested reply",
          basis: "Performance of a contract (Art. 6(1)(b))",
        }),
        Object.freeze({
          data: "IP address and technical logs",
          purpose: "Security, abuse prevention and rate limiting",
          basis: "Legitimate interest (Art. 6(1)(f))",
        }),
        Object.freeze({
          data: "Functional cookies (quota, Pro access, locale, currency, attribution)",
          purpose: "Maintain session, display preferences and usage caps",
          basis: "Contract performance / legitimate interest",
        }),
        Object.freeze({
          data: "Billing identifiers and Art. L221-28 consent proof",
          purpose: "Manage subscriptions, invoices and statutory withdrawal-waiver records",
          basis: "Contract performance (Art. 6(1)(b)) and legal obligation (Art. 6(1)(c))",
        }),
      ]),
      noCardNote:
        "Payment card numbers are never received or stored by the publisher: payments are handled exclusively by {provider}.",
      noCardNoteDisabled:
        "Online payment is currently disabled. This website does not collect payment card data.",
      processorsHeading: "3. Recipients and Sub-Processors",
      processors: Object.freeze({
        vercel: "Vercel Inc. — web application and server route hosting.",
        cloudflare: "Cloudflare, Inc. — AI model inference, edge gateway and rate limiting.",
        stripe: "Stripe — secure payment processing, VAT handling and billing portal.",
        polar: "Polar — Merchant of Record, payment processing and invoicing.",
        upstash: "Upstash — server-side quota counters when configured.",
        postgres: "Managed PostgreSQL (e.g. Neon) — durable account and billing records when enabled.",
      }),
      processorsFooter:
        "All sub-processors act under documented instructions with GDPR-compliant contractual safeguards.",
      transfersHeading: "4. Transfers Outside the European Union",
      transfersBody:
        "Some infrastructure providers are established in the United States. Any transfer outside the EEA relies on European Commission Standard Contractual Clauses (SCCs) or an applicable adequacy framework.",
      retentionHeading: "5. Retention Periods",
      retentionItems: Object.freeze([
        "Public chat messages: processed transiently to generate replies and not stored in an application history database.",
        "Technical logs and daily quota counters: retained only as long as required for security, diagnostics and daily UTC reset.",
        "Billing records and invoices: retained for the contract duration plus 10 years under French statutory accounting rules.",
        "Terms and Art. L221-28 consent proofs: stored in order metadata for the applicable statutory limitation period.",
      ]),
      cookiesHeading: "6. Cookies",
      cookiesBody:
        "This site uses strictly necessary functional and preference cookies only (locale, currency, quota, Pro entitlement, first-party attribution). No third-party advertising trackers are placed.",
      rightsHeading: "7. Your Rights",
      rightsPrefix:
        "You have the right to access, rectify, erase, restrict, object to processing, request data portability, and define post-mortem directives under French law. Contact ",
      rightsSuffix:
        " to exercise your rights. We respond within one month. You may also lodge a complaint with the CNIL (www.cnil.fr) or your EU supervisory authority.",
      moreHeading: "8. Related Documents",
      morePrefix: "See also our ",
      moreCgv: "Terms of Sale & Use",
      moreMiddle: " and ",
      moreMentions: "Legal notice",
      moreSuffix: ".",
    }),
    contact: Object.freeze({
      title: "Contact",
      introPrefix:
        "For any question regarding the service, an invoice, withdrawal rights, or your GDPR personal data rights, email ",
      introSuffix: ".",
      supportHeading: "Support & Legal Requests",
      supportBody:
        "Please state the subject of your request (technical support, billing, withdrawal, GDPR) and the email used during checkout. Never send passwords or payment card details by email.",
      billingHeading: "Subscription & Invoicing",
      billingBody:
        "Subscription management, cancellation, and invoice downloads are handled through the {provider} customer portal accessible from the Pricing page (“My access”).",
      billingDisabledBody:
        "Online payment is currently disabled. For questions about a manual order or an existing invoice, contact the email address shown above.",
      linksHeading: "Legal Information",
      linksPrefix: "Review our ",
      mentions: "legal notice",
      cgv: "terms of sale & use",
      privacy: "privacy policy",
      linksAnd: " and ",
      linksSuffix: ".",
    }),
  }),

  ar: Object.freeze({
    layout: Object.freeze({
      pill: "معلومات قانونية",
      localeLabel: "اللغة",
      navLabel: "التنقل في الصفحات القانونية",
      mentions: "البيانات القانونية (LCEN)",
      cgv: "شروط البيع والاستخدام",
      privacy: "سياسة الخصوصية (RGPD)",
      contact: "اتصل بنا",
      affiliate: "شفافية الإحالة",
      pricing: "الأسعار",
      updatedPrefix: "آخر تحديث:",
    }),
    mentions: Object.freeze({
      title: "البيانات القانونية",
      intro:
        "معلومات منشورة وفقًا للمادة 6 من القانون الفرنسي رقم 2004-575 المؤرخ في 21 يونيو 2004 للثقة في الاقتصاد الرقمي (LCEN).",
      publisherHeading: "1. ناشر الموقع",
      siretLabel: "رقم SIRET:",
      vatLabel: "رقم ضريبة القيمة المضافة الأوروبية:",
      contactLabel: "البريد الإلكتروني:",
      directorHeading: "2. مدير النشر",
      hostHeading: "3. مزود الاستضافة",
      serviceHeading: "4. موضوع الخدمة",
      serviceBody:
        "يوفر الموقع مساعدًا محادثيًا يعتمد على الذكاء الاصطناعي (DAHKA IA / BOALEM AI) بالفرنسية والإنجليزية والعربية والدارجة الجزائرية. تُولَّد الإجابات تلقائيًا وقد تحتوي على أخطاء، ولا تشكل استشارة طبية أو قانونية أو مالية.",
      ipHeading: "5. الملكية الفكرية",
      ipBody:
        "جميع عناصر الموقع (النصوص والواجهة والعلامات والشعارات والشيفرة البرمجية) محمية بحقوق الملكية الفكرية. يُحظر أي نسخ أو استنساخ كلي أو جزئي دون إذن كتابي مسبق.",
      privacyHeading: "6. البيانات الشخصية",
      privacyPrefix: "تُفصّل معالجة البيانات الشخصية وفق لائحة RGPD في ",
      privacyLink: "سياسة الخصوصية",
      privacySuffix: ".",
      mediatorLabel: "جهة الوساطة الاستهلاكية:",
      disputesHeading: "7. القانون الواجب التطبيق والوساطة الاستهلاكية",
      disputesFrance:
        "يخضع هذا الموقع للقانون الفرنسي. في حال نشوء نزاع، يُسعى أولًا إلى حل ودي. يمكن للمستهلك اللجوء إلى جهة الوساطة الاستهلاكية المختصة وفقًا للقانون المعمول به، ويجب على المهني تقديم بيانات الاتصال بها قبل إبرام العقد متى كان ذلك مطلوبًا.",
      disputesOther:
        "يخضع هذا الموقع لقانون {country}. يُسعى أولًا إلى حل ودي، ويحتفظ المستهلك المقيم في الاتحاد الأوروبي بحقوقه الإلزامية وحق اللجوء إلى الوساطة الاستهلاكية.",
    }),
    cgv: Object.freeze({
      title: "الشروط العامة للبيع والاستخدام (CGV / CGU)",
      s1Title: "1. الموضوع ونطاق التطبيق",
      s1Body:
        "تنظم هذه الشروط العامة للبيع والاستخدام الوصول والاشتراك في خدمات DAHKA IA / BOALEM AI الرقمية التي ينشرها {name} («الناشر»). يعني أي استخدام للخدمة أو اشتراك قبولًا مسبقًا وصريحًا بهذه الشروط.",
      s2Title: "2. وصف الخدمة",
      s2Body:
        "توفر الخدمة مساعدًا محادثيًا بالذكاء الاصطناعي وأدوات مهنية مرافقة. الردود تلقائية وقد تحتوي على أخطاء ولا تُغني عن استشارة طبية أو قانونية أو مالية، ويبقى المستخدم مسؤولًا عن استعمالها.",
      s3Title: "3. العروض والتسعير متعدد العملات (EUR / USD / DZD)",
      s3Body:
        "تشمل الخدمة خطة مجانية بحصة يومية، واشتراكات Pro شهرية وسنوية، وعروض Business والمؤسسات وخدمات التدقيق حسب العرض السعري. تُعرض الأسعار على صفحة ",
      s3Link: "الأسعار",
      s3Suffix:
        " بعدة عملات دولية منها اليورو (EUR) والدولار الأمريكي (USD) والدينار الجزائري (DZD). يُعرض المبلغ النهائي وعملة الفوترة الفعلية والضرائب قبل تأكيد الدفع.",
      s4Title: "4. الطلب والدفع الآمن والفوترة",
      s4Stripe:
        "تُعالج المدفوعات عبر الإنترنت بواسطة Stripe كمزود دفع آمن. لا يستقبل الناشر ولا يخزن أرقام البطاقات البنكية. تُدار الضرائب المطبقة والفواتير عبر صفحة الدفع وبوابة عملاء Stripe.",
      s4Polar:
        "تُعالج المدفوعات عبر الإنترنت بواسطة Polar بصفته التاجر المرجعي (Merchant of Record) الذي يتولى التحصيل والضرائب وإصدار الفواتير. لا يستقبل الناشر ولا يخزن أرقام البطاقات البنكية.",
      s4Disabled:
        "الدفع عبر الإنترنت معطّل حاليًا على هذا الموقع. لا يتم جمع بيانات البطاقات البنكية عبر هذا المسار؛ وأي طلب يدوي محتمل يتطلب تعليمات منفصلة وتأكيدًا كتابيًا.",
      s5Title: "5. المدة والتجديد والإلغاء",
      s5Body:
        "يُبرم الاشتراك للفترة المختارة (شهرية أو سنوية) ويتجدد تلقائيًا عند كل استحقاق ما لم يُلغَ مسبقًا. يمكن الإلغاء في أي وقت عبر بوابة عملاء {provider} ويسري في نهاية الفترة المدفوعة الحالية دون استرداد نسبي إلا بنص قانوني إلزامي.",
      s5Disabled:
        "الفوترة عبر الإنترنت وبوابة مزود الدفع معطلتان حاليًا. أي وصول يتم منحه يدويًا يخضع للمدة والشروط المؤكدة كتابيًا عند الطلب.",
      s6Title: "6. حق التراجع والتنازل الصريح (المادة L221-28)",
      s6Body:
        "وفقًا للمواد L221-18 وما يليها من قانون الاستهلاك الفرنسي، يتمتع المستهلك في الاتحاد الأوروبي بمهلة 14 يومًا للتراجع. غير أنه طبقًا للمادة L221-28 (البندان 1 و13)، يتطلب التفعيل الفوري للخدمة والمحتوى الرقمي قبل انتهاء مهلة 14 يومًا موافقتك الصريحة المسبقة وتنازلك الصريح عن حق التراجع عبر خانة اختيار إلزامية غير محددة مسبقًا عند الدفع وموثّقة بالتاريخ في بيانات الطلب. للطلبات المستوفية للشروط راسلنا على ",
      s6Suffix: ".",
      s7Title: "7. شروط الاستخدام والاستعمال المعقول",
      s7Body:
        "تخضع كل خطة لحصص يومية واستخدام معقول. يُحظر التحايل على الحصص أو الأتمتة المكثفة غير المصرح بها أو إعادة البيع دون إذن كتابي أو أي استخدام غير قانوني، وقد يؤدي ذلك إلى تعليق الوصول فورًا.",
      s8Title: "8. التوفر والصيانة",
      s8Body:
        "يبذل الناشر جهودًا معقولة للحفاظ على توفر الخدمة. قد تحدث انقطاعات مؤقتة للصيانة أو التحديثات الأمنية أو لأعطال لدى مزودين خارجيين. لا تتضمن الخطة المجانية ضمان توفر.",
      s9Title: "9. المسؤولية",
      s9Body:
        "لا يتحمل الناشر مسؤولية القرارات المتخذة بناءً على ردود الذكاء الاصطناعي. وفي الحدود المسموح بها قانونًا دون المساس بحقوق المستهلك الإلزامية، يقتصر سقف مسؤولية الناشر على المبالغ المدفوعة خلال الاثني عشر (12) شهرًا الأخيرة.",
      s10Title: "10. الملكية الفكرية",
      s10Body:
        "يمنح الاشتراك حق استخدام شخصي غير حصري وغير قابل للتحويل. تبقى المنصة والشيفرة والعلامات التجارية ملكًا حصريًا للناشر.",
      s11Title: "11. البيانات الشخصية",
      s11Prefix: "تُفصّل المعالجة وحقوقك بموجب RGPD في ",
      s11Link: "سياسة الخصوصية",
      s11Suffix: ".",
      mediatorLabel: "جهة الوساطة الاستهلاكية:",
      s12Title: "12. الشكاوى والوساطة والقانون الواجب التطبيق",
      s12Prefix: "تُرسل أي شكوى أولًا إلى ",
      s12Middle:
        ". يمكن للمستهلك اللجوء مجانًا إلى الوساطة الاستهلاكية (المادة L612-1). تخضع هذه الشروط لقانون ",
      s12France: "فرنسا",
      s12Other: "{country}",
      s12Suffix:
        "، مع حفظ القواعد الإلزامية الأكثر حماية في بلد إقامة المستهلك بالاتحاد الأوروبي.",
    }),
    privacy: Object.freeze({
      title: "سياسة الخصوصية (RGPD)",
      intro:
        "توضح هذه السياسة كيفية معالجة البيانات الشخصية وفق اللائحة الأوروبية لحماية البيانات (UE 2016/679 - RGPD) والقانون الفرنسي لحماية البيانات.",
      controllerHeading: "1. المسؤول عن المعالجة",
      controllerContact: "جهة اتصال RGPD:",
      dataHeading: "2. البيانات المعالجة والأغراض والأسس القانونية",
      colData: "فئة البيانات",
      colPurpose: "الغرض",
      colBasis: "الأساس القانوني (المادة 6 RGPD)",
      rows: Object.freeze([
        Object.freeze({
          data: "الرسائل المرسلة إلى المساعد الذكي",
          purpose: "توليد الرد المطلوب",
          basis: "تنفيذ العقد (المادة 6.1.ب)",
        }),
        Object.freeze({
          data: "عنوان IP والسجلات التقنية",
          purpose: "الأمن ومكافحة الإساءة وتحديد معدل الطلبات",
          basis: "المصلحة المشروعة (المادة 6.1.و)",
        }),
        Object.freeze({
          data: "ملفات تعريف الارتباط الوظيفية (الحصة، وصول Pro، اللغة، العملة)",
          purpose: "حفظ الجلسة وتفضيلات العرض والحصة اليومية",
          basis: "تنفيذ العقد / المصلحة المشروعة",
        }),
        Object.freeze({
          data: "معرّفات الفوترة وإثبات موافقة المادة L221-28",
          purpose: "إدارة الاشتراك والفواتير وإثبات التنازل عن حق التراجع",
          basis: "تنفيذ العقد والالتزام القانوني",
        }),
      ]),
      noCardNote:
        "لا يستقبل الناشر ولا يخزن أرقام البطاقات البنكية أبدًا؛ تتم المعالجة بالكامل عبر {provider}.",
      noCardNoteDisabled:
        "الدفع عبر الإنترنت معطّل حاليًا. لا يجمع هذا الموقع بيانات البطاقات البنكية.",
      processorsHeading: "3. المستلمون ومعالجو البيانات الفرعيون",
      processors: Object.freeze({
        vercel: "Vercel Inc. — استضافة تطبيق الويب وواجهات الخادم.",
        cloudflare: "Cloudflare, Inc. — تشغيل نموذج الذكاء الاصطناعي وتحديد معدل الطلبات.",
        stripe: "Stripe — معالجة المدفوعات الآمنة والضرائب وبوابة الفواتير.",
        polar: "Polar — التاجر المرجعي ومعالجة المدفوعات والفواتير.",
        upstash: "Upstash — عدادات الحصة اليومية على الخادم عند تفعيلها.",
        postgres: "قاعدة PostgreSQL مُدارة (مثل Neon) — حفظ الحسابات وأحداث الفوترة عند تفعيلها.",
      }),
      processorsFooter:
        "يعمل كل مزود وفق تعليمات موثّقة وبضمانات تعاقدية مطابقة للائحة RGPD.",
      transfersHeading: "4. نقل البيانات خارج الاتحاد الأوروبي",
      transfersBody:
        "يقع بعض المزودين التقنيين في الولايات المتحدة، ويخضع أي نقل خارج المنطقة الاقتصادية الأوروبية للبنود التعاقدية القياسية للمفوضية الأوروبية أو لآلية ملاءمة معتمدة.",
      retentionHeading: "5. مدد الاحتفاظ بالبيانات",
      retentionItems: Object.freeze([
        "رسائل المحادثة العامة: تُعالج آنيًا لإنتاج الرد ولا تُحفظ في قاعدة سجل محادثات.",
        "السجلات التقنية وعدادات الحصة: تُحفظ فقط للمدة اللازمة للأمن والتشخيص وإعادة الضبط اليومي (UTC).",
        "بيانات الفوترة والوثائق المحاسبية: تُحفظ طوال العلاقة التعاقدية ثم لمدة 10 سنوات وفق القانون المحاسبي الفرنسي.",
        "إثباتات الموافقة على CGV والمادة L221-28: تُحفظ في بيانات الطلب طوال مدة التقادم القانونية.",
      ]),
      cookiesHeading: "6. ملفات تعريف الارتباط (Cookies)",
      cookiesBody:
        "يستخدم الموقع حصريًا ملفات تعريف ارتباط وظيفية ضرورية للخدمة والتفضيلات (اللغة، العملة، الحصة، وصول Pro). لا تُستخدم أي أدوات تتبع إعلانية من أطراف ثالثة.",
      rightsHeading: "7. حقوقك",
      rightsPrefix:
        "يحق لك الوصول إلى بياناتك وتصحيحها ومحوها وتقييد معالجتها والاعتراض عليها وطلب نقلها. لممارسة حقوقك راسلنا على ",
      rightsSuffix:
        ". نرد خلال مهلة شهر واحد. كما يمكنك تقديم شكوى لدى هيئة CNIL (www.cnil.fr) أو جهة الرقابة الأوروبية المختصة.",
      moreHeading: "8. وثائق مرتبطة",
      morePrefix: "اطلع أيضًا على ",
      moreCgv: "شروط البيع والاستخدام",
      moreMiddle: " و",
      moreMentions: "البيانات القانونية",
      moreSuffix: ".",
    }),
    contact: Object.freeze({
      title: "اتصل بنا",
      introPrefix:
        "لأي سؤال حول الخدمة أو الفواتير أو حق التراجع أو بياناتك الشخصية (RGPD)، راسلنا على ",
      introSuffix: ".",
      supportHeading: "الدعم والطلبات القانونية",
      supportBody:
        "اذكر موضوع طلبك (دعم تقني، فوترة، تراجع، طلب RGPD) والبريد المستخدم عند الاشتراك. لا ترسل أبدًا كلمات مرور أو بيانات بطاقة بنكية عبر البريد.",
      billingHeading: "الاشتراك والفوترة",
      billingBody:
        "تُدار الاشتراكات والإلغاء وتحميل الفواتير من خلال بوابة عملاء {provider} المتاحة عبر صفحة الأسعار.",
      billingDisabledBody:
        "الدفع عبر الإنترنت معطّل حاليًا. للاستفسار عن طلب يدوي أو فاتورة موجودة، تواصل عبر البريد الإلكتروني الموضح أعلاه.",
      linksHeading: "المعلومات القانونية",
      linksPrefix: "اطلع على ",
      mentions: "البيانات القانونية",
      cgv: "شروط البيع والاستخدام",
      privacy: "سياسة الخصوصية",
      linksAnd: " و",
      linksSuffix: ".",
    }),
  }),

  dz: Object.freeze({
    layout: Object.freeze({
      pill: "معلومات قانونية",
      localeLabel: "اللغة",
      navLabel: "التنقل في الصفحات القانونية",
      mentions: "المعلومات القانونية (LCEN)",
      cgv: "شروط البيع والاستعمال",
      privacy: "سياسة الخصوصية (RGPD)",
      contact: "اتصل بنا",
      affiliate: "شفافية الإحالة",
      pricing: "الأسعار",
      updatedPrefix: "آخر تحديث:",
    }),
    mentions: Object.freeze({
      title: "المعلومات القانونية",
      intro:
        "هاد المعلومات منشورة حسب المادة 6 من القانون الفرنسي رقم 2004-575 تاع 21 جوان 2004 (LCEN).",
      publisherHeading: "1. ناشر الموقع",
      siretLabel: "رقم SIRET:",
      vatLabel: "رقم TVA الأوروبي:",
      contactLabel: "الإيميل تاع التواصل:",
      directorHeading: "2. مسؤول النشر",
      hostHeading: "3. المستضيف (Hébergeur)",
      serviceHeading: "4. واش يقدم الموقع",
      serviceBody:
        "الموقع يمد مساعد ذكي يخدم بالذكاء الاصطناعي (DAHKA IA / BOALEM AI) بالفرونسي، الإنجليزية، العربية والدارجة الجزائرية. الإجابات تخرج أوتوماتيك وتقدر يكون فيها أخطاء، وماشي نصيحة طبية ولا قانونية ولا مالية.",
      ipHeading: "5. الملكية الفكرية",
      ipBody:
        "كلش لي كاين في الموقع (النصوص، الواجهة، اللوغو، الكود) محمي بقانون الملكية الفكرية. ممنوع تنقل ولا تستعمل أي حاجة بلا موافقة مكتوبة قبل.",
      privacyHeading: "6. البيانات الشخصية",
      privacyPrefix: "التفاصيل تاع حماية بياناتك حسب RGPD تلقاهم في ",
      privacyLink: "سياسة الخصوصية",
      privacySuffix: ".",
      mediatorLabel: "وسيط الاستهلاك:",
      disputesHeading: "7. القانون والوساطة",
      disputesFrance:
        "هاد الموقع يخضع للقانون الفرنسي. إذا صرا أي مشكل، نحوسو على حل ودي هو اللول. المستهلك يقدر يلجأ لوسيط الاستهلاك المختص حسب القانون المعمول به، والمهني لازم يمدّلو معلومات الاتصال تاع هاد الوسيط قبل إبرام العقد وين يكون هذا مطلوب.",
      disputesOther:
        "هاد الموقع يخضع لقانون {country}. نحوسو دايما على حل ودي هو اللول مع احترام كامل حقوق المستهلك في الاتحاد الأوروبي.",
    }),
    cgv: Object.freeze({
      title: "شروط البيع والاستعمال (CGV / CGU)",
      s1Title: "1. الموضوع",
      s1Body:
        "هاد الشروط تنظم الاستعمال والاشتراك في خدمات DAHKA IA / BOALEM AI لي ينشرها {name} («الناشر»). كي تستعمل الخدمة ولا تشترك، راك توافق على هاد الشروط.",
      s2Title: "2. الخدمة",
      s2Body:
        "الخدمة تمدلك مساعد ذكاء اصطناعي وأدوات مهنية. الردود تخرج أوتوماتيك، تقدر تغلط، وما تعوضش طبيب ولا محامي ولا خبير مالي. المستعمل يبقى مسؤول على الاستعمال تاعو.",
      s3Title: "3. العروض والأسعار بعدة عملات (EUR / USD / DZD)",
      s3Body:
        "كاين عرض مجاني بحصة يومية، واشتراك Pro (شهري ولا سنوي)، وعروض Business والمؤسسات وخدمات حسب الدوفي. الأسعار كاملين في صفحة ",
      s3Link: "الأسعار",
      s3Suffix:
        " بعدة عملات دولية منها الأورو (EUR)، الدولار (USD) والدينار الجزائري (DZD). السومة النهائية والعملة لي تخلص بيها والضرائب يبانو واضحين قبل ما تأكد الخلاص.",
      s4Title: "4. الطلب والخلاص الآمن",
      s4Stripe:
        "الخلاص أونلاين يجوز عبر Stripe بطريقة آمنة. الناشر ما يستقبلش وما يخزنش أرقام لاكارت بنكية تاعك. الضرائب والفواتير يتسيّرو عبر Stripe وبوابة الزبون.",
      s4Polar:
        "الخلاص أونلاين يجوز عبر Polar كـ Merchant of Record لي يتكلف بالخلاص والضرائب والفواتير. الناشر ما يستقبلش وما يخزنش أرقام لاكارت بنكية تاعك.",
      s4Disabled:
        "الخلاص أونلاين راهو معطّل حاليًا في هاد الموقع. ما نجمعوش بيانات لاكارت بنكية عبر هاد المسار؛ وأي طلب يدوي محتمل يحتاج تعليمات وحدها وتأكيد كتابي.",
      s5Title: "5. المدة والتجديد والإلغاء",
      s5Body:
        "الاشتراك يمشي حسب المدة لي خيرتها (شهر ولا عام) ويتجدد أوتوماتيك إذا ما ألغيتوش قبل. تقدر تلغيه في أي وقت من بوابة {provider}، ويبقى يخدم حتى تكمل الفترة لي خلصتها.",
      s5Disabled:
        "الخلاص أونلاين وبوابة مزود الدفع راهي معطّلة حاليًا. أي دخول يتمنح يدويًا يخضع للمدة والشروط لي يتأكدوا كتابيًا وقت الطلب.",
      s6Title: "6. حق التراجع والتنازل الصريح (المادة L221-28)",
      s6Body:
        "حسب قانون الاستهلاك الفرنسي (المواد L221-18)، المستهلك في الاتحاد الأوروبي عندو 14 يوم تاع حق التراجع. بصح حسب المادة L221-28 (1° و13°)، الخدمة الرقمية لي تبدا دروك قبل ما تكمل 14 يوم تلزم موافقتك الصريحة وتنازلك الصريح على حق التراجع عبر خانة إجبارية ماشي معلمة وحدها وقت الخلاص ومسجلة بالتاريخ في الطلب. لأي طلب مقبول ابعثلنا على ",
      s6Suffix: ".",
      s7Title: "7. شروط الاستعمال المعقول",
      s7Body:
        "كل عرض عندو حصة يومية واستعمال معقول. ممنوع التحايل على الحصص، ولا الاستعمال الأوتوماتيكي المكثف بلا إذن، ولا إعادة البيع بلا موافقة مكتوبة، ولا أي استعمال غير قانوني.",
      s8Title: "8. توفر الخدمة والصيانة",
      s8Body:
        "الناشر يدير المجهود اللازم باش الخدمة تبقى خدامة، بصح يقدر يصرى توقف مؤقت للصيانة ولا التحديث ولا مشكل عند المستضيف. العرض المجاني ما فيهش ضمان توفر.",
      s9Title: "9. المسؤولية",
      s9Body:
        "الناشر ماشي مسؤول على القرارات لي تديها من ردود الذكاء الاصطناعي. وفي حدود القانون وبلا مساس بحقوق المستهلك، سقف المسؤولية للاشتراك المدفوع ما يفوتش السومة لي خلصتها في آخر 12 شهر.",
      s10Title: "10. الملكية الفكرية",
      s10Body:
        "الاشتراك يعطيك حق استعمال شخصي برك. التطبيق والكود والعلامة التجارية يبقاو ملك الناشر.",
      s11Title: "11. البيانات الشخصية",
      s11Prefix: "كلش لي يخص بياناتك وحقوقك في RGPD كاين في ",
      s11Link: "سياسة الخصوصية",
      s11Suffix: ".",
      mediatorLabel: "وسيط الاستهلاك:",
      s12Title: "12. الشكاوى والوساطة والقانون",
      s12Prefix: "أي شكوى ابعثها اللول لـ ",
      s12Middle:
        ". المستهلك يقدر يلجأ مجانا لوسيط الاستهلاك (المادة L612-1). هاد الشروط تخضع لقانون ",
      s12France: "فرنسا",
      s12Other: "{country}",
      s12Suffix: " مع احترام القوانين الإلزامية لحماية المستهلك في الاتحاد الأوروبي.",
    }),
    privacy: Object.freeze({
      title: "سياسة الخصوصية (RGPD)",
      intro:
        "هاد الصفحة تشرح كيفاش نخدمو ببياناتك الشخصية حسب القانون الأوروبي RGPD (UE 2016/679) والقانون الفرنسي لحماية البيانات.",
      controllerHeading: "1. المسؤول على البيانات",
      controllerContact: "إيميل RGPD:",
      dataHeading: "2. واش من بيانات نخدمو بيها وعلاش",
      colData: "نوع البيانات",
      colPurpose: "الهدف",
      colBasis: "الأساس القانوني (RGPD)",
      rows: Object.freeze([
        Object.freeze({
          data: "الرسائل لي تبعثها للمساعد الذكي",
          purpose: "باش يخرجلك الرد المطلوب",
          basis: "تنفيذ العقد (المادة 6.1.b)",
        }),
        Object.freeze({
          data: "عنوان IP والسجلات التقنية",
          purpose: "الحماية ومنع الإساءة وتحديد عدد الطلبات",
          basis: "المصلحة المشروعة (المادة 6.1.f)",
        }),
        Object.freeze({
          data: "كوكيز وظيفية (الحصة، وصول Pro، اللغة، العملة)",
          purpose: "حفظ الجلسة واللغة والعملة والحصة اليومية",
          basis: "تنفيذ العقد / المصلحة المشروعة",
        }),
        Object.freeze({
          data: "معرّفات الخلاص وإثبات موافقة المادة L221-28",
          purpose: "تسيير الاشتراك والفواتير وإثبات التنازل عن التراجع",
          basis: "تنفيذ العقد والواجب القانوني",
        }),
      ]),
      noCardNote:
        "الناشر ما يستقبلش وما يخزنش أبدًا أرقام لاكارت بنكية تاعك: الخلاص يجوز كامل عند {provider}.",
      noCardNoteDisabled:
        "الخلاص أونلاين راهو معطّل حاليًا. هاد الموقع ما يجمعش بيانات لاكارت بنكية.",
      processorsHeading: "3. المزودين التقنيين (Sous-traitants)",
      processors: Object.freeze({
        vercel: "Vercel Inc. — استضافة الموقع وواجهات السيرفر.",
        cloudflare: "Cloudflare, Inc. — تشغيل مودال الذكاء الاصطناعي والحماية.",
        stripe: "Stripe — الخلاص الآمن، الضرائب وبوابة الفواتير.",
        polar: "Polar — Merchant of Record، الخلاص والفواتير.",
        upstash: "Upstash — عدادات الحصة اليومية في السيرفر كي تكون مفعّلة.",
        postgres: "قاعدة PostgreSQL (مثل Neon) — حفظ الحسابات والفوترة كي تكون مفعّلة.",
      }),
      processorsFooter: "كل مزود يخدم بضمانات تعاقدية مطابقة لـ RGPD.",
      transfersHeading: "4. نقل البيانات خارج الاتحاد الأوروبي",
      transfersBody:
        "بعض المزودين كاينين في أمريكا، وأي نقل خارج المنطقة الاقتصادية الأوروبية مؤطر بالبنود القياسية للاتحاد الأوروبي (CCT).",
      retentionHeading: "5. شحال نبقاو حافظين البيانات",
      retentionItems: Object.freeze([
        "رسائل الشات العام: تخدم في وقتها باش تخرج الإجابة وما تتحفظش في قاعدة تاريخ محادثات.",
        "السجلات التقنية وعدادات الحصة: غير للمدة اللازمة للأمن والتشخيص وتصفر يوميا (UTC).",
        "الفواتير والبيانات المحاسبية: طوال الاشتراك وزيد 10 سنين حسب القانون المحاسبي الفرنسي.",
        "إثبات موافقة الشروط والمادة L221-28: محفوظ في بيانات الطلب خلال مدة التقادم القانونية.",
      ]),
      cookiesHeading: "6. الكوكيز (Cookies)",
      cookiesBody:
        "الموقع يستعمل غير كوكيز وظيفية ضرورية للخدمة والتفضيلات (اللغة، العملة، الحصة، وصول Pro). ما كاين حتى تتبع إعلاني.",
      rightsHeading: "7. حقوقك",
      rightsPrefix:
        "عندك حق الاطلاع، التصحيح، المسح، التقييد، الاعتراض ونقل بياناتك. باش تطلب حقك ابعث إيميل لـ ",
      rightsSuffix:
        ". نردو في ظرف شهر واحد، وتقدر تاني تقدم شكوى عند CNIL (www.cnil.fr).",
      moreHeading: "8. صفحات أخرى",
      morePrefix: "شوف تاني ",
      moreCgv: "شروط البيع والاستعمال",
      moreMiddle: " و",
      moreMentions: "المعلومات القانونية",
      moreSuffix: ".",
    }),
    contact: Object.freeze({
      title: "اتصل بنا",
      introPrefix:
        "لأي سؤال على الخدمة، الفاتورة، حق التراجع ولا بياناتك الشخصية (RGPD)، ابعثلنا إيميل على ",
      introSuffix: ".",
      supportHeading: "الدعم والطلبات القانونية",
      supportBody:
        "وضّح موضوع الرسالة (دعم تقني، فاتورة، تراجع، طلب RGPD) والإيميل لي استعملتو وقت الاشتراك. جامي تبعث مود باس ولا رقم كارت بنكية بالإيميل.",
      billingHeading: "الاشتراك والفواتير",
      billingBody:
        "تسيير الاشتراك، الإلغاء وتحميل الفواتير يصراو من بوابة الزبون تاع {provider} لي كاينة في صفحة الأسعار.",
      billingDisabledBody:
        "الخلاص أونلاين راهو معطّل حاليًا. على أي سؤال بخصوص طلب يدوي ولا فاتورة موجودة، راسلنا على الإيميل لي باين فوق.",
      linksHeading: "المعلومات القانونية",
      linksPrefix: "اطلع على ",
      mentions: "المعلومات القانونية",
      cgv: "شروط البيع والاستعمال",
      privacy: "سياسة الخصوصية",
      linksAnd: " و",
      linksSuffix: ".",
    }),
  }),
});

export { LEGAL_MESSAGES, formatText, providerLabel };

export function legalMessages(locale) {
  const normalized = normalizeLegalLocale(locale) || "fr";
  return LEGAL_MESSAGES[normalized] || LEGAL_MESSAGES.fr;
}
