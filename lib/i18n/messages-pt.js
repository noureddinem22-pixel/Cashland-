// Portuguese interface copy, merged over French like `ar`/`dz`. Replies follow
// the language of the last message (`CHAT_MULTILINGUAL_REPLIES`), measured in
// production by verify:prod.
import { SERVICES_COPY_PT } from "../services/copy-es-pt.js";

export const ptOverride = {
  meta: {
    title: "DAHKA Chatbot",
    description:
      "Assistente conversacional DAHKA: responde na sua língua — português, francês, darja argelina, inglês, espanhol ou árabe.",
  },
  a11y: { skipToContent: "Ir para o conteúdo principal" },
  notFound: {
    title: "Esta página não existe",
    body: "A ligação pode estar desatualizada ou mal escrita. O resto do site funciona: comece pela página inicial, pelas ferramentas gratuitas ou pelos preços.",
    home: "Voltar ao início",
    tools: "Ferramentas gratuitas",
    pricing: "Ver preços",
  },
  locale: { label: "Idioma" },
  status: {
    checking: "A verificar o motor de IA…",
    ready: "Motor de IA ligado",
    degraded: "Motor de IA degradado",
    down: "Motor de IA indisponível",
    unknown: "Diagnóstico indisponível",
  },
  hero: {
    eyebrow: "ASSISTENTE INTELIGENTE",
    title: "O seu espaço DAHKA IA",
    subtitle:
      "Português, francês, darja argelina, inglês, espanhol. Escreva uma pergunta para começar.",
    notice: null,
    proCta: "Passar a Pro",
  },
  chat: {
    label: "Conversa",
    greeting:
      "Olá! Sou o DAHKA IA. Respondo na sua língua: português, francês, darja argelina, inglês, espanhol ou árabe. O que precisa?",
    typing: "O DAHKA IA está a preparar uma resposta…",
    proNudge:
      "Gosta do DAHKA IA? O plano Pro dá-lhe uma chave de ativação para os seus outros dispositivos.",
    dismiss: "Ocultar",
  },
  chatModes: {
    label: "Modos de negócio BOALEM AI",
    quickPromptsLabel: "Sugestões de um clique",
    quoteCtaLabel: "Pedir um orçamento chave na mão",
    quoteCtaHint: "Precisa de uma implementação à medida para a sua atividade?",
    items: {
      general: {
        label: "Geral",
        badge: "Predefinido",
        description: "Conversa livre na sua língua para as suas perguntas do dia a dia.",
        placeholder: "Escreva a sua mensagem…",
      },
      ecommerce: {
        label: "Comércio eletrónico",
        badge: "Loja",
        description:
          "Fichas de produto, respostas a clientes por WhatsApp ou Shopify, envios e devoluções em francês ou darja argelina.",
        placeholder: "Produto, pergunta do cliente ou cenário de loja…",
      },
      b2b_quote: {
        label: "Orçamentos e B2B",
        badge: "EUR/USD/DZD",
        description:
          "Estrutura de orçamentos, propostas comerciais e e-mails B2B multimoeda (EUR, USD, DZD indicativo).",
        placeholder: "Serviço, âmbito, prazo e moeda (EUR/USD/DZD)…",
      },
      support: {
        label: "Apoio ao cliente",
        badge: "Chave na mão",
        description:
          "Respostas serenas e estruturadas em passos concretos, sem pedir nunca palavras-passe nem dados bancários.",
        placeholder: "Descreva o ticket ou o problema do cliente…",
      },
    },
  },
  speaker: { you: "Você", info: "Informação" },
  form: {
    label: "A sua mensagem",
    placeholder: "Escreva a sua mensagem…",
    send: "Enviar",
  },
  errors: {
    timeout: "O motor de IA está a demorar demasiado a responder. Tente novamente.",
    unavailable: "O serviço está temporariamente indisponível.",
    network: "Não é possível ligar. Tente novamente.",
    quota: "Atingiu a sua quota gratuita do dia. Passe a Pro para continuar agora.",
    proQuota: "Atingiu o seu limite diário. Reinicia à meia-noite UTC.",
    upgrade: "Ver as ofertas Pro",
  },
  footer: {
    hint: "Enter para enviar, Shift + Enter para uma linha nova. Não partilhe palavras-passe nem dados bancários.",
    pricing: "Preços",
    services: "Serviços",
    products: "Produtos",
    org: "Organograma",
    apps: "Aplicações",
    legal: "Informação legal",
    terms: "Condições de venda",
    privacy: "Privacidade",
    contact: "Contacto",
    affiliate: "Transparência de afiliação",
    guides: "Guias",
    guideDarija: "Assistente darja",
    guideFrench: "Chatbot em francês",
    guideBusiness: "Chatbot para empresas",
    guideAlternative: "Alternativa ao ChatGPT",
  },
  catalog: {
    metaTitle: "Produtos Clic Dino — DAHKA IA",
    metaDescription:
      "Seleção de produtos Clic Dino: preços, disponibilidade e ligações de afiliação transparentes.",
    eyebrow: "SELEÇÃO DE PRODUTOS",
    title: "Produtos Clic Dino",
    subtitle: "Uma seleção de produtos atualizada a partir do catálogo Clic Dino.",
    disclosure:
      "Algumas ligações são de afiliação: a DAHKA pode receber uma comissão se comprar, sem custo adicional para si.",
    empty: "Não há nenhum produto disponível de momento.",
    unavailable:
      "O catálogo está temporariamente indisponível. Tente novamente dentro de alguns minutos.",
    viewOffer: "Ver a oferta",
    outOfStock: "Esgotado",
    linkPending: "Ligação de afiliação em ativação.",
    back: "Voltar ao assistente",
  },
  services: SERVICES_COPY_PT,
};
