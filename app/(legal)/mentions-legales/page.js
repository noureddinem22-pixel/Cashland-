import Link from "next/link";
import { cookies, headers } from "next/headers";
import { getLegalConfig } from "../../../lib/legal/config.js";
import { resolveLegalLocale } from "../../../lib/legal/locale.js";
import { formatText, legalMessages } from "../../../lib/legal/messages.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mentions légales — DAHKA IA",
  alternates: { canonical: "/mentions-legales" },
  robots: { index: true, follow: true },
};

export default async function MentionsLegalesPage() {
  const [requestCookies, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const legal = getLegalConfig();
  const locale = resolveLegalLocale(requestCookies, requestHeaders);
  const { layout, mentions } = legalMessages(locale);
  const isFrance = legal.country.toLowerCase() === "france";
  const disputes = isFrance
    ? mentions.disputesFrance
    : formatText(mentions.disputesOther, { country: legal.country });

  return (
    <article className="legal-body">
      <h1>{mentions.title}</h1>
      {legal.updatedAt ? (
        <p className="updated">
          {layout.updatedPrefix} {legal.updatedAt}
        </p>
      ) : null}
      <p>{mentions.intro}</p>

      <h2>{mentions.publisherHeading}</h2>
      <p>
        <strong>{legal.name}</strong>
        {legal.form ? ` — ${legal.form}` : ""}
        <br />
        {legal.address}
        <br />
        {legal.country}
      </p>
      {legal.siret ? (
        <p>
          {mentions.siretLabel} {legal.siret}
        </p>
      ) : null}
      {legal.vat ? (
        <p>
          {mentions.vatLabel} {legal.vat}
        </p>
      ) : null}
      <p>
        {mentions.contactLabel}{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>
      </p>

      <h2>{mentions.directorHeading}</h2>
      <p>{legal.director}</p>

      <h2>{mentions.hostHeading}</h2>
      <p>
        {legal.hostName}
        <br />
        {legal.hostAddress}
      </p>

      <h2>{mentions.serviceHeading}</h2>
      <p>{mentions.serviceBody}</p>

      <h2>{mentions.ipHeading}</h2>
      <p>{mentions.ipBody}</p>

      <h2>{mentions.privacyHeading}</h2>
      <p>
        {mentions.privacyPrefix}
        <Link href="/confidentialite">{mentions.privacyLink}</Link>
        {mentions.privacySuffix}
      </p>

      <h2>{mentions.disputesHeading}</h2>
      <p>{disputes}</p>
      {legal.consumerMediationConfigured ? (
        <p>
          {mentions.mediatorLabel} {legal.mediatorName}
          <br />
          {legal.mediatorAddress}
          <br />
          <a href={legal.mediatorUrl} rel="noopener noreferrer">
            {legal.mediatorUrl}
          </a>
        </p>
      ) : null}
    </article>
  );
}
