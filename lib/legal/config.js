const REQUIRED_FIELDS = {
  LEGAL_ENTITY_NAME: "name",
  LEGAL_ENTITY_ADDRESS: "address",
  LEGAL_CONTACT_EMAIL: "email",
  LEGAL_PUBLICATION_DIRECTOR: "director",
  LEGAL_HOST_NAME: "hostName",
  LEGAL_HOST_ADDRESS: "hostAddress",
};

function read(env, key) {
  return (env[key] || "").trim();
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function getLegalConfig(env = process.env) {
  const config = {
    name: read(env, "LEGAL_ENTITY_NAME"),
    form: read(env, "LEGAL_ENTITY_FORM"),
    address: read(env, "LEGAL_ENTITY_ADDRESS"),
    email: read(env, "LEGAL_CONTACT_EMAIL"),
    siret: read(env, "LEGAL_SIRET"),
    vat: read(env, "LEGAL_VAT"),
    director: read(env, "LEGAL_PUBLICATION_DIRECTOR"),
    hostName: read(env, "LEGAL_HOST_NAME"),
    hostAddress: read(env, "LEGAL_HOST_ADDRESS"),
    mediatorName: read(env, "LEGAL_MEDIATOR_NAME"),
    mediatorAddress: read(env, "LEGAL_MEDIATOR_ADDRESS"),
    mediatorUrl: read(env, "LEGAL_MEDIATOR_URL"),
    country: read(env, "LEGAL_COUNTRY") || "France",
    updatedAt: read(env, "LEGAL_UPDATED_AT"),
  };

  config.missing = Object.entries(REQUIRED_FIELDS)
    .filter(([, field]) => !config[field])
    .map(([key]) => key);
  config.configured = config.missing.length === 0;
  config.consumerMediationConfigured = Boolean(
    config.mediatorName &&
      config.mediatorAddress &&
      isHttpsUrl(config.mediatorUrl),
  );

  return config;
}

export const REQUIRED_KEYS = Object.freeze(Object.keys(REQUIRED_FIELDS));
