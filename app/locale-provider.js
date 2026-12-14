"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, normalizeLocale } from "../lib/i18n/locales.js";

const I18nContext = createContext({ locale: DEFAULT_LOCALE, messages: {} });

export default function LocaleProvider({ locale, messages, children }) {
  const value = useMemo(
    () => ({ locale: normalizeLocale(locale), messages }),
    [locale, messages],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
