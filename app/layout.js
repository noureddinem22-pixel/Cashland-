import "./globals.css";
import { cookies } from "next/headers";
import AttributionCapture from "./attribution-capture.js";
import PwaRegister from "./pwa-register";
import LocaleProvider from "./locale-provider.js";
import { LOCALE_COOKIE, normalizeLocale, getLocaleDirection } from "../lib/i18n/locales.js";
import { getMessages } from "../lib/i18n/messages.js";
import { getSiteUrl } from "../lib/site.js";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const ogLocale =
    locale === "en"
      ? "en_US"
      : locale === "ar"
        ? "ar_SA"
        : locale === "dz"
          ? "ar_DZ"
          : "fr_FR";
  return {
    metadataBase: new URL(getSiteUrl()),
    title: messages.meta.title,
    description: messages.meta.description,
    robots: { index: true, follow: true },
    openGraph: {
      title: messages.meta.title,
      description: messages.meta.description,
      url: "/",
      siteName: "DAHKA IA",
      locale: ogLocale,
      alternateLocale: ["fr_FR", "en_US", "ar_SA", "ar_DZ"].filter(
        (item) => item !== ogLocale,
      ),
      type: "website",
    },
    appleWebApp: { capable: true, title: "DAHKA", statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
    twitter: {
      card: "summary",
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
  const locale = await currentLocale();
  const messages = getMessages(locale);

  return (
    <html lang={locale === "dz" ? "ar-DZ" : locale} dir={getLocaleDirection(locale)}>
      <body>
        <a className="skip-link" href="#contenu">
          {messages.a11y.skipToContent}
        </a>
        <LocaleProvider locale={locale} messages={messages}>
          <AttributionCapture />
          <PwaRegister />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
