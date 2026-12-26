import {
  AppInputError,
  asList,
  asNumber,
  asString,
  normalizeText,
} from "./validation.js";
import { chunkText } from "../retrieval/retriever.js";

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
]);

function tokenize(value) {
  return normalizeText(value)
    .split(/[^a-z0-9\u0600-\u06FF]+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

// Correspondance par mot entier, ou par préfixe pour les mots d'au moins
// 4 caractères (pluriels/dérivés) : « art » ne doit pas matcher
// « partenaire », mais « support » doit matcher « supports ».
function wordMatches(word, token) {
  return word === token || (token.length >= 4 && word.startsWith(token));
}

function textMatches(text, token) {
  return tokenize(text).some((word) => wordMatches(word, token));
}

function snippet(body, tokens) {
  if (!body) return "";
  let index = -1;
  for (const word of body.matchAll(/[\p{L}\p{N}]+/gu)) {
    const normalized = normalizeText(word[0]);
    if (tokens.some((token) => wordMatches(normalized, token))) {
      index = word.index;
      break;
    }
  }
  if (index < 0) return body.slice(0, 160);
  const start = Math.max(0, index - 60);
  const end = Math.min(body.length, start + 160);
  return `${start > 0 ? "…" : ""}${body.slice(start, end)}${end < body.length ? "…" : ""}`;
}

function citationsFor(body, tokens) {
  if (!body) return [];
  return chunkText(body, { maxChars: 240, overlap: 40 })
    .map((chunk) => {
      const text = normalizeText(chunk.text);
      const matched = tokens.filter((token) => textMatches(text, token));
      return {
        chunkIndex: chunk.index,
        text: chunk.text,
        matched,
        score: matched.length,
      };
    })
    .filter((citation) => citation.score > 0)
    .sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex)
    .slice(0, 3)
    .map(({ chunkIndex, text, score }) => ({ chunkIndex, text, score }));
}

export function search(input = {}) {
  const query = asString(input.query, { name: "query", max: 300 });
  const documents = asList(input.documents, {
    name: "documents",
    min: 1,
    max: 200,
  });
  const limit = asNumber(input.limit, {
    name: "limit",
    min: 1,
    max: 20,
    required: false,
    fallback: 5,
    integer: true,
  });
  const tokens = [...new Set(tokenize(query))];
  if (tokens.length === 0) {
    throw new AppInputError("La recherche ne contient aucun mot exploitable.");
  }

  const results = [];
  documents.forEach((document, index) => {
    const title = asString(document?.title, {
      name: `documents[${index}].title`,
      max: 200,
    });
    const body = asString(document?.body, {
      name: `documents[${index}].body`,
      max: 5000,
      required: false,
      fallback: "",
    });
    const tags = Array.isArray(document?.tags)
      ? document.tags
          .filter((tag) => typeof tag === "string")
          .map((tag) => normalizeText(tag))
      : [];
    const titleText = normalizeText(title);
    const bodyText = normalizeText(body);
    const matched = new Set();
    let score = 0;
    for (const token of tokens) {
      if (textMatches(titleText, token)) {
        score += 3;
        matched.add(token);
      }
      if (tags.some((tag) => textMatches(tag, token))) {
        score += 2;
        matched.add(token);
      }
      if (textMatches(bodyText, token)) {
        score += 1;
        matched.add(token);
      }
    }
    if (tokens.length > 1 && titleText.includes(normalizeText(query))) {
      score += 5;
    }
    if (score > 0) {
      results.push({
        title,
        score,
        // Only the string tags that took part in matching are returned;
        // non-string entries were ignored and must not leak into results.
        tags: Array.isArray(document?.tags)
          ? document.tags.filter((tag) => typeof tag === "string")
          : [],
        matched: [...matched],
        snippet: snippet(body, tokens),
        citations: citationsFor(body, tokens),
      });
    }
  });

  results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return {
    query,
    tokens,
    total: results.length,
    results: results.slice(0, limit),
  };
}
