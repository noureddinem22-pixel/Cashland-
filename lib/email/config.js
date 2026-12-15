function validWebhookUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.hostname === "localhost") {
      return url.toString();
    }
  } catch {
    return "";
  }
  return "";
}

export function getEmailConfig(env = process.env) {
  const enabled = env.EMAILS_ENABLED === "true";
  const url = validWebhookUrl(env.EMAIL_WEBHOOK_URL);
  const from = (env.EMAIL_FROM || "").trim();
  return {
    enabled,
    url,
    token: (env.EMAIL_WEBHOOK_TOKEN || "").trim(),
    from,
    replyTo: (env.EMAIL_REPLY_TO || env.BILLING_SALES_EMAIL || "").trim(),
    configured: enabled && Boolean(url) && Boolean(from),
  };
}
