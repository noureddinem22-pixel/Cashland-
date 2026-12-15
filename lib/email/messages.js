const TEMPLATES = Object.freeze({
  fr: Object.freeze({
    welcome: Object.freeze({
      subject: "Votre accès Pro est actif — DAHKA IA",
      body: "Bonjour,\n\nVotre paiement est confirmé et votre accès Pro est actif.\n\nPour activer le même accès sur un autre appareil, ouvrez {pricingUrl} et utilisez votre clé d'activation.\n\nGérer ou annuler votre abonnement : {pricingUrl}.\n\nBesoin d'aide ? {salesEmail}\n\n— DAHKA IA",
    }),
    payment_failed: Object.freeze({
      subject: "Paiement refusé — votre accès Pro DAHKA IA",
      body: "Bonjour,\n\nLe paiement de votre abonnement DAHKA IA n'a pas abouti. Votre accès reste actif pendant {graceDays} jours.\n\nMettez à jour votre moyen de paiement depuis {pricingUrl} pour éviter la coupure. Prochain essai : {nextAttempt}.\n\n— DAHKA IA",
    }),
    trial_ending: Object.freeze({
      subject: "Votre essai DAHKA IA se termine bientôt",
      body: "Bonjour,\n\nVotre essai DAHKA IA se termine le {trialEnd}. Pour conserver l'accès Pro, choisissez un abonnement sur {pricingUrl}.\n\n— DAHKA IA",
    }),
    winback: Object.freeze({
      subject: "Votre abonnement DAHKA IA est terminé",
      body: "Bonjour,\n\nVotre abonnement a pris fin et votre accès Pro est désactivé. Vous pouvez reprendre à tout moment sur {pricingUrl}.\n\n— DAHKA IA",
    }),
  }),
  en: Object.freeze({
    welcome: Object.freeze({
      subject: "Your Pro access is active — DAHKA IA",
      body: "Hello,\n\nYour payment is confirmed and your Pro access is active.\n\nTo activate the same access on another device, open {pricingUrl} and use your activation key.\n\nManage or cancel your subscription: {pricingUrl}.\n\nNeed help? {salesEmail}\n\n— DAHKA IA",
    }),
    payment_failed: Object.freeze({
      subject: "Payment failed — your DAHKA IA Pro access",
      body: "Hello,\n\nYour DAHKA IA subscription payment did not go through. Your access remains active for {graceDays} days.\n\nUpdate your payment method from {pricingUrl} to avoid interruption. Next attempt: {nextAttempt}.\n\n— DAHKA IA",
    }),
    trial_ending: Object.freeze({
      subject: "Your DAHKA IA trial is ending soon",
      body: "Hello,\n\nYour DAHKA IA trial ends on {trialEnd}. To keep Pro access, choose a subscription on {pricingUrl}.\n\n— DAHKA IA",
    }),
    winback: Object.freeze({
      subject: "Your DAHKA IA subscription has ended",
      body: "Hello,\n\nYour subscription has ended and Pro access is disabled. You can restart at any time on {pricingUrl}.\n\n— DAHKA IA",
    }),
  }),
  ar: Object.freeze({
    welcome: Object.freeze({
      subject: "وصول Pro الخاص بك نشط — DAHKA IA",
      body: "مرحبًا،\n\nتم تأكيد الدفع ووصول Pro الخاص بك نشط.\n\nلتفعيل نفس الوصول على جهاز آخر، افتح {pricingUrl} واستخدم مفتاح التنشيط.\n\nإدارة اشتراكك أو إلغاؤه: {pricingUrl}.\n\nتحتاج مساعدة؟ {salesEmail}\n\n— DAHKA IA",
    }),
    payment_failed: Object.freeze({
      subject: "فشل الدفع — وصول Pro الخاص بك في DAHKA IA",
      body: "مرحبًا،\n\nلم تتم عملية دفع اشتراك DAHKA IA. يبقى وصولك نشطًا لمدة {graceDays} أيام.\n\nحدّث وسيلة الدفع من {pricingUrl} لتجنب الانقطاع. المحاولة التالية: {nextAttempt}.\n\n— DAHKA IA",
    }),
    trial_ending: Object.freeze({
      subject: "تجربتك في DAHKA IA تنتهي قريبًا",
      body: "مرحبًا،\n\nتنتهي تجربتك في DAHKA IA بتاريخ {trialEnd}. للحفاظ على وصول Pro، اختر اشتراكًا على {pricingUrl}.\n\n— DAHKA IA",
    }),
    winback: Object.freeze({
      subject: "انتهى اشتراكك في DAHKA IA",
      body: "مرحبًا،\n\nانتهى اشتراكك وتم تعطيل وصول Pro. يمكنك البدء من جديد في أي وقت على {pricingUrl}.\n\n— DAHKA IA",
    }),
  }),
});

export const EMAIL_TEMPLATES = Object.freeze([
  "welcome",
  "payment_failed",
  "trial_ending",
  "winback",
]);

export const EMAIL_LOCALES = Object.freeze(["fr", "en", "ar"]);

export function normalizeEmailLocale(value) {
  const base = String(value || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return EMAIL_LOCALES.includes(base) ? base : "fr";
}

function format(template, values) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value ?? "")),
    template,
  );
}

export function renderEmail({ template, locale, data = {} }) {
  const normalized = normalizeEmailLocale(locale);
  const messages = TEMPLATES[normalized] || TEMPLATES.fr;
  const entry = messages[template];
  if (!entry) return null;
  const noNextAttempt =
    normalized === "en"
      ? "not scheduled"
      : normalized === "ar"
        ? "غير مجدول"
        : "non planifié";
  const values = {
    pricingUrl: data.pricingUrl || "",
    salesEmail: data.salesEmail || "",
    graceDays: data.graceDays ?? "",
    nextAttempt: data.nextAttempt || noNextAttempt,
    trialEnd: data.trialEnd || "",
  };
  return {
    locale: normalized,
    template,
    subject: format(entry.subject, values),
    text: format(entry.body, values),
  };
}
