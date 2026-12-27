"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  REVENUS_CATALOG_SIZES,
  REVENUS_COUNTRIES,
  REVENUS_LANGUAGES,
  REVENUS_MERCHANT_TYPES,
  recommendRevenuePath,
} from "../../lib/systeme-revenus.js";
import { trackFunnel } from "../../lib/funnel-client.js";

export default function RevenusClient({ copy, defaultLanguage }) {
  const [country, setCountry] = useState("france");
  const [language, setLanguage] = useState(defaultLanguage || "fr");
  const [merchantType, setMerchantType] = useState("marchand");
  const [catalogSize, setCatalogSize] = useState("moyen");

  const result = useMemo(
    () => recommendRevenuePath({ country, language, merchantType, catalogSize }),
    [country, language, merchantType, catalogSize],
  );

  function onChange(setter) {
    return (event) => {
      setter(event.target.value);
      trackFunnel("revenus_recommendation");
    };
  }

  return (
    <section className="mn-panel" aria-labelledby="revenus-result">
      <div className="marketing-cta-row">
        <label>
          {copy.countryLabel}{" "}
          <select value={country} onChange={onChange(setCountry)}>
            {REVENUS_COUNTRIES.map((id) => (
              <option key={id} value={id}>
                {copy.countries[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy.languageLabel}{" "}
          <select value={language} onChange={onChange(setLanguage)}>
            {REVENUS_LANGUAGES.map((id) => (
              <option key={id} value={id}>
                {copy.languages[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy.merchantLabel}{" "}
          <select value={merchantType} onChange={onChange(setMerchantType)}>
            {REVENUS_MERCHANT_TYPES.map((id) => (
              <option key={id} value={id}>
                {copy.merchants[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy.sizeLabel}{" "}
          <select value={catalogSize} onChange={onChange(setCatalogSize)}>
            {REVENUS_CATALOG_SIZES.map((id) => (
              <option key={id} value={id}>
                {copy.sizes[id]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <h2 id="revenus-result">{copy.resultTitle}</h2>
      <p>
        <strong>{copy.offerLabel} :</strong> {copy.offers[result.offerId]}
        {result.tierId && result.offerId === "pilot"
          ? ` · ${copy.tiers[result.tierId]}`
          : ""}
      </p>
      <p>
        <strong>{copy.channelLabel} :</strong> {copy.channels[result.channelId]}
      </p>
      <h3>{copy.planTitle}</h3>
      <ol>
        {copy.plan.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="marketing-cta-row">
        <Link
          className="plan-cta"
          href={result.productHref}
          onClick={() => trackFunnel("revenus_test_click")}
        >
          {copy.ctaTest}
        </Link>
        <Link
          className="plan-cta secondary"
          href="/services?offer=commerce-guardian#devis"
          onClick={() => trackFunnel("revenus_quote_click")}
        >
          {copy.ctaQuote}
        </Link>
        <Link className="plan-cta secondary" href={result.guideHref}>
          {copy.channels.guides}
        </Link>
      </div>
    </section>
  );
}
