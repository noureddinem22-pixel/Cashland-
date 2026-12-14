"use client";

import { useEffect, useState } from "react";
import { formatMoney } from "../../lib/billing/format.js";

export default function LicensePanel({ enabled, invoicesEnabled = true }) {
  const [state, setState] = useState("loading");
  const [license, setLicense] = useState("");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [invoices, setInvoices] = useState(null);
  const [invoicesBusy, setInvoicesBusy] = useState(false);
  const [invoicesMessage, setInvoicesMessage] = useState("");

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

  if (!enabled) return null;

  async function loadLicense() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/billing/license", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.license !== "string") {
        throw new Error(data.error || "Clé indisponible.");
      }
      setLicense(data.license);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Clé indisponible.");
    } finally {
      setBusy(false);
    }
  }

  async function activate(event) {
    event.preventDefault();
    const value = input.trim();
    if (!value || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/billing/activate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ license: value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Activation impossible.");
      }
      setState("pro");
      setInput("");
      setMessage("Abonnement activé sur cet appareil.");
      await loadLicense();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Activation impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error || "Portail indisponible.");
      }
      window.location.assign(data.url);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Portail indisponible."
      );
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(license);
      setMessage("Clé copiée.");
    } catch {
      setMessage("Copie impossible. Sélectionnez la clé manuellement.");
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
        throw new Error(data.error || "Factures indisponibles.");
      }
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
    } catch (error) {
      setInvoicesMessage(
        error instanceof Error ? error.message : "Factures indisponibles."
      );
    } finally {
      setInvoicesBusy(false);
    }
  }

  return (
    <section className="license">
      <h2>{state === "pro" ? "Mon accès Pro" : "J'ai déjà un abonnement"}</h2>
      {state === "loading" ? (
        <p className="notice">Vérification de l&apos;abonnement…</p>
      ) : null}
      {state === "pro" ? (
        <>
          <p className="muted">
            Votre abonnement est actif. Utilisez cette clé pour activer le même
            accès sur un autre appareil.
          </p>
          {license ? (
            <>
              <textarea
                readOnly
                value={license}
                onFocus={(event) => event.target.select()}
                aria-label="Clé d'activation"
              />
              <div className="license-actions">
                <button type="button" onClick={copy}>
                  Copier la clé
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={loadLicense}
                  disabled={busy}
                >
                  Rafraîchir
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={manage}
                  disabled={busy}
                >
                  Gérer mon abonnement
                </button>
                {invoicesEnabled ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={loadInvoices}
                    disabled={invoicesBusy}
                  >
                    {invoicesBusy ? "Chargement…" : "Mes factures"}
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
                  <p className="notice">Aucune facture disponible.</p>
                ) : (
                  <ul className="invoices">
                    {invoices.map((invoice) => (
                      <li key={invoice.id}>
                        <span>
                          {invoice.number || invoice.id} —{" "}
                          {formatMoney(
                            invoice.amountPaid,
                            invoice.currency || "eur"
                          )}
                        </span>
                        <span className="muted">
                          {invoice.created
                            ? new Date(invoice.created * 1000).toLocaleDateString(
                                "fr-FR"
                              )
                            : ""}{" "}
                          · {invoice.status || "inconnu"}
                        </span>
                        {invoice.hostedInvoiceUrl ? (
                          <a
                            href={invoice.hostedInvoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Voir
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
              {busy ? "Chargement…" : "Afficher ma clé d'activation"}
            </button>
          )}
        </>
      ) : null}
      {state === "free" ? (
        <form onSubmit={activate}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Collez votre clé d'activation"
            aria-label="Clé d'activation"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" disabled={busy || !input.trim()}>
            {busy ? "Activation…" : "Activer"}
          </button>
        </form>
      ) : null}
      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
