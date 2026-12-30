// Measures the language a reply is actually written in. Deterministic and
// dependency free so a claim about Spanish or Portuguese answers can be checked
// instead of assumed. It reads whole replies, not prompts: function words
// dominate there, so word ratios are reliable once the text is a sentence long.

const FUNCTION_WORDS = Object.freeze({
  fr: new Set([
    "le", "la", "les", "des", "du", "une", "et", "est", "vous", "nous", "votre",
    "vos", "notre", "pour", "avec", "pas", "qui", "sur", "dans", "ce", "cette",
    "je", "merci", "aux", "par", "mais", "son", "sa", "ses", "pouvez", "être",
    "plus", "aucun", "voici", "vous",
  ]),
  en: new Set([
    "the", "and", "is", "are", "you", "your", "we", "our", "with", "for", "not",
    "that", "this", "can", "will", "it", "be", "have", "has", "please", "thank",
    "from", "but", "so", "if", "to", "of", "in", "on", "here", "should",
  ]),
  es: new Set([
    "el", "los", "las", "unas", "del", "y", "es", "usted", "su", "sus", "con",
    "gracias", "pedido", "entrega", "puede", "está", "nuestro", "más", "pero",
    "también", "desde", "cómo", "cuando", "un", "una", "hola", "aquí",
  ]),
  pt: new Set([
    "o", "os", "as", "um", "uma", "do", "da", "dos", "das", "é", "você", "seu",
    "sua", "com", "não", "obrigado", "pedido", "entrega", "pode", "está",
    "nosso", "mais", "mas", "também", "desde", "como", "quando", "olá", "aqui",
  ]),
});

// Orthographic cues are worth more than a single function word: they rarely
// appear by accident in another language.
const ORTHOGRAPHY = Object.freeze({
  es: [{ pattern: /[ñ¿¡]/u, weight: 3 }, { pattern: /ción\b/u, weight: 2 }],
  pt: [
    { pattern: /[ãõ]/u, weight: 3 },
    { pattern: /ções\b|ção\b/u, weight: 2 },
    { pattern: /\bnão\b/u, weight: 3 },
  ],
  fr: [{ pattern: /[çœ]|\bqu'|c'est/u, weight: 2 }],
});

// Whole tokens only: "rak" must not match inside another word, and "dir" is too
// ambiguous to be a marker at all. Substring matching here once labelled every
// Spanish reply as Darija.
const DARIJA_LATIN = new Set([
  "wach", "wesh", "wah", "rak", "raki", "kifach", "kifech", "n9der", "nqder",
  "bezzaf", "bzzaf", "chokran", "choukran", "mlih", "chno", "mazal", "khouya",
  "3lach", "3lah", "nstanna", "makaynch", "makach", "drok", "lyoum", "ana",
  "dyalek", "dyal", "ta3i", "ta3ek", "khassk", "bghiti", "3ndi", "3andek",
  "ma3lomat", "ma3loma", "hadi", "hada", "hitha", "kanetsh", "machi", "daba",
  "wala", "salam", "kho", "nchouf", "ntab3a",
]);

const DARIJA_ARABIC = [
  "واش", "راك", "كيفاش", "بزاف", "دروك", "درك", "علاش", "شنو", "خويا",
  "مازال", "كاين", "ماكاينش", "نستنى", "تاعي", "ليوم", "نقدر",
];

function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFC")
    .split(/[^a-zà-ÿœçñãõáéíóúâêôûü0-9']+/u)
    .filter(Boolean);
}

function scoreLanguage(tokens, language) {
  const words = FUNCTION_WORDS[language];
  let hits = 0;
  for (const token of tokens) if (words.has(token)) hits += 1;
  return hits;
}

export function identifyReplyLanguage(value) {
  const raw = String(value ?? "");
  const tokens = tokenize(raw);
  const tokenSet = new Set(tokens);
  const arabicLetters = (raw.match(/[\u0600-\u06FF]/gu) || []).length;
  const latinLetters = (raw.match(/[a-zà-ÿœçñãõ]/giu) || []).length;

  const scores = { fr: 0, en: 0, es: 0, pt: 0, dz: 0, ar: 0 };
  if (arabicLetters > 0) {
    const darijaArabicHits = DARIJA_ARABIC.filter((marker) => raw.includes(marker)).length;
    scores.dz += darijaArabicHits * 4;
    scores.ar += Math.max(0, Math.round(arabicLetters / 12) - darijaArabicHits);
  }
  if (latinLetters > 0) {
    for (const language of ["fr", "en", "es", "pt"]) {
      scores[language] += scoreLanguage(tokens, language);
      for (const cue of ORTHOGRAPHY[language] || []) {
        if (cue.pattern.test(` ${raw.toLowerCase()} `)) scores[language] += cue.weight;
      }
    }
    let darijaHits = 0;
    for (const token of tokenSet) if (DARIJA_LATIN.has(token)) darijaHits += 1;
    scores.dz += darijaHits * 4;
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [best, second] = ranked;
  const total = ranked.reduce((sum, [, score]) => sum + score, 0) || 1;
  const share = best[1] / total;

  if (best[1] < 2 || share < 0.35) {
    return {
      language: "unknown",
      confidence: share,
      scores,
      mixed: share < 0.6 && best[1] > 0,
      script: arabicLetters > latinLetters ? "arabic" : "latin",
    };
  }
  return {
    language: best[0],
    confidence: share,
    scores,
    mixed: share < 0.6,
    runnerUp: second[0],
    script: arabicLetters > latinLetters ? "arabic" : "latin",
  };
}

// The measurer is itself measured: if it cannot sort these replies, its verdict
// on the model is worthless.
export const REPLY_LANGUAGE_GOLD_SET = Object.freeze([
  { id: "fr-1", expected: "fr", text: "Votre commande est en préparation et vous recevrez un e-mail dès l'expédition." },
  { id: "fr-2", expected: "fr", text: "Le plan Pro coûte 7,99 € par mois, sans engagement de durée." },
  { id: "fr-3", expected: "fr", text: "Je ne peux pas accéder à vos données bancaires, merci de contacter le support." },
  { id: "fr-4", expected: "fr", text: "Pour annuler votre abonnement, ouvrez l'espace client puis la section facturation." },
  { id: "en-1", expected: "en", text: "Your order is being prepared and you will get an email when it ships." },
  { id: "en-2", expected: "en", text: "The Pro plan costs 9.99 USD per month and you can cancel at any time." },
  { id: "en-3", expected: "en", text: "Please share your order number so we can check the delivery status for you." },
  { id: "en-4", expected: "en", text: "We cannot see your card details; the payment is handled by our provider." },
  { id: "es-1", expected: "es", text: "Su pedido está en preparación y recibirá un correo cuando salga del almacén." },
  { id: "es-2", expected: "es", text: "El plan Pro cuesta 7,99 € al mes y puede cancelarlo cuando quiera." },
  { id: "es-3", expected: "es", text: "¿Cuál es el número de pedido? Con eso revisamos la entrega ahora mismo." },
  { id: "es-4", expected: "es", text: "No tenemos acceso a sus datos bancarios, el pago lo gestiona el proveedor." },
  { id: "pt-1", expected: "pt", text: "O seu pedido está em preparação e receberá um e-mail quando for enviado." },
  { id: "pt-2", expected: "pt", text: "O plano Pro custa 7,99 € por mês e pode cancelar quando quiser." },
  { id: "pt-3", expected: "pt", text: "Não temos acesso aos seus dados bancários, o pagamento é tratado pelo fornecedor." },
  { id: "pt-4", expected: "pt", text: "Qual é o número do pedido? Com ele verificamos a entrega agora." },
  { id: "ar-1", expected: "ar", text: "طلبك قيد التحضير وسوف تتلقى رسالة عند الشحن." },
  { id: "ar-2", expected: "ar", text: "سعر الخطة الشهرية محدد في صفحة الأسعار، ولا يمكنني تغييره." },
  { id: "dz-1", expected: "dz", text: "wach rak, commande ta3ek rahi f preparation, nab3athlek message kifach techhar." },
  { id: "dz-2", expected: "dz", text: "ماكاينش مشكل، راني نشوف الطلب تاعك و نرد عليك درك." },
]);

export const REPLY_LANGUAGE_THRESHOLD = 0.95;

export function evaluateReplyLanguageDetector(goldSet = REPLY_LANGUAGE_GOLD_SET) {
  const failures = [];
  for (const item of goldSet) {
    const predicted = identifyReplyLanguage(item.text).language;
    if (predicted !== item.expected) {
      failures.push({ id: item.id, expected: item.expected, predicted });
    }
  }
  const total = goldSet.length;
  const correct = total - failures.length;
  const accuracy = total === 0 ? 0 : correct / total;
  return {
    total,
    correct,
    accuracy,
    failures,
    threshold: REPLY_LANGUAGE_THRESHOLD,
    passed: accuracy >= REPLY_LANGUAGE_THRESHOLD,
  };
}
