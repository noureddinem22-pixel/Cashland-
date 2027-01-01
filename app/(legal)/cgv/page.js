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
  title: "Conditions générales de vente et d'utilisation — DAHKA IA",
  alternates: { canonical: "/cgv" },
  robots: { index: true, follow: true },
};

export default async function CgvPage() {
  const [requestCookies, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const legal = getLegalConfig();
  const billing = getBillingConfig();
  const locale = resolveLegalLocale(requestCookies, requestHeaders);
  const { layout, cgv } = legalMessages(locale);
  const provider = providerLabel(billing.provider);
  const isFrance = legal.country.toLowerCase() === "france";
  const lawCountry = isFrance
    ? cgv.s12France
    : formatText(cgv.s12Other, { country: legal.country });

  return (
    <article className="legal-body">
      <h1>{cgv.title}</h1>
      {legal.updatedAt ? (
        <p className="updated">
          {layout.updatedPrefix} {legal.updatedAt}
        </p>
      ) : null}

      <h2>{cgv.s1Title}</h2>
      <p>{formatText(cgv.s1Body, { name: legal.name })}</p>

      <h2>{cgv.s2Title}</h2>
      <p>{cgv.s2Body}</p>

      <h2>{cgv.s3Title}</h2>
      <p>
        {cgv.s3Body}
        <Link href="/pricing">{cgv.s3Link}</Link>
        {cgv.s3Suffix}
      </p>

      <h2>{cgv.s4Title}</h2>
      <p>
        {billing.ready
          ? billing.provider === "polar"
            ? cgv.s4Polar
            : cgv.s4Stripe
          : cgv.s4Disabled}
      </p>

      <h2>{cgv.s5Title}</h2>
      <p>
        {billing.ready
          ? formatText(cgv.s5Body, { provider })
          : cgv.s5Disabled}
      </p>

      <h2>{cgv.s6Title}</h2>
      <p>
        {cgv.s6Body}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>
        {cgv.s6Suffix}
      </p>

      <h2>{cgv.s7Title}</h2>
      <p>{cgv.s7Body}</p>

      <h2>{cgv.s8Title}</h2>
      <p>{cgv.s8Body}</p>

      <h2>{cgv.s9Title}</h2>
      <p>{cgv.s9Body}</p>

      <h2>{cgv.s10Title}</h2>
      <p>{cgv.s10Body}</p>

      <h2>{cgv.s11Title}</h2>
      <p>
        {cgv.s11Prefix}
        <Link href="/confidentialite">{cgv.s11Link}</Link>
        {cgv.s11Suffix}
      </p>

      <h2>{cgv.s12Title}</h2>
      <p>
        {cgv.s12Prefix}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>
        {cgv.s12Middle}
        {lawCountry}
        {cgv.s12Suffix}
      </p>
      {legal.consumerMediationConfigured ? (
        <p>
          {cgv.mediatorLabel} {legal.mediatorName}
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
