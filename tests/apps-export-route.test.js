import test from "node:test";
import assert from "node:assert/strict";

import { POST } from "../app/api/apps/export/route.js";

const ORIGIN = "https://example.test";
const DREAMING = {
  app: "dreaming",
  input: {
    query: "darija",
    documents: [
      {
        title: "Assistant darija",
        tags: ["darija"],
        body: "DAHKA répond en darija algérienne.",
      },
    ],
  },
  format: "json",
};

function req(body, { origin = ORIGIN } = {}) {
  return new Request(`${ORIGIN}/api/apps/export`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-host": "example.test",
      ...(origin ? { origin } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("exports a JSON attachment with citations", async () => {
  const response = await POST(req(DREAMING));

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);
  assert.match(
    response.headers.get("content-disposition"),
    /^attachment; filename="dahka-dreaming-\d{8}-\d{6}\.json"$/,
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-request-id"));

  const body = await response.json();
  assert.equal(body.app, "dreaming");
  assert.equal(body.result.total, 1);
  assert.ok(body.result.results[0].citations.length > 0);
});

test("exports a CSV attachment", async () => {
  const response = await POST(req({ ...DREAMING, format: "csv" }));

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/csv/);
  const text = await response.text();
  assert.match(text, /"total","1"/);
});

test("rejects cross-origin export requests", async () => {
  const response = await POST(req(DREAMING, { origin: "https://evil.test" }));

  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("maps export failures to stable codes", async () => {
  const unknown = await POST(req({ ...DREAMING, app: "nope" }));
  assert.equal(unknown.status, 404);
  assert.equal((await unknown.json()).code, "UNKNOWN_APP");

  const format = await POST(req({ ...DREAMING, format: "xml" }));
  assert.equal(format.status, 400);
  assert.equal((await format.json()).code, "UNKNOWN_FORMAT");

  const invalid = await POST(req({ ...DREAMING, input: { query: "!!!" } }));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).code, "INVALID_INPUT");

  const badJson = await POST(req("{not json"));
  assert.equal(badJson.status, 400);
  assert.equal((await badJson.json()).code, "INVALID_JSON");
});

test("rejects an oversized export body", async () => {
  const response = await POST(
    req({ ...DREAMING, input: { query: "x".repeat(70 * 1024) } }),
  );
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, "REQUEST_TOO_LARGE");
});
