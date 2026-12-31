import { createHash, randomBytes } from "node:crypto";

export const RECOVERY_TOKEN_TTL_MINUTES = 30;
export const RECOVERY_COOLDOWN_MINUTES = 5;

const TOKEN_BYTES = 32;
// base64url of 32 bytes is always 43 characters.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function hashRecoveryToken(token) {
  return createHash("sha256").update(String(token), "utf8").digest("hex");
}

export function createRecoveryToken() {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: hashRecoveryToken(token) };
}

export function isValidRecoveryToken(token) {
  return typeof token === "string" && TOKEN_PATTERN.test(token);
}

export function recoveryExpiry(now = Date.now()) {
  return new Date(now + RECOVERY_TOKEN_TTL_MINUTES * 60 * 1000);
}

export function recoveryCooldownStart(now = Date.now()) {
  return new Date(now - RECOVERY_COOLDOWN_MINUTES * 60 * 1000);
}

export function buildRecoveryLink({ siteUrl, token }) {
  const base = String(siteUrl || "").replace(/\/+$/, "");
  return `${base}/api/billing/recover/verify?token=${encodeURIComponent(token)}`;
}

export function normalizeRecoveryLocale(locale) {
  return String(locale || "")
    .toLowerCase()
    .startsWith("en")
    ? "en"
    : "fr";
}

const COPY = {
  fr: {
    subject: "Votre lien de récupération DAHKA",
    lines: (link, minutes) => [
      "Vous avez demandé à récupérer l'accès à votre abonnement DAHKA.",
      `Ouvrez ce lien dans les ${minutes} minutes : ${link}`,
      "Le lien ne fonctionne qu'une seule fois.",
      "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre accès reste inchangé.",
      "Les licences achetées manuellement ne peuvent pas être renvoyées automatiquement ; répondez à cet e-mail avec votre référence de commande.",
    ],
  },
  en: {
    subject: "Your DAHKA recovery link",
    lines: (link, minutes) => [
      "You asked to recover access to your DAHKA subscription.",
      `Open this link within ${minutes} minutes: ${link}`,
      "The link works only once.",
      "If you did not request this, ignore this e-mail: your access is unchanged.",
      "Manually issued licences cannot be re-sent automatically; reply to this e-mail with your order reference.",
    ],
  },
};

export function buildRecoveryEmail({
  locale,
  link,
  minutes = RECOVERY_TOKEN_TTL_MINUTES,
}) {
  const copy = COPY[normalizeRecoveryLocale(locale)];
  return {
    subject: copy.subject,
    text: copy.lines(link, minutes).join("\n\n"),
  };
}
