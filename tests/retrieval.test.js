import test from "node:test";
import assert from "node:assert/strict";

import { chunkText, searchWithCitations, tokenize } from "../lib/retrieval/retriever.js";

const DOCUMENTS = [
  {
    title: "Assistant darija pour le support",
    tags: ["darija", "support", "assistant"],
    body: "DAHKA répond en darija algérienne pour les équipes support. La réponse cite la source.",
  },
  {
    title: "Tarifs Pro et Business",
    tags: ["tarifs", "pro", "business"],
    body: "Le plan Pro couvre 100 messages par jour. Le plan Business monte à 500 messages.",
  },
  {
    title: "Procédure de remboursement",
    tags: ["support", "remboursement"],
    body: "Un remboursement est possible sous 14 jours. Le support traite la demande.",
  },
];

test("tokenize removes accents and stopwords", () => {
  assert.deepEqual(tokenize("Le café à Paris"), ["cafe", "paris"]);
  assert.deepEqual(tokenize("!!! ???"), []);
});

test("chunkText splits long text with bounded overlap", () => {
  const text =
    Array.from({ length: 80 }, (_, index) => `phrase ${index}`).join(". ") + ".";
  const chunks = chunkText(text, { maxChars: 120, overlap: 20 });
  assert.ok(chunks.length > 1);
  assert.equal(chunks[0].index, 0);
  assert.ok(chunks.every((chunk) => chunk.text.length <= 120));
  assert.ok(chunks[1].start < chunks[0].end);
  assert.equal(chunkText("   ").length, 0);
});

test("searchWithCitations ranks the best document and returns citations", () => {
  const result = searchWithCitations({ query: "darija support", documents: DOCUMENTS });
  assert.ok(result.total >= 1);
  assert.equal(result.results[0].title, "Assistant darija pour le support");
  assert.ok(result.results[0].score > 0);
  assert.ok(result.results[0].citations.length > 0);
  assert.match(result.results[0].citations[0].text.toLowerCase(), /darija/);
  assert.ok(result.corpus.chunks >= 3);
});

test("searchWithCitations handles Arabic queries", () => {
  const result = searchWithCitations({
    query: "الدارجة الجزائرية",
    documents: [
      {
        title: "دليل الدارجة الجزائرية",
        body: "الدارجة الجزائرية تستعمل في المحادثات اليومية.",
      },
    ],
  });
  assert.equal(result.total, 1);
  assert.ok(result.results[0].citations.length > 0);
});

test("searchWithCitations is deterministic and fails closed", () => {
  const first = searchWithCitations({
    query: "support remboursement",
    documents: DOCUMENTS,
  });
  const second = searchWithCitations({
    query: "support remboursement",
    documents: DOCUMENTS,
  });
  assert.deepEqual(first, second);

  const empty = searchWithCitations({ query: "!!!", documents: DOCUMENTS });
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.tokens, []);

  const invalid = searchWithCitations({
    query: "darija",
    documents: [null, {}, { title: "", body: "" }],
  });
  assert.equal(invalid.total, 0);
  assert.equal(invalid.corpus.chunks, 0);
});
