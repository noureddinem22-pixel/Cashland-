import test from "node:test";
import assert from "node:assert/strict";
import { GUIDE_SLUGS } from "../lib/guides/articles.js";
import {
  GUIDE_ARTICLES_EN,
  GUIDE_SLUGS_EN,
  getGuideArticleEn,
  getGuideEnSlugForFr,
} from "../lib/guides/articles-en.js";

test("english guides mirror the three FR articles with hreflang pairing", () => {
  assert.equal(GUIDE_ARTICLES_EN.length, 3);
  assert.equal(new Set(GUIDE_SLUGS_EN).size, 3);
  for (const article of GUIDE_ARTICLES_EN) {
    assert.match(article.slug, /^[a-z0-9-]+$/);
    assert.ok(GUIDE_SLUGS.includes(article.frSlug), article.frSlug);
    assert.equal(getGuideEnSlugForFr(article.frSlug), article.slug);
    assert.ok(article.title.length > 20);
    assert.ok(article.metaDescription.length > 50);
    assert.ok(article.keywords.length >= 3);
    assert.ok(article.sections.length >= 4);
    assert.equal(getGuideArticleEn(article.slug), article);
  }
  assert.equal(getGuideArticleEn("unknown"), null);
  assert.equal(getGuideEnSlugForFr("inconnu"), null);
});

test("english guides stay honest: no invented results, proven prices only", () => {
  const text = JSON.stringify(GUIDE_ARTICLES_EN);
  assert.match(text, /€149/);
  assert.match(text, /14 checks/);
  assert.match(text, /browser/);
  assert.doesNotMatch(text, /increase\w* (your|sales)[^.]*\d+\s?%/i);
  assert.doesNotMatch(text, /\d+\s?% (more|increase)/i);
  assert.doesNotMatch(text, /in 2 minutes/);
});
