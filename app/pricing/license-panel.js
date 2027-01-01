"use client";

import { useEffect, useSyncExternalStore, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { formatMoney } from "../../lib/billing/format.js";
import {
  invoiceStatusLabel,
  licenseErrorMessage,
  PRICING_MESSAGES,
} from "../../lib/billing/messages.js";

const subscribeNoop = () => () => {};

function readRecoveryOutcome() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("recovery") || "";
}

export default function LicensePanel({
  enabled,
  invoicesEnabled = true,
  portalEnabled = true,
  recoveryEnabled = false,
  showKeyEnabled = true,
  messages,
  locale = "fr-FR",
}) {
  const copy = messages?.license || PRICING_MESSAGES.fr.license;
  const [state, setState] = useState("loading");
  const [license, setLicense] = useState("");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [recoveryNoticeVisible, setRecoveryNoticeVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [invoices, setInvoices] = useState(null);
  const [invoicesBusy, setInvoicesBusy] = useState(false);
  const [invoicesMessage, setInvoicesMessage] = useState("");
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverBusy, setRecoverBusy] = useState(false);
  const [recoverMessage, setRecoverMessage] = useState("");

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetch("/api/billing/status", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (active) setState(data.plan && data.plan !== "free" ? "pro" : "free");
      })
      .catch(() => {
        if (active) setState("free");
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  const recoveryOutcomes = {
    ok: copy.recoverOk,
    invalid: copy.recoverInvalid,
    manual: copy.recoverManual,
    expired: copy.recoverExpired,
    unavailable: copy.recoverUnavailable,
  };
  // ?recovery= lives in the URL, an external system. useSyncExternalStore keeps
  // the server HTML and the first client render identical (both empty) and only
  // then applies the real value, so nothing has to copy it into state in an
  // effect. A user action supersedes the notice, hence the visibility flag.
  const recoveryOutcome = useSyncExternalStore(
    subscribeNoop,
    readRecoveryOutcome,
    () => "",
  );
  const recoveryNotice = recoveryNoticeVisible
    ? recoveryOutcomes[recoveryOutcome] || ""
    : "";
  const shownMessage = message || recoveryNotice;

  function showMessage(text) {
    setRecoveryNoticeVisible(false);
    setMessage(text);
  }

  async function requestRecovery(event) {
    event.preventDefault();
    const email = recoverEmail.trim();
    if (!email || recoverBusy) return;
    setRecoverBusy(true);
    setRecoverMessage("");
    try {
      const response = await fetch("/api/billing/recover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, locale }),
      });
      if (response.ok) setRecoverMessage(copy.recoverSent);
      else if (response.status === 400) setRecoverMessage(copy.recoverInvalidEmail);
      else setRecoverMessage(copy.recoverUnavailable);
    } catch {
      setRecoverMessage(copy.recoverUnavailable);
    } finally {
      setRecoverBusy(false);
    }
  }

  if (!enabled) return null;

  async function loadLicense() {
    setBusy(true);
    showMessage("");
    try {
      const response = await fetch("/api/billing/license", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.license !== "string") {
        throw new Error(licenseErrorMessage(copy, data?.code, "keyUnavailable"));
      }
      setLicense(data.license);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : copy.keyUnavailable);
    } finally {
      setBusy(false);
    }
  }

  async function activate(event) {
    event.preventDefault();
    const value = input.trim();
    if (!value || busy) return;
    setBusy(true);
    showMessage("");
    try {
      const response = await fetch("/api/billing/activate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ license: value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(licenseErrorMessage(copy, data?.code));
      }
      setState("pro");
      setInput("");
      showMessage(copy.activated);
      trackEvent("license_activated", {
        plan: data.plan || "pro",
        interval: data.interval || "manual",
      });
      if (showKeyEnabled) await loadLicense();
    } catch (error) {
      showMessage(error instanceof Error ? error.message : copy.activationFailed);
    } finally {
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    showMessage("");
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(licenseErrorMessage(copy, data?.code, "portalUnavailable"));
      }
      window.location.assign(data.url);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : copy.portalUnavailable);
      setBusy(false);
    }
  }

  async function copyLicense() {
    try {
      await navigator.clipboard.writeText(license);
      showMessage(copy.copied);
    } catch {
      showMessage(copy.copyFailed);
    }
  }

  async function loadInvoices() {
    setInvoicesBusy(true);
    setInvoicesMessage("");
    try {
      const response = await fetch("/api/billing/invoices", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(licenseErrorMessage(copy, data?.code, "invoicesUnavailable"));
      }
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
    } catch (error) {
      setInvoicesMessage(
        error instanceof Error ? error.message : copy.invoicesUnavailable,
      );
    } finally {
      setInvoicesBusy(false);
    }
  }

  return (
    <section className="license" id="license">
      <h2>{state === "pro" ? copy.activeTitle : copy.inactiveTitle}</h2>
      {state === "loading" ? <p className="notice">{copy.checking}</p> : null}
      {state === "pro" ? (
        <>
          <p className="muted">
            {showKeyEnabled ? copy.activeIntro : copy.manualActiveIntro}
          </p>
          {showKeyEnabled ? (
            license ? (
              <>
                <textarea
                  readOnly
                  value={license}
                  onFocus={(event) => event.target.select()}
                  aria-label={copy.keyLabel}
                />
                <div className="license-actions">
                  <button type="button" onClick={copyLicense}>
                    {copy.copy}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={loadLicense}
                    disabled={busy}
                  >
                    {copy.refresh}
                  </button>
                  {portalEnabled ? (
                    <button
                      type="button"
                      className="secondary"
                      onClick={manage}
                      disabled={busy}
                    >
                      {copy.manage}
                    </button>
                  ) : null}
                  {invoicesEnabled ? (
                    <button
                      type="button"
                      className="secondary"
                      onClick={loadInvoices}
                      disabled={invoicesBusy}
                    >
                      {invoicesBusy ? copy.loading : copy.invoices}
                    </button>
                  ) : null}
                </div>
                {invoicesMessage ? (
                  <p className="notice" role="status">
                    {invoicesMessage}
                  </p>
                ) : null}
                {invoices ? (
                  invoices.length === 0 ? (
                    <p className="notice">{copy.noInvoices}</p>
                  ) : (
                    <ul className="invoices">
                      {invoices.map((invoice) => (
                        <li key={invoice.id}>
                          <span>
                            {invoice.number || invoice.id} —{" "}
                            {formatMoney(
                              invoice.amountPaid,
                              invoice.currency || "eur",
                              locale,
                            )}
                          </span>
                          <span className="muted">
                            {invoice.created
                              ? new Date(invoice.created * 1000).toLocaleDateString(
                                  locale,
                                )
                              : ""}{" "}
                            · {invoiceStatusLabel(copy, invoice.status)}
                          </span>
                          {invoice.hostedInvoiceUrl ? (
                            <a
                              href={invoice.hostedInvoiceUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {copy.view}
                            </a>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )
                ) : null}
              </>
            ) : (
              <button type="button" onClick={loadLicense} disabled={busy}>
                {busy ? copy.loading : copy.showKey}
              </button>
            )
          ) : portalEnabled || invoicesEnabled ? (
            <div className="license-actions">
              {portalEnabled ? (
                <button
                  type="button"
                  className="secondary"
                  onClick={manage}
                  disabled={busy}
                >
                  {copy.manage}
                </button>
              ) : null}
              {invoicesEnabled ? (
                <button
                  type="button"
                  className="secondary"
                  onClick={loadInvoices}
                  disabled={invoicesBusy}
                >
                  {invoicesBusy ? copy.loading : copy.invoices}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
      {state === "free" ? (
        <form onSubmit={activate}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={copy.placeholder}
            aria-label={copy.keyLabel}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" disabled={busy || !input.trim()}>
            {busy ? copy.activating : copy.activate}
          </button>
        </form>
      ) : null}
      {state === "free" && recoveryEnabled ? (
        <div className="license-recovery">
          <p className="muted">{copy.recoverPrompt}</p>
          {recoverOpen ? (
            <form onSubmit={requestRecovery}>
              <input
                type="email"
                value={recoverEmail}
                onChange={(event) => setRecoverEmail(event.target.value)}
                placeholder={copy.recoverEmailLabel}
                aria-label={copy.recoverEmailLabel}
                autoComplete="email"
              />
              <button type="submit" disabled={recoverBusy || !recoverEmail.trim()}>
                {recoverBusy ? copy.recoverSending : copy.recoverSubmit}
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="secondary"
              onClick={() => setRecoverOpen(true)}
            >
              {copy.recoverButton}
            </button>
          )}
          {recoverMessage ? (
            <p className="notice" role="status">
              {recoverMessage}
            </p>
          ) : null}
        </div>
      ) : null}
      {shownMessage ? (
        <p className="notice" role="status">
          {shownMessage}
        </p>
      ) : null}
    </section>
  );
}
