import "./globals.css";
import { cookies, headers } from "next/headers";
import AttributionCapture from "./attribution-capture.js";
import PwaRegister from "./pwa-register";
import WebVitalsReporter from "./web-vitals.js";
import LocaleProvider from "./locale-provider.js";
import { LOCALE_COOKIE, normalizeLocale, getLocaleDirection } from "../lib/i18n/locales.js";
import { getMessages } from "../lib/i18n/messages.js";
import { CONTENT_LOCALES } from "../lib/i18n/translated-routes.js";
import {
  OG_LOCALES,
  htmlLang,
  ogLocale as ogLocaleFor,
  skipToContentLabel,
} from "../lib/i18n/chrome.js";
import { getSiteUrl } from "../lib/site.js";
import { getSiteVerification } from "../lib/seo/verification.js";

async function resolveLocales() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const fromPath = headerStore.get("x-dahka-path-locale");
  const uiLocale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  // The path decides the language the page body is written in (/es, /pt, /en);
  // the cookie only picks among the UI locales the layout can render.
  const pathLocale = CONTENT_LOCALES.includes(fromPath) ? fromPath : "fr";
  const contentLocale = pathLocale === "fr" ? uiLocale : pathLocale;
  return { uiLocale, contentLocale };
}

export async function generateMetadata() {
  const { contentLocale } = await resolveLocales();
  const messages = getMessages(contentLocale);
  const og = ogLocaleFor(contentLocale);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: messages.meta.title,
    description: messages.meta.description,
    robots: { index: true, follow: true },
    verification: getSiteVerification(),
    openGraph: {
      title: messages.meta.title,
      description: messages.meta.description,
      url: "/",
      siteName: "DAHKA IA",
      locale: og,
      alternateLocale: Object.values(OG_LOCALES).filter((item) => item !== og),
      type: "website",
    },
    appleWebApp: { capable: true, title: "DAHKA", statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
    twitter: {
      card: "summary_large_image",
      title: messages.meta.title,
      description: messages.meta.description,
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08111f",
  colorScheme: "dark",
};

export default async function RootLayout({ children }) {
  const { uiLocale, contentLocale } = await resolveLocales();
  const messages = getMessages(uiLocale);

  return (
    <html lang={htmlLang(contentLocale)} dir={getLocaleDirection(contentLocale)}>
      <body>
        <a className="skip-link" href="#contenu">
          {skipToContentLabel(contentLocale, messages)}
        </a>
        <LocaleProvider locale={uiLocale} messages={messages}>
          <AttributionCapture />
          <PwaRegister />
          <WebVitalsReporter />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
