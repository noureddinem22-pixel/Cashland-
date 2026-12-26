import test from "node:test";
import assert from "node:assert/strict";
import { GUIDE_ARTICLES, GUIDE_SLUGS, getGuideArticle } from "../lib/guides/articles.js";

test("guides publish three unique FR articles with metadata", () => {
  assert.equal(GUIDE_ARTICLES.length, 3);
  assert.equal(new Set(GUIDE_SLUGS).size, 3);
  for (const article of GUIDE_ARTICLES) {
    assert.match(article.slug, /^[a-z0-9-]+$/);
    assert.ok(article.title.length > 20);
    assert.ok(article.metaTitle.length > 10);
    assert.ok(article.metaDescription.length > 50);
    assert.ok(article.keywords.length >= 3);
    assert.ok(article.lead.length > 50);
    assert.ok(article.sections.length >= 4);
    assert.equal(getGuideArticle(article.slug), article);
  }
  assert.equal(getGuideArticle("inconnu"), null);
});

test("guides stay honest: no invented results, proven prices only", () => {
  const text = JSON.stringify(GUIDE_ARTICLES);
  assert.match(text, /149 €/);
  assert.match(text, /14 contrôles/);
  assert.match(text, /navigateur/);
  assert.doesNotMatch(text, /augment\w+ (vos|les|des) ventes de \d/);
  assert.doesNotMatch(text, /\d+\s?% de (ventes|conversion|clients)/);
  assert.doesNotMatch(text, /en 2 minutes/);
});
