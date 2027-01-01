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
  title: "Politique de confidentialité — DAHKA IA",
  alternates: { canonical: "/confidentialite" },
  robots: { index: true, follow: true },
};

export default async function ConfidentialitePage() {
  const [requestCookies, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const legal = getLegalConfig();
  const billing = getBillingConfig();
  const locale = resolveLegalLocale(requestCookies, requestHeaders);
  const { layout, privacy } = legalMessages(locale);
  const provider = providerLabel(billing.provider);
  const paymentProcessor =
    billing.provider === "polar"
      ? privacy.processors.polar
      : privacy.processors.stripe;

  return (
    <article className="legal-body">
      <h1>{privacy.title}</h1>
      {legal.updatedAt ? (
        <p className="updated">
          {layout.updatedPrefix} {legal.updatedAt}
        </p>
      ) : null}
      <p>{privacy.intro}</p>

      <h2>{privacy.controllerHeading}</h2>
      <p>
        {legal.name}, {legal.address}, {legal.country}. {privacy.controllerContact}{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>.
      </p>

      <h2>{privacy.dataHeading}</h2>
      <table>
        <thead>
          <tr>
            <th>{privacy.colData}</th>
            <th>{privacy.colPurpose}</th>
            <th>{privacy.colBasis}</th>
          </tr>
        </thead>
        <tbody>
          {privacy.rows.map((row) => (
            <tr key={row.data}>
              <td>{row.data}</td>
              <td>{row.purpose}</td>
              <td>{row.basis}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {billing.ready
          ? formatText(privacy.noCardNote, { provider })
          : privacy.noCardNoteDisabled}
      </p>

      <h2>{privacy.processorsHeading}</h2>
      <ul>
        <li>{privacy.processors.vercel}</li>
        <li>{privacy.processors.cloudflare}</li>
        {billing.ready ? <li>{paymentProcessor}</li> : null}
        <li>{privacy.processors.upstash}</li>
        <li>{privacy.processors.postgres}</li>
      </ul>
      <p>{privacy.processorsFooter}</p>

      <h2>{privacy.transfersHeading}</h2>
      <p>{privacy.transfersBody}</p>

      <h2>{privacy.retentionHeading}</h2>
      <ul>
        {privacy.retentionItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2>{privacy.cookiesHeading}</h2>
      <p>{privacy.cookiesBody}</p>

      <h2>{privacy.rightsHeading}</h2>
      <p>
        {privacy.rightsPrefix}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>
        {privacy.rightsSuffix}
      </p>

      <h2>{privacy.moreHeading}</h2>
      <p>
        {privacy.morePrefix}
        <Link href="/cgv">{privacy.moreCgv}</Link>
        {privacy.moreMiddle}
        <Link href="/mentions-legales">{privacy.moreMentions}</Link>
        {privacy.moreSuffix}
      </p>
    </article>
  );
}
