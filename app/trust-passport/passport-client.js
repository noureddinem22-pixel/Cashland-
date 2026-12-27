"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  PASSPORT_DIMENSIONS,
  PASSPORT_LANGUAGES,
  PASSPORT_LEVELS,
  PASSPORT_MARKETS,
  assessTrustPassport,
} from "../../lib/trust-passport.js";
import { trackFunnel } from "../../lib/funnel-client.js";

export default function PassportClient({ copy, defaultLanguage }) {
  const [answers, setAnswers] = useState(() =>
    Object.fromEntries(PASSPORT_DIMENSIONS.map((dimension) => [dimension, 1])),
  );
  const [market, setMarket] = useState("europe");
  const [language, setLanguage] = useState(defaultLanguage || "fr");

  const result = useMemo(
    () => assessTrustPassport({ answers, market, language }),
    [answers, market, language],
  );

  function onAnswer(dimension) {
    return (event) => {
      setAnswers((previous) => ({
        ...previous,
        [dimension]: Number(event.target.value),
      }));
      trackFunnel("passport_assessment");
    };
  }

  function onSelect(setter) {
    return (event) => {
      setter(event.target.value);
      trackFunnel("passport_assessment");
    };
  }

  return (
    <section className="mn-panel" aria-labelledby="passport-result">
      <div className="marketing-cta-row">
        <label>
          {copy.marketLabel}{" "}
          <select value={market} onChange={onSelect(setMarket)}>
            {PASSPORT_MARKETS.map((id) => (
              <option key={id} value={id}>
                {copy.markets[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy.languageLabel}{" "}
          <select value={language} onChange={onSelect(setLanguage)}>
            {PASSPORT_LANGUAGES.map((id) => (
              <option key={id} value={id}>
                {copy.languages[id]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="marketing-cta-row">
        {PASSPORT_DIMENSIONS.map((dimension) => (
          <label key={dimension}>
            {copy.dimensions[dimension]}{" "}
            <select value={answers[dimension]} onChange={onAnswer(dimension)}>
              {PASSPORT_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {copy.levels[level]}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <h2 id="passport-result">{copy.resultTitle}</h2>
      <p>
        <strong>{copy.scoreLabel} :</strong> {result.score}/100
      </p>
      <p>
        <strong>{copy.levelLabel} :</strong> {copy.levelNames[result.levelId]}
      </p>
      {result.capped ? <p>{copy.cappedNote}</p> : null}

      <h3>{copy.gapsTitle}</h3>
      {result.gaps.length === 0 ? (
        <p>{copy.noGaps}</p>
      ) : (
        <ol>
          {result.gaps.map((gap) => (
            <li key={gap.dimension}>{copy.actions[gap.dimension]}</li>
          ))}
        </ol>
      )}

      <p>
        <strong>{copy.offerLabel} :</strong> {copy.offers[result.offerId]}
      </p>

      <div className="marketing-cta-row">
        <Link
          className="plan-cta"
          href={result.productHref}
          onClick={() => trackFunnel("passport_test_click")}
        >
          {copy.ctaTest}
        </Link>
        <Link
          className="plan-cta secondary"
          href="/services?offer=commerce-guardian#devis"
          onClick={() => trackFunnel("passport_quote_click")}
        >
          {copy.ctaQuote}
        </Link>
        <Link className="plan-cta secondary" href="/systeme-revenus">
          {copy.ctaFonds}
        </Link>
      </div>
    </section>
  );
}
