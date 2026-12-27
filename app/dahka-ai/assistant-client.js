"use client";

import Link from "next/link";
import { useState } from "react";
import { buildAssistantReply } from "../../lib/dahka-ai.js";
import { trackFunnel } from "../../lib/funnel-client.js";

// Assistant DAHKA AI : tout est calculé dans le navigateur. La question
// n'est jamais envoyée ; seuls des compteurs agrégés sans propriété
// (vue, question posée, clic de routage) sont incrémentés.
export default function AssistantClient({ copy, locale }) {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState(null);

  function ask(text) {
    const value = String(text || "").trim();
    if (!value) return;
    setQuestion(value);
    setReply(buildAssistantReply(value, locale));
    trackFunnel("dahka_ai_ask");
  }

  return (
    <section className="mn-panel" aria-labelledby="dahka-ai-ask">
      <h2 id="dahka-ai-ask">{copy.askLabel}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <div className="mn-field">
          <label htmlFor="dahka-ai-question">{copy.askLabel}</label>
          <input
            id="dahka-ai-question"
            className="mn-input"
            type="text"
            value={question}
            placeholder={copy.askPlaceholder}
            maxLength={300}
            autoComplete="off"
            onChange={(event) => setQuestion(event.target.value)}
          />
        </div>
        <div className="marketing-cta-row">
          <button type="submit" className="plan-cta">
            {copy.askButton}
          </button>
        </div>
      </form>

      <h3>{copy.suggestionsTitle}</h3>
      <div className="marketing-cta-row">
        {copy.suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="plan-cta secondary"
            onClick={() => ask(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {reply ? (
        <section aria-labelledby="dahka-ai-answer" aria-live="polite">
          <h3 id="dahka-ai-answer">{copy.answerTitle}</h3>
          <p className="muted">
            {copy.detectedLabel} : {reply.intent} · {reply.language}
          </p>
          <p>{reply.answer}</p>
          <p>
            <strong>{copy.appLabel} :</strong> {reply.app}
          </p>
          <p>
            <strong>{copy.priceLabel} :</strong> {reply.price}
          </p>
          <h4>{copy.planLabel}</h4>
          <ol>
            {reply.plan.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="marketing-cta-row">
            <Link
              className="plan-cta"
              href={reply.href}
              onClick={() => trackFunnel("dahka_ai_route_click")}
            >
              {copy.openApp} : {reply.app}
            </Link>
          </div>
        </section>
      ) : null}
    </section>
  );
}
