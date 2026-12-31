import Link from "next/link";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale } from "../lib/i18n/locales.js";
import { getMessages } from "../lib/i18n/messages.js";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const messages = getMessages(await currentLocale());
  // Next already emits `noindex` for a 404, but the root layout emits
  // `index, follow`; declaring it here keeps every robots tag on the page
  // consistent instead of leaving a conflicting pair.
  return {
    title: messages.notFound.title,
    robots: { index: false, follow: true },
  };
}

export default async function NotFound() {
  const messages = getMessages(await currentLocale());
  const copy = messages.notFound;

  return (
    <main id="contenu" tabIndex={-1} className="shell marketing">
      <article className="marketing-body">
        <p className="eyebrow">404</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.body}</p>
        <p>
          <Link className="plan-cta" href="/">
            {copy.home}
          </Link>{" "}
          <Link className="plan-cta secondary" href="/outils">
            {copy.tools}
          </Link>{" "}
          <Link className="plan-cta secondary" href="/pricing">
            {copy.pricing}
          </Link>
        </p>
      </article>
    </main>
  );
}
