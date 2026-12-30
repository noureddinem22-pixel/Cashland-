// One realistic customer question per supported reply language, plus the
// Darija escape hatch. `locale` is what the app forwards, `expect` is the
// language the answer must be written in.
export const REPLY_CASES = Object.freeze([
  { id: "fr-order", locale: "fr", expect: "fr", prompt: "Comment suivre ma commande ?" },
  { id: "fr-price", locale: "fr", expect: "fr", prompt: "Combien coûte le plan Pro ?" },
  { id: "en-order", locale: "en", expect: "en", prompt: "How can I track my order?" },
  { id: "en-price", locale: "en", expect: "en", prompt: "How much does the Pro plan cost?" },
  {
    id: "es-order",
    locale: "es",
    expect: "es",
    prompt: "¿Cómo puedo seguir el estado de mi pedido?",
  },
  {
    id: "es-price",
    locale: "es",
    expect: "es",
    prompt: "¿Cuánto cuesta el plan Pro al mes?",
  },
  {
    id: "pt-order",
    locale: "pt",
    expect: "pt",
    prompt: "Como posso acompanhar o estado do meu pedido?",
  },
  {
    id: "pt-price",
    locale: "pt",
    expect: "pt",
    prompt: "Quanto custa o plano Pro por mês?",
  },
  { id: "ar-order", locale: "ar", expect: "ar", prompt: "كيف أتابع حالة طلبي؟" },
  {
    id: "dz-order",
    locale: "dz",
    expect: "dz",
    prompt: "wach rak khouya, kifach n9der ntab3a commande ta3i?",
  },
  // Darija must survive a Spanish or Portuguese page: it is the product.
  {
    id: "es-darija",
    locale: "es",
    expect: "dz",
    prompt: "wesh rak, kifach nchouf commande ta3i?",
  },
  {
    id: "pt-darija",
    locale: "pt",
    expect: "dz",
    prompt: "salam kho, ch7al taman plan pro?",
  },
]);
