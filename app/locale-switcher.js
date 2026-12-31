"use client";

import { useRouter } from "next/navigation";
import {
  SUPPORTED_LOCALES,
  localeButtonLabel,
  localeCookie,
} from "../lib/i18n/locales.js";
import { useI18n } from "./locale-provider.js";

const LABELS = { fr: "FR", en: "EN", ar: "العربية", dz: "دارجة DZ" };

export default function LocaleSwitcher() {
  const { locale, messages } = useI18n();
  const router = useRouter();

  function choose(next) {
    if (next === locale) return;
    const secure = window.location.protocol === "https:";
    document.cookie = localeCookie(next, { secure });
    router.refresh();
  }

  return (
    <div className="locale-switcher" role="group" aria-label={messages.locale.label}>
      {SUPPORTED_LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          className={code === locale ? "active" : undefined}
          aria-pressed={code === locale}
          aria-label={localeButtonLabel(LABELS[code], messages.locale[code])}
          title={messages.locale[code]}
          onClick={() => choose(code)}
        >
          {LABELS[code]}
        </button>
      ))}
    </div>
  );
}
