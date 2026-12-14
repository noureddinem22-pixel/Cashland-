import test from "node:test";
import assert from "node:assert/strict";
import { getLegalConfig, REQUIRED_KEYS } from "../lib/legal/config.js";

const COMPLETE = {
  LEGAL_ENTITY_NAME: "DAHKA",
  LEGAL_ENTITY_FORM: "Entreprise individuelle",
  LEGAL_ENTITY_ADDRESS: "1 rue de l'Exemple, 75000 Paris, France",
  LEGAL_CONTACT_EMAIL: "contact@dahka.test",
  LEGAL_SIRET: "00000000000000",
  LEGAL_VAT: "",
  LEGAL_PUBLICATION_DIRECTOR: "Noureddine M.",
  LEGAL_HOST_NAME: "Vercel Inc.",
  LEGAL_HOST_ADDRESS: "1 Example Street, Example City",
  LEGAL_COUNTRY: "France",
  LEGAL_UPDATED_AT: "2026-12-14",
};

test("legal configuration is closed until every required field is set", () => {
  const config = getLegalConfig({});
  assert.equal(config.configured, false);
  assert.deepEqual(config.missing, REQUIRED_KEYS);
});

test("a single missing field keeps the pages closed", () => {
  const env = { ...COMPLETE };
  delete env.LEGAL_HOST_ADDRESS;
  const config = getLegalConfig(env);
  assert.equal(config.configured, false);
  assert.deepEqual(config.missing, ["LEGAL_HOST_ADDRESS"]);
});

test("blank values do not count as configured", () => {
  const config = getLegalConfig({ ...COMPLETE, LEGAL_CONTACT_EMAIL: "   " });
  assert.equal(config.configured, false);
  assert.deepEqual(config.missing, ["LEGAL_CONTACT_EMAIL"]);
});

test("complete configuration exposes trimmed values", () => {
  const config = getLegalConfig({
    ...COMPLETE,
    LEGAL_ENTITY_NAME: "  DAHKA  ",
    LEGAL_COUNTRY: "",
  });
  assert.equal(config.configured, true);
  assert.deepEqual(config.missing, []);
  assert.equal(config.name, "DAHKA");
  assert.equal(config.country, "France");
  assert.equal(config.updatedAt, "2026-12-14");
});
