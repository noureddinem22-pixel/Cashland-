"use client";

import { useRouter } from "next/navigation";
import { localeButtonLabel, localeCookie } from "../../lib/i18n/locales.js";

const OPTIONS = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
  { code: "ar", label: "العربية", name: "العربية" },
  { code: "dz", label: "دارجة DZ", name: "الدارجة الجزائرية" },
];

export default function PricingLocaleSwitcher({ locale, label }) {
  const router = useRouter();
  const active = String(locale || "")
    .toLowerCase()
    .split(/[-_]/)[0];

  function choose(next) {
    if (next === active) return;
    document.cookie = localeCookie(next, { secure: window.location.protocol === "https:" });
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
          aria-label={localeButtonLabel(option.label, option.name)}
          title={option.name}
          onClick={() => choose(option.code)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
