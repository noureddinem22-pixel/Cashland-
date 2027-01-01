// Spanish and Portuguese copy for the services page. Shape is identical to
// `messages.services` (see lib/i18n/messages.js): the same component renders it,
// so a missing key would silently fall back to French. tests/services-localized
// .test.js compares the key sets against the French catalogue.

export const SERVICES_COPY_ES = Object.freeze({
  metaTitle: "Servicios DAHKA — webs, automatización, IA",
  metaDescription:
    "Servicios DAHKA: diagnóstico técnico, automatización, web corporativa y mantenimiento. Precios de partida y solicitud de presupuesto.",
  eyebrow: "SERVICIOS",
  title: "Encargue su proyecto a DAHKA",
  intro:
    "Además del asistente, DAHKA realiza servicios digitales: diagnóstico técnico, automatización de procesos, creación de web corporativa y mantenimiento. Cada misión empieza por un presupuesto validado.",
  notice:
    "Precios de partida indicativos. El presupuesto precisa el alcance, el importe final y los impuestos aplicables. No se cobra ningún pago desde esta página.",
  fromLabel: "desde",
  oneOff: "pago único",
  perMonth: "/ mes",
  offers: Object.freeze({
    diagnostic: Object.freeze({
      name: "Diagnóstico técnico",
      detail:
        "Análisis de una web, una herramienta o un proceso, con un informe de prioridades.",
    }),
    "commerce-guardian": Object.freeze({
      name: "DAHKA Commerce Guardian — Oferta Piloto",
      detail:
        "Diagnóstico de calidad de catálogo e-commerce sobre un export CSV sin datos personales, hasta 5 000 referencias: 14 controles de calidad, puntuación de salud, informe escrito priorizado y llamada de seguimiento de 30 minutos. Sin acceso de administrador a la tienda y sin modificación automática.",
    }),
    automation: Object.freeze({
      name: "Automatización sencilla",
      detail:
        "Conexión de herramientas y eliminación de las tareas repetitivas más costosas.",
    }),
    website: Object.freeze({
      name: "Web corporativa",
      detail:
        "Web de presentación adaptable, páginas esenciales, publicación y toma en mano.",
    }),
    maintenance: Object.freeze({
      name: "Mantenimiento técnico",
      detail:
        "Seguimiento mensual: actualizaciones, copias de seguridad, vigilancia y correcciones.",
    }),
  }),
  guardianPilot: Object.freeze({
    eyebrow: "OFERTA PILOTO E-COMMERCE · PAGO ÚNICO",
    title: "DAHKA Commerce Guardian — Diagnóstico de catálogo 149 €",
    detail:
      "Servicio puntual a 149 € en pago único, sobre presupuesto escrito validado (sin suscripción ni cargo automático): análisis completo de su catálogo hasta 5 000 referencias, a partir de un export CSV sin datos personales.",
    bullets: Object.freeze([
      "Análisis completo del catálogo hasta 5 000 referencias, 14 controles de calidad y puntuación de salud",
      "Informe escrito priorizado: primero las correcciones más importantes, con acciones concretas",
      "Llamada de seguimiento de 30 minutos y segunda pasada en 30 días, entrega en 3 días laborables",
      "Sin acceso de administrador a Shopify/TikTok Shop, sin modificación automática y sin garantía de facturación ni de beneficio",
    ]),
    cta: "Solicitar la oferta piloto",
  }),
  cta: "Solicitar presupuesto",
  note:
    "Los presupuestos se envían por correo o WhatsApp. Ningún pago se cobra en esta página.",
  pending: "Solicitud pendiente de respuesta",
  contactCta: "Escribir por correo",
  openInGmail: "Abrir en Gmail",
  openInWhatsApp: "Escribir por WhatsApp",
  contactBody:
    "Hola, quiero un presupuesto para: {offer}. Mi contexto: ",
  contactHelp:
    "Si el envío automático no está disponible, el resumen está listo para copiar o enviar por un enlace directo.",
  copyOrder: "Copiar el resumen",
  copiedOrder: "Resumen copiado",
  back: "Volver al asistente",
  lead: Object.freeze({
    title: "Solicitar presupuesto",
    intro: "Describa su necesidad: le respondemos con un presupuesto.",
    name: "Nombre",
    email: "Correo electrónico",
    phone: "Teléfono / WhatsApp (opcional)",
    phonePlaceholder: "Ej. +34 600 00 00 00 o +213 500 00 00 00",
    company: "Empresa o proyecto (opcional)",
    companyPlaceholder: "Nombre de la sociedad, tienda o actividad",
    offer: "Servicio",
    currency: "Moneda deseada",
    timeline: "Plazo deseado",
    timelines: Object.freeze({
      flexible: "Flexible",
      urgent: "Urgente (menos de 7 días)",
      "2-4w": "2 a 4 semanas",
      "1-3m": "1 a 3 meses",
    }),
    message: "Su proyecto",
    messagePlaceholder:
      "Contexto, objetivos, restricciones técnicas o presupuesto indicativo (mín. 10 caracteres)…",
    consent: "Acepto que me contacten sobre este presupuesto.",
    submit: "Enviar la solicitud",
    prepareSubmit: "Preparar el resumen",
    submitting: "Enviando…",
    success: "Solicitud enviada. Le respondemos en breve.",
    successStored:
      "Solicitud registrada (referencia {reference}). Le respondemos en breve.",
    referenceLabel: "Referencia del expediente",
    modeContext: "Origen BOALEM AI: {mode}",
    error: "No se pudo enviar. Reintente o escríbanos directamente.",
    rateLimited:
      "Demasiadas solicitudes recientes. Espere unos minutos o use el resumen de abajo.",
    invalid: "Revise los campos obligatorios.",
    invalidDetail:
      "Complete un nombre (2+ caracteres), un correo válido, una descripción de al menos 10 caracteres y marque el consentimiento de contacto.",
    failClosedNotice:
      "El envío automático en línea no está activo en este entorno. No se envía ningún correo automáticamente: valide el formulario para generar su resumen listo para copiar o enviar por los enlaces directos.",
    preparedNotice:
      "Resumen listo (no se envió ningún correo automáticamente). Cópielo o use un enlace directo de abajo para transmitírnoslo.",
    summaryTitle: "Resumen de su solicitud",
    copySummary: "Copiar el resumen",
    copiedSummary: "Resumen copiado",
    directTitle: "Transmisión directa",
    reset: "Modificar la solicitud",
    close: "Cerrar",
    privacy: "Sus datos solo se usan para tratar esta solicitud de presupuesto.",
  }),
});

export const SERVICES_COPY_PT = Object.freeze({
  metaTitle: "Serviços DAHKA — sites, automatização, IA",
  metaDescription:
    "Serviços DAHKA: diagnóstico técnico, automatização, site institucional e manutenção. Preços de partida e pedido de orçamento.",
  eyebrow: "SERVIÇOS",
  title: "Encomende o seu projeto à DAHKA",
  intro:
    "Além do assistente, a DAHKA realiza serviços digitais: diagnóstico técnico, automatização de processos, criação de site institucional e manutenção. Cada missão começa por um orçamento validado.",
  notice:
    "Preços de partida indicativos. O orçamento precisa o âmbito, o valor final e os impostos aplicáveis. Nenhum pagamento é cobrado nesta página.",
  fromLabel: "a partir de",
  oneOff: "pagamento único",
  perMonth: "/ mês",
  offers: Object.freeze({
    diagnostic: Object.freeze({
      name: "Diagnóstico técnico",
      detail:
        "Análise de um site, de uma ferramenta ou de um processo, com um relatório de prioridades.",
    }),
    "commerce-guardian": Object.freeze({
      name: "DAHKA Commerce Guardian — Oferta Piloto",
      detail:
        "Diagnóstico de qualidade de catálogo e-commerce sobre export CSV sem dados pessoais, até 5 000 referências: 14 controlos de qualidade, pontuação de saúde, relatório escrito priorizado e sessão de acompanhamento de 30 minutos. Sem acesso de administrador à loja e sem alteração automática.",
    }),
    automation: Object.freeze({
      name: "Automatização simples",
      detail:
        "Ligação de ferramentas e eliminação das tarefas repetitivas mais caras.",
    }),
    website: Object.freeze({
      name: "Site institucional",
      detail:
        "Site de apresentação responsivo, páginas essenciais, publicação e formação inicial.",
    }),
    maintenance: Object.freeze({
      name: "Manutenção técnica",
      detail:
        "Acompanhamento mensal: atualizações, cópias de segurança, monitorização e correções.",
    }),
  }),
  guardianPilot: Object.freeze({
    eyebrow: "OFERTA PILOTO E-COMMERCE · PAGAMENTO ÚNICO",
    title: "DAHKA Commerce Guardian — Diagnóstico de catálogo 149 €",
    detail:
      "Serviço pontual a 149 € em pagamento único, sobre orçamento escrito validado (sem subscrição nem cobrança automática): análise completa do seu catálogo até 5 000 referências, a partir de um export CSV sem dados pessoais.",
    bullets: Object.freeze([
      "Análise completa do catálogo até 5 000 referências, 14 controlos de qualidade e pontuação de saúde",
      "Relatório escrito priorizado: primeiro as correções mais importantes, com ações concretas",
      "Sessão de acompanhamento de 30 minutos e segunda passagem em 30 dias, entrega em 3 dias úteis",
      "Sem acesso de administrador a Shopify/TikTok Shop, sem alteração automática e sem garantia de faturação ou de lucro",
    ]),
    cta: "Pedir a oferta piloto",
  }),
  cta: "Pedir orçamento",
  note: "Os orçamentos são enviados por e-mail ou WhatsApp. Nenhum pagamento é cobrado nesta página.",
  pending: "Pedido à espera de resposta",
  contactCta: "Escrever por e-mail",
  openInGmail: "Abrir no Gmail",
  openInWhatsApp: "Escrever no WhatsApp",
  contactBody: "Olá, quero um orçamento para: {offer}. O meu contexto: ",
  contactHelp:
    "Se o envio automático não estiver disponível, o resumo fica pronto a copiar ou a enviar por um link direto.",
  copyOrder: "Copiar o resumo",
  copiedOrder: "Resumo copiado",
  back: "Voltar ao assistente",
  lead: Object.freeze({
    title: "Pedir orçamento",
    intro: "Descreva a sua necessidade: respondemos com um orçamento.",
    name: "Nome",
    email: "E-mail",
    phone: "Telefone / WhatsApp (opcional)",
    phonePlaceholder: "Ex. +351 900 000 000 ou +213 500 00 00 00",
    company: "Empresa ou projeto (opcional)",
    companyPlaceholder: "Nome da empresa, loja ou atividade",
    offer: "Serviço",
    currency: "Moeda desejada",
    timeline: "Prazo desejado",
    timelines: Object.freeze({
      flexible: "Flexível",
      urgent: "Urgente (menos de 7 dias)",
      "2-4w": "2 a 4 semanas",
      "1-3m": "1 a 3 meses",
    }),
    message: "O seu projeto",
    messagePlaceholder:
      "Contexto, objetivos, restrições técnicas ou orçamento indicativo (mín. 10 caracteres)…",
    consent: "Aceito ser contactado sobre este orçamento.",
    submit: "Enviar o pedido",
    prepareSubmit: "Preparar o resumo",
    submitting: "A enviar…",
    success: "Pedido enviado. Respondemos em breve.",
    successStored: "Pedido registado (referência {reference}). Respondemos em breve.",
    referenceLabel: "Referência do processo",
    modeContext: "Origem BOALEM AI: {mode}",
    error: "Não foi possível enviar. Tente novamente ou escreva-nos diretamente.",
    rateLimited:
      "Demasiados pedidos recentes. Aguarde alguns minutos ou use o resumo abaixo.",
    invalid: "Verifique os campos obrigatórios.",
    invalidDetail:
      "Preencha um nome (2+ caracteres), um e-mail válido, uma descrição com pelo menos 10 caracteres e marque o consentimento de contacto.",
    failClosedNotice:
      "O envio automático em linha não está ativo neste ambiente. Nenhum e-mail é enviado automaticamente: valide o formulário para gerar o seu resumo pronto a copiar ou a enviar pelos links diretos.",
    preparedNotice:
      "Resumo pronto (nenhum e-mail foi enviado automaticamente). Copie-o ou use um link direto abaixo para no-lo transmitir.",
    summaryTitle: "Resumo do seu pedido",
    copySummary: "Copiar o resumo",
    copiedSummary: "Resumo copiado",
    directTitle: "Transmissão direta",
    reset: "Alterar o pedido",
    close: "Fechar",
    privacy: "Os seus dados servem apenas para tratar este pedido de orçamento.",
  }),
});

export const SERVICES_COPY_BY_LOCALE = Object.freeze({
  es: SERVICES_COPY_ES,
  pt: SERVICES_COPY_PT,
});

export function servicesCopyFor(locale) {
  return SERVICES_COPY_BY_LOCALE[locale] || null;
}
