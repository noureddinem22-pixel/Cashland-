"use client";

import { usePathname, useRouter } from "next/navigation";
import { localeButtonLabel, applyLocaleCookie } from "../../lib/i18n/locales.js";
import { getTranslatedCluster } from "../../lib/i18n/translated-routes.js";

const OPTIONS = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
  { code: "ar", label: "العربية", name: "العربية" },
  { code: "dz", label: "دارجة DZ", name: "الدارجة الجزائرية" },
];

export default function PricingLocaleSwitcher({ locale, label }) {
  const router = useRouter();
  const pathname = usePathname();
  const active = String(locale || "")
    .toLowerCase()
    .split(/[-_]/)[0];

  function choose(next) {
    if (next === active) return;
    applyLocaleCookie(next);
    // A locale with its own indexable URL wins over the cookie: /ar/tarifs and
    // /en/pricing force their language, so reloading in place would show the
    // same copy under a different label. Locales without a URL (Darija) fall
    // back to the default path, where the cookie does drive the copy.
    const cluster = getTranslatedCluster(pathname);
    const target = cluster ? cluster[next] || cluster.fr : null;
    if (target && target !== pathname) router.push(target);
    else router.refresh();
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
