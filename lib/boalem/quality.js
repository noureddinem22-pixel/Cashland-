// Contrôle qualité des réponses du modèle : un petit modèle peut boucler
// (« Kheml 3la l'khemla » répété). Une réponse qui se répète n'est pas une
// réponse : on la refuse pour réessayer, puis on retombe sur le moteur local.

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function looksDegenerate(text) {
  const raw = String(text || "").trim();
  if (!raw) return true;
  const words = normalize(raw).split(" ").filter(Boolean);
  if (words.length < 24) return false;

  const unique = new Set(words).size;
  if (unique / words.length < 0.32) return true;

  // Une même suite de 5 mots répétée trois fois est une boucle, pas un style.
  const seen = new Map();
  for (let index = 0; index + 5 <= words.length; index += 1) {
    const gram = words.slice(index, index + 5).join(" ");
    const count = (seen.get(gram) || 0) + 1;
    seen.set(gram, count);
    if (count >= 3) return true;
  }

  const sentences = raw.split(/[.!?؟\n]+/).map((item) => normalize(item)).filter(Boolean);
  const repeated = new Map();
  for (const sentence of sentences) {
    if (sentence.split(" ").length < 4) continue;
    const count = (repeated.get(sentence) || 0) + 1;
    repeated.set(sentence, count);
    if (count >= 2) return true;
  }
  return false;
}
