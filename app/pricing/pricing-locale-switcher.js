"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "../../lib/i18n/locales.js";

const OPTIONS = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
  { code: "ar", label: "AR", name: "العربية" },
];

function pricingLocaleCookie(locale, secure) {
  const parts = [
    `${LOCALE_COOKIE}=${locale}`,
    "Path=/",
    `Max-Age=${LOCALE_COOKIE_MAX_AGE}`,
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export default function PricingLocaleSwitcher({ locale, label }) {
  const router = useRouter();
  const active = String(locale || "")
    .toLowerCase()
    .split(/[-_]/)[0];

  function choose(next) {
    if (next === active) return;
    document.cookie = pricingLocaleCookie(next, window.location.protocol === "https:");
    router.refresh();
  }

  return (
    <div className="locale-switcher" role="group" aria-label={label}>
      {OPTIONS.map((option) => (
        <button
          key={option.code}
          type="button"
          className={option.code === active ? "active" : undefined}
          aria-pressed={option.code === active}
          aria-label={option.name}
          title={option.name}
          onClick={() => choose(option.code)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
