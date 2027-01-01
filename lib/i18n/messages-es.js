// Spanish interface copy. Same pattern as `ar`/`dz` in messages.js: the tree is
// merged over French, so any key left out falls back to French instead of
// rendering undefined. Replies follow the language of the last message
// (`CHAT_MULTILINGUAL_REPLIES`), measured in production by verify:prod.
import { SERVICES_COPY_ES } from "../services/copy-es-pt.js";

export const esOverride = {
  meta: {
    title: "DAHKA Chatbot",
    description:
      "Asistente conversacional DAHKA: responde en su idioma — español, francés, dariya argelina, inglés, portugués o árabe.",
  },
  a11y: { skipToContent: "Ir al contenido principal" },
  notFound: {
    title: "Esta página no existe",
    body: "Puede que el enlace sea antiguo o esté mal escrito. El resto del sitio funciona: empiece por la página de inicio, las herramientas gratuitas o los precios.",
    home: "Volver al inicio",
    tools: "Herramientas gratuitas",
    pricing: "Ver precios",
  },
  locale: { label: "Idioma" },
  status: {
    checking: "Comprobando el motor de IA…",
    ready: "Motor de IA conectado",
    degraded: "Motor de IA degradado",
    down: "Motor de IA no disponible",
    unknown: "Diagnóstico no disponible",
  },
  hero: {
    eyebrow: "ASISTENTE INTELIGENTE",
    title: "Su espacio DAHKA IA",
    subtitle:
      "Español, francés, dariya argelina, inglés, portugués. Escriba una pregunta para empezar.",
    notice: null,
    proCta: "Pasar a Pro",
  },
  chat: {
    label: "Conversación",
    greeting:
      "¡Hola! Soy DAHKA IA. Respondo en su idioma: español, francés, dariya argelina, inglés, portugués o árabe. ¿Qué necesita?",
    typing: "DAHKA IA está preparando una respuesta…",
    proNudge:
      "¿Le resulta útil DAHKA IA? El plan Pro le da una clave de activación para sus otros dispositivos.",
    dismiss: "Ocultar",
  },
  chatModes: {
    label: "Modos de negocio BOALEM AI",
    quickPromptsLabel: "Sugerencias de un clic",
    quoteCtaLabel: "Pedir un presupuesto llave en mano",
    quoteCtaHint: "¿Necesita una implantación a medida para su actividad?",
    items: {
      general: {
        label: "General",
        badge: "Predeterminado",
        description: "Conversación libre en su idioma para sus preguntas diarias.",
        placeholder: "Escriba su mensaje…",
      },
      ecommerce: {
        label: "Comercio electrónico",
        badge: "Tienda",
        description:
          "Fichas de producto, respuestas a clientes por WhatsApp o Shopify, envíos y devoluciones en francés o dariya argelina.",
        placeholder: "Producto, pregunta del cliente o escenario de tienda…",
      },
      b2b_quote: {
        label: "Presupuestos y B2B",
        badge: "EUR/USD/DZD",
        description:
          "Estructura de presupuestos, propuestas comerciales y correos B2B multidivisa (EUR, USD, DZD indicativo).",
        placeholder: "Servicio, alcance, plazo y divisa (EUR/USD/DZD)…",
      },
      support: {
        label: "Atención al cliente",
        badge: "Llave en mano",
        description:
          "Respuestas serenas y estructuradas en pasos concretos, sin pedir nunca contraseñas ni datos bancarios.",
        placeholder: "Describa el ticket o el problema del cliente…",
      },
    },
  },
  speaker: { you: "Usted", info: "Información" },
  form: { label: "Su mensaje", placeholder: "Escriba su mensaje…", send: "Enviar" },
  errors: {
    timeout: "El motor de IA tarda demasiado en responder. Inténtelo de nuevo.",
    unavailable: "El servicio no está disponible temporalmente.",
    network: "No se puede conectar. Inténtelo de nuevo.",
    quota: "Ha alcanzado su cuota gratuita del día. Pase a Pro para continuar ahora.",
    proQuota: "Ha alcanzado su límite diario. Se reinicia a medianoche UTC.",
    upgrade: "Ver las ofertas Pro",
  },
  footer: {
    hint: "Intro para enviar, Mayús + Intro para una línea nueva. No comparta contraseñas ni datos bancarios.",
    pricing: "Precios",
    services: "Servicios",
    products: "Productos",
    org: "Organigrama",
    apps: "Aplicaciones",
    legal: "Aviso legal",
    terms: "Condiciones de venta",
    privacy: "Privacidad",
    contact: "Contacto",
    affiliate: "Transparencia de afiliación",
    guides: "Guías",
    guideDarija: "Asistente dariya",
    guideFrench: "Chatbot en francés",
    guideBusiness: "Chatbot para empresas",
    guideAlternative: "Alternativa a ChatGPT",
  },
  catalog: {
    metaTitle: "Productos Clic Dino — DAHKA IA",
    metaDescription:
      "Selección de productos Clic Dino: precios, disponibilidad y enlaces de afiliación transparentes.",
    eyebrow: "SELECCIÓN DE PRODUCTOS",
    title: "Productos Clic Dino",
    subtitle: "Una selección de productos actualizada desde el catálogo Clic Dino.",
    disclosure:
      "Algunos enlaces son de afiliación: DAHKA puede recibir una comisión si compra, sin coste adicional para usted.",
    empty: "No hay ningún producto disponible por ahora.",
    unavailable:
      "El catálogo no está disponible temporalmente. Inténtelo de nuevo en unos minutos.",
    viewOffer: "Ver la oferta",
    outOfStock: "Agotado",
    linkPending: "Enlace de afiliación en proceso de activación.",
    back: "Volver al asistente",
  },
  services: SERVICES_COPY_ES,
};
