import test from "node:test";
import assert from "node:assert/strict";
import {
  ATTRIBUTION_COOKIE,
  attributionCookie,
  parseAttributionCookie,
  readAttributionCookie,
  sanitizeAttribution,
} from "../lib/attribution.js";

test("attribution keeps only safe campaign parameters", () => {
  const clean = sanitizeAttribution({
    utm_source: "tiktok",
    utm_medium: "social",
    utm_campaign: "launch_2026",
    utm_content: "video-1",
    utm_term: "darija",
    ref: "creator42",
    email: "user@example.com",
    utm_source_extra: "nope",
    bad: "<script>",
  });
  assert.deepEqual(clean, {
    utm_source: "tiktok",
    utm_medium: "social",
    utm_campaign: "launch_2026",
    utm_content: "video-1",
    utm_term: "darija",
    ref: "creator42",
  });
});

test("attribution trims values and rejects unsafe characters", () => {
  assert.deepEqual(
    sanitizeAttribution({
      utm_source: "  tiktok  ",
      utm_medium: "paid social",
      utm_campaign: "https://evil.test",
      ref: "ok.ref-1",
    }),
    { utm_source: "tiktok", ref: "ok.ref-1" },
  );
  assert.deepEqual(sanitizeAttribution(null), {});
  assert.deepEqual(sanitizeAttribution("nope"), {});
});

test("attribution cookie round-trips and can be secure", () => {
  const cookie = attributionCookie(
    { utm_source: "tiktok", utm_campaign: "launch" },
    { secure: true },
  );
  assert.match(cookie, new RegExp(`^${ATTRIBUTION_COOKIE}=`));
  assert.match(cookie, /; Path=\//);
  assert.match(cookie, /; SameSite=Lax/);
  assert.match(cookie, /; Secure$/);
  const raw = cookie.split(";")[0].slice(ATTRIBUTION_COOKIE.length + 1);
  assert.deepEqual(parseAttributionCookie(raw), {
    utm_source: "tiktok",
    utm_campaign: "launch",
  });
});

test("empty or malformed attribution cookies degrade safely", () => {
  assert.equal(attributionCookie({}), "");
  assert.deepEqual(parseAttributionCookie(""), {});
  assert.deepEqual(parseAttributionCookie("%E0%A4%A"), {});
  assert.deepEqual(parseAttributionCookie("not-json"), {});
});

test("attribution is read from a cookie header without touching other cookies", () => {
  const header = [
    "dahka_locale=fr",
    `${ATTRIBUTION_COOKIE}=${encodeURIComponent(
      JSON.stringify({ utm_source: "tiktok", ref: "creator42" }),
    )}`,
    "dahka_currency=eur",
  ].join("; ");
  assert.deepEqual(readAttributionCookie(header), {
    utm_source: "tiktok",
    ref: "creator42",
  });
  assert.deepEqual(readAttributionCookie("dahka_locale=fr"), {});
  assert.deepEqual(readAttributionCookie(undefined), {});
});
