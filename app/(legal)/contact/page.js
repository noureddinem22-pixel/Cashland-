import Link from "next/link";
import { cookies, headers } from "next/headers";
import { getBillingConfig } from "../../../lib/billing/config.js";
import { getLegalConfig } from "../../../lib/legal/config.js";
import { resolveLegalLocale } from "../../../lib/legal/locale.js";
import {
  formatText,
  legalMessages,
  providerLabel,
} from "../../../lib/legal/messages.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact — DAHKA IA",
  alternates: { canonical: "/contact" },
  robots: { index: true, follow: true },
};

export default async function ContactPage() {
  const [requestCookies, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const legal = getLegalConfig();
  const billing = getBillingConfig();
  const locale = resolveLegalLocale(requestCookies, requestHeaders);
  const { contact } = legalMessages(locale);
  const provider = providerLabel(billing.provider);

  return (
    <article className="legal-body">
      <h1>{contact.title}</h1>
      <p>
        {contact.introPrefix}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>
        {contact.introSuffix}
      </p>

      <h2>{contact.supportHeading}</h2>
      <p>{contact.supportBody}</p>

      <h2>{contact.billingHeading}</h2>
      <p>
        {billing.ready
          ? formatText(contact.billingBody, { provider })
          : contact.billingDisabledBody}
      </p>

      <h2>{contact.linksHeading}</h2>
      <p>
        {contact.linksPrefix}
        <Link href="/mentions-legales">{contact.mentions}</Link>,{" "}
        <Link href="/cgv">{contact.cgv}</Link>
        {contact.linksAnd}
        <Link href="/confidentialite">{contact.privacy}</Link>
        {contact.linksSuffix}
      </p>
    </article>
  );
}
