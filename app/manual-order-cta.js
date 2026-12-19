"use client";

import { useState } from "react";
import { trackEvent } from "../lib/analytics-client.js";

function gmailCompose({ to, subject, body }) {
  const params = new URLSearchParams({ view: "cm", fs: "1", to });
  if (subject) params.set("su", subject);
  if (body) params.set("body", body);
  return `https://mail.google.com/mail/?${params.toString()}`;
}

function whatsappCompose({ number, text }) {
  const params = new URLSearchParams();
  if (text) params.set("text", text);
  const query = params.toString();
  return `https://wa.me/${number}${query ? `?${query}` : ""}`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // Clipboard API needs a secure context and permission; fall through.
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } catch {
    // Nothing else to try; the Gmail and mailto links stay available.
  }
  document.body.removeChild(area);
}

export default function ManualOrderCta({
  mailto,
  email,
  subject,
  body,
  label,
  gmailLabel,
  copyLabel,
  copiedLabel,
  whatsapp,
  whatsappLabel,
  help,
  source = "pricing",
  interval,
  currency,
}) {
  const [copied, setCopied] = useState(false);

  const track = (channel) =>
    trackEvent("order_intent", {
      channel,
      from: source,
      ...(interval ? { interval } : {}),
      ...(currency ? { currency } : {}),
    });

  async function onCopy() {
    track("copy");
    await copyText(body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <>
      <a className="plan-cta" href={mailto} onClick={() => track("mailto")}>
        {label}
      </a>
      {email ? (
        <a
          className="plan-cta secondary"
          href={gmailCompose({ to: email, subject, body })}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("gmail")}
        >
          {gmailLabel}
        </a>
      ) : null}
      {body ? (
        <button className="plan-cta secondary" type="button" onClick={onCopy}>
          {copied ? copiedLabel : copyLabel}
        </button>
      ) : null}
      {whatsapp && whatsappLabel ? (
        <a
          className="plan-cta secondary"
          href={whatsappCompose({
            number: whatsapp,
            text: body || subject,
          })}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("whatsapp")}
        >
          {whatsappLabel}
        </a>
      ) : null}
      {help ? <p className="notice">{help}</p> : null}
      <span className="sr-only" role="status">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
