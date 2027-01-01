export const LEGAL_CONSENT_VERSION = "2026-12-24";

export function validateCheckoutConsent(body, { now = new Date() } = {}) {
  const withdrawalWaiverAccepted = body?.withdrawalWaiverAccepted === true;
  const termsAccepted = body?.termsAccepted === true;

  if (!withdrawalWaiverAccepted || !termsAccepted) {
    return {
      ok: false,
      code: "WITHDRAWAL_WAIVER_REQUIRED",
      message:
        "L'acceptation des CGV/CGU et la renonciation expresse au droit de rétractation (article L221-28 du Code de la consommation) sont obligatoires avant paiement.",
    };
  }

  const rawVersion =
    typeof body?.legalConsentVersion === "string"
      ? body.legalConsentVersion
          .trim()
          .replace(/[^a-zA-Z0-9._-]/g, "")
          .slice(0, 32)
      : "";
  const acceptedAt =
    now instanceof Date && Number.isFinite(now.getTime())
      ? now.toISOString()
      : new Date().toISOString();

  return {
    ok: true,
    consent: {
      withdrawalWaiverAccepted: true,
      termsAccepted: true,
      version: rawVersion || LEGAL_CONSENT_VERSION,
      acceptedAt,
    },
  };
}

export function consentToMetadata(consent) {
  if (!consent?.withdrawalWaiverAccepted || !consent?.termsAccepted) {
    return {};
  }
  return {
    l221_28_waiver_accepted: "true",
    l221_28_waiver_timestamp: String(consent.acceptedAt || new Date().toISOString()),
    terms_accepted: "true",
    legal_consent_version: String(consent.version || LEGAL_CONSENT_VERSION),
  };
}
