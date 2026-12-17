const STOPWORDS = new Set([
  "le",
  "la",
  "les",
  "des",
  "une",
  "un",
  "de",
  "du",
  "et",
  "en",
  "the",
  "a",
  "an",
  "of",
  "and",
  "to",
  "in",
  "for",
  "is",
  "are",
  "في",
  "من",
  "على",
  "إلى",
  "عن",
  "هو",
  "هي",
]);

const K1 = 1.5;
const B = 0.75;

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function tokenize(value) {
  return normalize(value)
    .split(/[^a-z0-9\u0600-\u06ff]+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(number)));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

export function chunkText(text, { maxChars = 600, overlap = 80 } = {}) {
  const clean = String(text ?? "").trim();
  if (!clean) return [];
  const size = clamp(maxChars, 80, 4000, 600);
  const safeOverlap = clamp(overlap, 0, Math.floor(size / 2), 0);
  if (clean.length <= size) {
    return [{ index: 0, text: clean, start: 0, end: clean.length }];
  }

  const chunks = [];
  let start = 0;
  let index = 0;
  while (start < clean.length) {
    let end = Math.min(clean.length, start + size);
    if (end < clean.length) {
      const slice = clean.slice(start, end);
      const breakAt = Math.max(
        slice.lastIndexOf("\n"),
        slice.lastIndexOf(". "),
        slice.lastIndexOf(" "),
      );
      if (breakAt > Math.floor(size * 0.5)) end = start + breakAt + 1;
    }
    const text = clean.slice(start, end).trim();
    if (text) chunks.push({ index, text, start, end });
    index += 1;
    if (end >= clean.length) break;
    start = Math.max(end - safeOverlap, start + 1);
  }
  return chunks;
}

function buildIndex(documents, { chunkChars, overlap }) {
  const docs = [];
  const chunks = [];

  documents.forEach((document, docIndex) => {
    if (!document || typeof document !== "object") return;
    const title = typeof document.title === "string" ? document.title.trim() : "";
    const body = typeof document.body === "string" ? document.body.trim() : "";
    const tags = Array.isArray(document.tags)
      ? document.tags.filter((tag) => typeof tag === "string")
      : [];
    if (!title && !body) return;

    const titleTokens = tokenize(title);
    const tagTokens = tokenize(tags.join(" "));
    const pieces = chunkText(body || title, { maxChars: chunkChars, overlap });
    const docChunks = pieces.map((piece) => {
      const bodyTokens = tokenize(piece.text);
      const tf = new Map();
      for (const token of bodyTokens) tf.set(token, (tf.get(token) || 0) + 1);
      for (const token of titleTokens) tf.set(token, (tf.get(token) || 0) + 2);
      for (const token of tagTokens) tf.set(token, (tf.get(token) || 0) + 1.5);
      return {
        docIndex,
        chunkIndex: piece.index,
        text: piece.text,
        tf,
        length: bodyTokens.length || 1,
      };
    });

    docs.push({ docIndex, title, tags, chunks: docChunks });
    chunks.push(...docChunks);
  });

  const df = new Map();
  for (const chunk of chunks) {
    for (const term of chunk.tf.keys()) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  return {
    docs,
    chunks,
    df,
    avgdl: chunks.length ? totalLength / chunks.length : 1,
    totalChunks: chunks.length,
  };
}

function inverseDocumentFrequency(term, index) {
  const total = index.totalChunks;
  const frequency = index.df.get(term) || 0;
  return Math.log(1 + (total - frequency + 0.5) / (frequency + 0.5));
}

function bm25(termFrequency, idf, length, avgdl) {
  return (
    idf *
    ((termFrequency * (K1 + 1)) /
      (termFrequency + K1 * (1 - B + B * (length / (avgdl || 1)))))
  );
}

export function searchWithCitations({
  query,
  documents = [],
  limit = 5,
  maxCitations = 3,
  chunkChars = 600,
  overlap = 80,
} = {}) {
  const tokens = tokenize(query);
  const resultLimit = clamp(limit, 1, 20, 5);
  const citationLimit = clamp(maxCitations, 1, 5, 3);
  const corpus = {
    documents: Array.isArray(documents) ? documents.length : 0,
    chunks: 0,
  };

  if (!tokens.length) {
    return {
      query: String(query ?? "").trim(),
      tokens: [],
      total: 0,
      results: [],
      corpus,
    };
  }

  const index = buildIndex(Array.isArray(documents) ? documents : [], {
    chunkChars: clamp(chunkChars, 100, 2000, 600),
    overlap: clamp(overlap, 0, 500, 80),
  });
  corpus.chunks = index.totalChunks;
  const phrase = normalize(query);

  const scored = index.docs
    .map((document) => {
      const chunkScores = document.chunks
        .map((chunk) => {
          let score = 0;
          for (const token of tokens) {
            const termFrequency = chunk.tf.get(token) || 0;
            if (termFrequency > 0) {
              score += bm25(
                termFrequency,
                inverseDocumentFrequency(token, index),
                chunk.length,
                index.avgdl,
              );
            }
          }
          if (tokens.length > 1 && normalize(chunk.text).includes(phrase)) {
            score += 2;
          }
          return { chunkIndex: chunk.chunkIndex, text: chunk.text, score };
        })
        .filter((chunk) => chunk.score > 0)
        .sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex);

      const top = chunkScores.slice(0, citationLimit);
      return {
        title: document.title,
        score: round2(top.reduce((sum, chunk) => sum + chunk.score, 0)),
        citations: top.map((chunk) => ({
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          score: round2(chunk.score),
        })),
      };
    })
    .filter((document) => document.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  return {
    query: String(query ?? "").trim(),
    tokens,
    total: scored.length,
    results: scored.slice(0, resultLimit),
    corpus,
  };
}
