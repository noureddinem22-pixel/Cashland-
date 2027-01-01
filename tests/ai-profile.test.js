import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DECLARABLE_PROVIDERS,
  authHeadersFor,
  declarationSpec,
  isAcceptableEndpoint,
  isDeclared,
  resolveDeclaration,
} from "../lib/ai/providers/profile.js";
import { getProvider } from "../lib/ai/providers/catalog.js";
import { resolveProviderState } from "../lib/ai/providers/status.js";
import { isProbeable } from "../lib/ai/providers/probe.js";

const astra = getProvider("astra-6.3");
const COMPLETE = {
  ASTRA_BASE_URL: "https://astra.example/v1",
  ASTRA_MODEL: "astra-6.3",
  ASTRA_AUTH_STYLE: "bearer",
};

test("only Astra is currently declarable", () => {
  assert.deepEqual(Object.keys(DECLARABLE_PROVIDERS), ["astra-6.3"]);
  assert.ok(declarationSpec("astra-6.3"));
  assert.equal(declarationSpec("openai"), null);
});

test("an undeclared provider names every missing variable, in order", () => {
  const declaration = resolveDeclaration(astra, {});
  assert.equal(declaration.declared, false);
  assert.deepEqual(declaration.missing, [
    "ASTRA_BASE_URL",
    "ASTRA_MODEL",
    "ASTRA_AUTH_STYLE",
  ]);
  assert.equal(isDeclared(astra, {}), false);
  assert.equal(isProbeable(astra, {}), false);
});

test("a partial declaration is still not a declaration", () => {
  const partial = resolveDeclaration(astra, {
    ASTRA_BASE_URL: "https://astra.example/v1",
  });
  assert.equal(partial.declared, false);
  assert.deepEqual(partial.missing, ["ASTRA_MODEL", "ASTRA_AUTH_STYLE"]);
});

test("a complete declaration resolves to a verifiable profile", () => {
  const declaration = resolveDeclaration(astra, COMPLETE);
  assert.equal(declaration.declared, true);
  assert.equal(declaration.source, "declared");
  assert.equal(declaration.baseUrl, "https://astra.example/v1");
  assert.equal(declaration.model, "astra-6.3");
  assert.equal(declaration.authStyle, "bearer");
  assert.equal(declaration.shape, "openai_compatible");
  assert.equal(declaration.probe, "completion");
  assert.equal(isProbeable(astra, COMPLETE), true);
});

test("a declared endpoint must be HTTPS", () => {
  for (const url of [
    "http://astra.example/v1",
    "ftp://astra.example",
    "https://",
    "  ",
  ]) {
    const declaration = resolveDeclaration(astra, { ...COMPLETE, ASTRA_BASE_URL: url });
    assert.equal(declaration.declared, false, url);
  }
});

test("loopback HTTP is tolerated outside production and refused in production", () => {
  // This is what lets the chain be proven over a real socket in tests.
  assert.equal(isAcceptableEndpoint("http://127.0.0.1:8080/v1", "test"), true);
  assert.equal(isAcceptableEndpoint("http://localhost:8080/v1", "development"), true);
  assert.equal(isAcceptableEndpoint("http://127.0.0.1:8080/v1", "production"), false);
  assert.equal(isAcceptableEndpoint("http://localhost:8080/v1", "production"), false);
  // A non-loopback host is never accepted in clear text, in any environment.
  assert.equal(isAcceptableEndpoint("http://astra.example/v1", "test"), false);
  assert.equal(isAcceptableEndpoint("http://10.0.0.5/v1", "test"), false);
  assert.equal(isAcceptableEndpoint("https://astra.example/v1", "production"), true);
});

test("the auth style must be one the transport actually implements", () => {
  const unknown = resolveDeclaration(astra, {
    ...COMPLETE,
    ASTRA_AUTH_STYLE: "mutual-tls",
  });
  assert.equal(unknown.declared, false);
  assert.deepEqual(unknown.invalid, ["ASTRA_AUTH_STYLE"]);

  assert.equal(
    resolveDeclaration(astra, { ...COMPLETE, ASTRA_AUTH_STYLE: "x-api-key" }).authStyle,
    "x-api-key",
  );
  // Case and padding are tolerated, a wrong value is not.
  assert.equal(
    resolveDeclaration(astra, { ...COMPLETE, ASTRA_AUTH_STYLE: " Bearer " }).authStyle,
    "bearer",
  );
});

test("the declared auth style shapes the header, nothing more", () => {
  assert.deepEqual(authHeadersFor("bearer", "k"), { Authorization: "Bearer k" });
  assert.deepEqual(authHeadersFor("x-api-key", "k"), { "x-api-key": "k" });
});

test("a declared provider climbs from unconfirmed to connected only when probed", () => {
  const undeclared = resolveProviderState(astra, { env: {}, probe: null });
  assert.equal(undeclared.status, "unconfirmed");
  assert.equal(undeclared.reason, "PROVIDER_IDENTITY_UNCONFIRMED");
  assert.deepEqual(undeclared.missingDeclaration, [
    "ASTRA_BASE_URL",
    "ASTRA_MODEL",
    "ASTRA_AUTH_STYLE",
  ]);

  const declaredNotProbed = resolveProviderState(astra, {
    env: { ...COMPLETE, ASTRA_API_KEY: "k" },
    probe: null,
  });
  assert.equal(declaredNotProbed.status, "configured");
  assert.equal(declaredNotProbed.canInfer, false, "a declaration is not a connection");

  const probed = resolveProviderState(astra, {
    env: { ...COMPLETE, ASTRA_API_KEY: "k" },
    probe: { code: "PROVIDER_OK", ok: true, models: ["astra-6.3"] },
  });
  assert.equal(probed.status, "connected");
  assert.equal(probed.canInfer, true);
});

test("declaring without a key stays unconfigured, not connected", () => {
  const state = resolveProviderState(astra, { env: COMPLETE, probe: null });
  assert.equal(state.hasCredentials, false);
  assert.equal(state.status, "unconfigured");
  assert.equal(state.canInfer, false);
});

test("a known provider needs no declaration", () => {
  const declaration = resolveDeclaration(getProvider("openai"), {});
  assert.equal(declaration.declared, true);
  assert.equal(declaration.source, "catalog");
});
