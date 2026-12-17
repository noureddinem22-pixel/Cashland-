import { detectLanguage } from "../../apps/boalem.js";

export const DARIJA_GOLD_SET = Object.freeze([
  { id: "fr-1", expected: "fr", text: "Bonjour, comment suivre ma commande ?" },
  { id: "fr-2", expected: "fr", text: "Je voudrais connaître le prix du plan Pro." },
  { id: "fr-3", expected: "fr", text: "Pouvez-vous m'aider à configurer mon compte ?" },
  { id: "fr-4", expected: "fr", text: "La livraison est prévue pour demain matin." },
  { id: "fr-5", expected: "fr", text: "Merci beaucoup pour votre réponse rapide." },
  { id: "fr-6", expected: "fr", text: "Comment puis-je annuler mon abonnement ?" },
  {
    id: "fr-7",
    expected: "fr",
    text: "Je ne trouve pas ma facture dans l'espace client.",
  },
  { id: "fr-8", expected: "fr", text: "Le produit est arrivé endommagé." },
  { id: "fr-9", expected: "fr", text: "Quels sont les moyens de paiement acceptés ?" },
  { id: "fr-10", expected: "fr", text: "Je souhaite parler à un conseiller." },
  { id: "ar-1", expected: "ar", text: "أريد معرفة حالة الطلب." },
  { id: "ar-2", expected: "ar", text: "كيف يمكنني إلغاء الاشتراك؟" },
  { id: "ar-3", expected: "ar", text: "ما هو سعر الخطة الشهرية؟" },
  { id: "ar-4", expected: "ar", text: "شكرا جزيلا على مساعدتكم." },
  { id: "ar-5", expected: "ar", text: "أحتاج إلى فاتورة جديدة." },
  { id: "ar-6", expected: "ar", text: "متى سيتم تسليم الطلب؟" },
  { id: "ar-7", expected: "ar", text: "هل يمكنني تغيير عنوان التوصيل؟" },
  { id: "ar-8", expected: "ar", text: "أرجو التواصل مع خدمة العملاء." },
  { id: "dz-ar-1", expected: "darija", text: "واش راك؟ كيفاش نقدر نعاونك اليوم؟" },
  { id: "dz-ar-2", expected: "darija", text: "بزاف مليح، شكرا خويا." },
  { id: "dz-ar-3", expected: "darija", text: "راك تشوف الطلب تاعي ولا مازال؟" },
  { id: "dz-ar-4", expected: "darija", text: "شنو راه كاين في السلة؟" },
  { id: "dz-ar-5", expected: "darija", text: "درك نبعثلك الفاتورة." },
  { id: "dz-ar-6", expected: "darija", text: "علاش ما وصلنيش الطلب؟" },
  { id: "dz-ar-7", expected: "darija", text: "ماكاينش مشكل، نستنى." },
  { id: "dz-ar-8", expected: "darija", text: "هذا المنتج مليح بزاف." },
  { id: "dz-lat-1", expected: "darija", text: "wach rak? kifach n9der n3awnek lyoum?" },
  { id: "dz-lat-2", expected: "darija", text: "bezzaf mlih, chokran khouya." },
  { id: "dz-lat-3", expected: "darija", text: "rak tchouf lcommande ta3i wela mazal?" },
  { id: "dz-lat-4", expected: "darija", text: "chno rah kayen f panier?" },
  { id: "dz-lat-5", expected: "darija", text: "drok nab3athek lfacture." },
  { id: "dz-lat-6", expected: "darija", text: "3lach ma wselnich lcommande?" },
  { id: "dz-lat-7", expected: "darija", text: "makaynch mochkil, nstanna." },
  { id: "dz-lat-8", expected: "darija", text: "hada produit mlih bzzaf." },
  { id: "en-1", expected: "en", text: "Hello, how can I track my order?" },
  { id: "en-2", expected: "en", text: "What is the price of the Pro plan?" },
  { id: "en-3", expected: "en", text: "I need help with my account." },
  { id: "en-4", expected: "en", text: "Thank you for your quick reply." },
  { id: "en-5", expected: "en", text: "How do I cancel my subscription?" },
  { id: "en-6", expected: "en", text: "The product arrived damaged." },
  { id: "en-7", expected: "en", text: "Which payment methods do you accept?" },
  { id: "en-8", expected: "en", text: "Please connect me with a human agent." },
]);

export const DARIJA_THRESHOLD = 0.9;

function round4(value) {
  return Math.round(value * 10000) / 10000;
}

export function evaluateLanguageDetection(
  detector = detectLanguage,
  samples = DARIJA_GOLD_SET,
) {
  if (typeof detector !== "function") {
    throw new TypeError("detector must be a function");
  }
  if (!Array.isArray(samples) || samples.length === 0) {
    throw new TypeError("samples must be a non-empty array");
  }

  const byLabel = {};
  const confusionCounts = new Map();
  const failures = [];
  let correct = 0;

  for (const sample of samples) {
    const predicted = detector(sample.text).language;
    byLabel[sample.expected] ||= { total: 0, correct: 0 };
    byLabel[sample.expected].total += 1;

    if (predicted === sample.expected) {
      correct += 1;
      byLabel[sample.expected].correct += 1;
    } else {
      const key = `${sample.expected}->${predicted}`;
      confusionCounts.set(key, (confusionCounts.get(key) || 0) + 1);
      failures.push({
        id: sample.id,
        text: sample.text,
        expected: sample.expected,
        predicted,
      });
    }
  }

  for (const stats of Object.values(byLabel)) {
    stats.accuracy = round4(stats.correct / stats.total);
  }

  const confusions = [...confusionCounts.entries()]
    .map(([key, count]) => {
      const [expected, predicted] = key.split("->");
      return { expected, predicted, count };
    })
    .sort((a, b) => b.count - a.count || a.expected.localeCompare(b.expected));

  const accuracy = round4(correct / samples.length);
  return {
    total: samples.length,
    correct,
    accuracy,
    threshold: DARIJA_THRESHOLD,
    passed: accuracy >= DARIJA_THRESHOLD,
    byLabel,
    confusions,
    failures,
  };
}
