import test from "node:test";
import assert from "node:assert/strict";
import {
  APPS,
  APP_CATEGORIES,
  APP_SLUGS,
  getApp,
  listApps,
} from "../lib/apps/registry.js";
import { APPS_MESSAGES, getAppMessages } from "../lib/apps/messages.js";
import {
  APP_STATUSES,
  getAppStatus,
  summarizeStatuses,
} from "../lib/apps/status.js";

const LOCALES = ["fr", "en"];
const FIELD_TYPES = ["text", "textarea", "number", "select", "json"];

function flatten(value, prefix = "") {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) => flatten(entry, `${prefix}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.keys(value).flatMap((key) =>
      flatten(value[key], prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

test("the suite exposes twelve unique applications", () => {
  assert.equal(APPS.length, 12);
  assert.equal(new Set(APP_SLUGS).size, 12);
  assert.equal(new Set(APPS.map((app) => app.key)).size, 12);
  assert.deepEqual(listApps().map((app) => app.slug), [...APP_SLUGS]);
});

test("every application declares a valid category, action and fields", () => {
  for (const app of APPS) {
    assert.ok(APP_CATEGORIES.includes(app.category), `${app.slug} category`);
    assert.ok(app.action.length > 2, `${app.slug} action`);
    assert.ok(app.fields.length >= 1, `${app.slug} fields`);
    const names = new Set();
    for (const field of app.fields) {
      assert.ok(FIELD_TYPES.includes(field.type), `${app.slug}.${field.name} type`);
      assert.ok(!names.has(field.name), `${app.slug}.${field.name} duplicate`);
      names.add(field.name);
      if (field.type === "select") {
        assert.ok(Array.isArray(field.options) && field.options.length >= 2);
        assert.ok(field.options.includes(field.defaultValue));
      }
      if (field.type === "number") {
        assert.equal(typeof field.defaultValue, "number");
        assert.ok(field.defaultValue >= field.min);
        assert.ok(field.defaultValue <= field.max);
      }
      if (field.type === "json") {
        assert.ok(field.defaultValue !== undefined);
      }
    }
  }
});

test("French and English application copy expose the same keys", () => {
  const frKeys = flatten(APPS_MESSAGES.fr).sort();
  const enKeys = flatten(APPS_MESSAGES.en).sort();
  assert.deepEqual(enKeys, frKeys);
});

test("every application and field has complete copy in both locales", () => {
  for (const locale of LOCALES) {
    const messages = getAppMessages(locale);
    assert.ok(messages.title.length > 3);
    assert.ok(messages.intro.length > 40);
    for (const app of APPS) {
      const copy = messages.apps[app.key];
      assert.ok(copy, `${locale}.${app.key}`);
      assert.ok(copy.name.length > 2, `${locale}.${app.key}.name`);
      assert.ok(copy.tagline.length > 10, `${locale}.${app.key}.tagline`);
      assert.ok(copy.capability.length > 40, `${locale}.${app.key}.capability`);
      assert.ok(copy.note.length > 10, `${locale}.${app.key}.note`);
      assert.ok(messages.categories[app.category], `${locale}.${app.category}`);
      for (const field of app.fields) {
        assert.ok(messages.fields[field.name], `${locale}.fields.${field.name}`);
        if (field.type === "select") {
          for (const option of field.options) {
            assert.ok(messages.options[option], `${locale}.options.${option}`);
          }
        }
      }
    }
  }
});

test("unknown locales fall back to French copy", () => {
  assert.equal(getAppMessages("de").title, APPS_MESSAGES.fr.title);
  assert.equal(getAppMessages("en").title, APPS_MESSAGES.en.title);
});

test("getApp resolves known slugs only", () => {
  assert.equal(getApp("dreaming").key, "dreaming");
  assert.equal(getApp("unknown"), null);
  assert.equal(getApp(""), null);
});

test("application status is deterministic and environment aware", () => {
  assert.deepEqual(APP_STATUSES, ["ready", "degraded", "blocked"]);
  assert.equal(getAppStatus("clic-dino", {}).status, "degraded");
  assert.equal(
    getAppStatus("clic-dino", { CLIC_DINO_FEED_URL: "https://feed.example" }).status,
    "ready",
  );
  assert.equal(getAppStatus("dreaming", {}).status, "ready");
  assert.equal(getAppStatus("unknown", {}), null);
  const counts = summarizeStatuses(APP_SLUGS, {});
  assert.equal(counts.ready + counts.degraded + counts.blocked, 12);
  assert.equal(counts.degraded, 1);
});
