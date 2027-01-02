"use client";

import { useCallback, useEffect, useState } from "react";

const TABS = [
  { id: "login", label: "Connexion" },
  { id: "register", label: "Créer un compte" },
];

async function postJson(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const payload = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, payload };
}

/**
 * Account console: sign in, create an account, manage API keys and seats.
 * Every state comes from the server; nothing about the plan is trusted here.
 */
export default function AccountConsole() {
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", displayName: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [keys, setKeys] = useState([]);
  const [members, setMembers] = useState({ list: [], seats: null });
  const [freshKey, setFreshKey] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [usage, setUsage] = useState(null);

  // The loaders return data instead of writing state, so an effect can apply it
  // in a promise callback: a setState reachable synchronously from an effect
  // body renders twice and logs a react-hooks warning.
  const loadSession = useCallback(async () => {
    const response = await fetch("/api/account/session", { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    return response.ok && payload.user ? payload.user : null;
  }, []);

  const loadAccountData = useCallback(async () => {
    const [keysResponse, membersResponse, usageResponse] = await Promise.all([
      fetch("/api/account/api-keys", { cache: "no-store" }),
      fetch("/api/account/members", { cache: "no-store" }),
      fetch("/api/account/usage", { cache: "no-store" }),
    ]);
    const keysPayload = await keysResponse.json().catch(() => ({}));
    const membersPayload = await membersResponse.json().catch(() => ({}));
    const usagePayload = await usageResponse.json().catch(() => ({}));
    return {
      keys: keysResponse.ok ? (keysPayload.keys ?? []) : null,
      members: membersResponse.ok
        ? { list: membersPayload.members ?? [], seats: membersPayload.seats ?? null }
        : null,
      usage: usageResponse.ok ? usagePayload : null,
    };
  }, []);

  const applyAccountData = useCallback((data) => {
    if (data.keys) setKeys(data.keys);
    if (data.members) setMembers(data.members);
    if (data.usage) setUsage(data.usage);
  }, []);

  useEffect(() => {
    let closed = false;
    loadSession().then((session) => {
      if (closed) return;
      setUser(session);
      setStatus(session ? "authenticated" : "anonymous");
    });
    return () => {
      closed = true;
    };
  }, [loadSession]);

  useEffect(() => {
    if (status !== "authenticated") return undefined;
    let closed = false;
    loadAccountData().then((data) => {
      if (!closed) applyAccountData(data);
    });
    return () => {
      closed = true;
    };
  }, [status, loadAccountData, applyAccountData]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const path = tab === "login" ? "/api/account/login" : "/api/account/register";
    const body =
      tab === "login"
        ? { email: form.email, password: form.password }
        : { email: form.email, password: form.password, displayName: form.displayName };
    const result = await postJson(path, body);
    setBusy(false);
    if (!result.ok) {
      setError(result.payload.error || "La requête a échoué.");
      return;
    }
    setForm({ email: "", password: "", displayName: "" });
    setStatus("authenticated");
    setUser(result.payload.user);
  }

  async function logout() {
    await postJson("/api/account/logout");
    setUser(null);
    setKeys([]);
    setMembers({ list: [], seats: null });
    setUsage(null);
    setStatus("anonymous");
  }

  async function createKey() {
    setError("");
    setFreshKey("");
    const result = await postJson("/api/account/api-keys", { name: "Production" });
    if (!result.ok) {
      setError(result.payload.error || "Création impossible.");
      return;
    }
    setFreshKey(result.payload.key || "");
    applyAccountData(await loadAccountData());
  }

  async function revokeKey(id) {
    const response = await fetch(`/api/account/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (response.ok) applyAccountData(await loadAccountData());
  }

  async function invite(event) {
    event.preventDefault();
    setError("");
    setInviteUrl("");
    const result = await postJson("/api/account/invitations", { email: inviteEmail });
    if (!result.ok) {
      setError(result.payload.error || "Invitation impossible.");
      return;
    }
    setInviteUrl(result.payload.inviteUrl || "");
    setInviteEmail("");
    applyAccountData(await loadAccountData());
  }

  if (status === "loading") {
    return <p role="status">Chargement de votre session…</p>;
  }

  if (status === "anonymous") {
    return (
      <div className="mn-panel">
        <div className="mn-panel-head">
          <h2>Votre compte DAHKA</h2>
        </div>
        <div role="tablist" aria-label="Connexion ou création de compte" className="account-tabs">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              className={`pill ${tab === entry.id ? "ready" : ""}`}
              onClick={() => {
                setTab(entry.id);
                setError("");
              }}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="account-form">
          <label className="mn-field">
            <span className="mn-label">Adresse e-mail</span>
            <input
              className="mn-input"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          {tab === "register" ? (
            <label className="mn-field">
              <span className="mn-label">Nom (optionnel)</span>
              <input
                className="mn-input"
                type="text"
                name="displayName"
                autoComplete="name"
                value={form.displayName}
                onChange={(event) => setForm({ ...form, displayName: event.target.value })}
              />
            </label>
          ) : null}
          <label className="mn-field">
            <span className="mn-label">Mot de passe</span>
            <input
              className="mn-input"
              type="password"
              name="password"
              autoComplete={tab === "login" ? "current-password" : "new-password"}
              required
              minLength={12}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </label>
          {tab === "register" ? (
            <p className="mn-hint">12 caractères minimum. Aucun mot de passe n'est stocké en clair.</p>
          ) : null}
          {error ? (
            <p role="alert" className="mn-error">
              {error}
            </p>
          ) : null}
          <button type="submit" className="pill ready" disabled={busy}>
            {busy ? "Envoi…" : tab === "login" ? "Se connecter" : "Créer mon compte"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mn-panel">
      <div className="mn-panel-head">
        <h2>Votre compte</h2>
        <span className="pill ready">{user.plan}</span>
      </div>
      <dl className="account-facts">
        <dt>Adresse</dt>
        <dd>{user.email}</dd>
        <dt>Rôle</dt>
        <dd>{user.role === "owner" ? "Propriétaire" : "Membre"}</dd>
        <dt>Sièges</dt>
        <dd>{user.seats === null ? "illimités" : user.seats}</dd>
      </dl>

      <section aria-labelledby="cles-api">
        <h3 id="cles-api">Clés d'API</h3>
        <p className="mn-hint">
          Une clé s'affiche une seule fois. Seul son empreinte est conservée.
        </p>
        <button type="button" className="pill ready" onClick={createKey}>
          Créer une clé
        </button>
        {freshKey ? (
          <p className="account-key" role="status">
            <strong>Votre nouvelle clé :</strong> <code>{freshKey}</code>
            <br />
            Copiez-la maintenant : elle ne sera plus affichée.
          </p>
        ) : null}
        {keys.length === 0 ? (
          <p className="mn-hint">Aucune clé active.</p>
        ) : (
          <ul className="account-list">
            {keys.map((key) => (
              <li key={key.id}>
                <span>
                  {key.name || "Clé"} · <code>{key.prefix}…{key.last4}</code>
                  {key.revokedAt ? " · révoquée" : ""}
                </span>
                {key.revokedAt ? null : (
                  <button type="button" className="pill" onClick={() => revokeKey(key.id)}>
                    Révoquer
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="membres">
        <h3 id="membres">Membres</h3>
        <ul className="account-list">
          {members.list.map((member) => (
            <li key={member.id}>
              <span>
                {member.email} · {member.role === "owner" ? "Propriétaire" : "Membre"}
              </span>
            </li>
          ))}
        </ul>
        {user.role === "owner" ? (
          <form onSubmit={invite} className="account-form">
            <label className="mn-field">
              <span className="mn-label">Inviter par e-mail</span>
              <input
                className="mn-input"
                type="email"
                name="inviteEmail"
                required
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </label>
            <button type="submit" className="pill">
              Créer l'invitation
            </button>
          </form>
        ) : null}
        {inviteUrl ? (
          <p className="mn-hint" role="status">
            Invitation prête : <code>{inviteUrl}</code> — aucun e-mail n'est envoyé, transmettez ce lien.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="api-facturee">
        <h3 id="api-facturee">API facturée</h3>
        {usage === null ? (
          <p className="mn-hint">Chargement de la consommation…</p>
        ) : usage.access?.enabled ? (
          <>
            <dl className="account-facts">
              <dt>Offre</dt>
              <dd>{usage.plan}</dd>
              <dt>Quota mensuel</dt>
              <dd>
                {usage.quota === null
                  ? "négocié au contrat"
                  : `${usage.quota.toLocaleString("fr-FR")} appels inclus`}
              </dd>
              <dt>Période</dt>
              <dd>
                {usage.month} · remise à zéro le{" "}
                {new Date(usage.resetAt).toLocaleDateString("fr-FR")}
              </dd>
              <dt>Point d'entrée</dt>
              <dd>
                <code>POST {usage.products?.[0]?.path ?? "/api/apps"}</code> avec{" "}
                <code>Authorization: Bearer &lt;clé&gt;</code>
              </dd>
            </dl>
            {usage.degraded ? (
              <p className="mn-hint">
                Compteur partagé indisponible : les appels sont servis sans décompte
                fiable pour le moment. Le quota reste appliqué dès que le compteur
                répond.
              </p>
            ) : null}
            {usage.usage?.length ? (
              <ul className="account-list">
                {usage.usage.map((entry) => (
                  <li key={entry.id}>
                    <span>
                      {entry.name || "Clé"} · <code>{entry.prefix}…</code>
                    </span>
                    <span>
                      {entry.used === null
                        ? "non mesuré"
                        : `${entry.used.toLocaleString("fr-FR")} appel(s) ce mois`}
                      {entry.remaining === null || entry.remaining === undefined
                        ? ""
                        : ` · ${entry.remaining.toLocaleString("fr-FR")} restant(s)`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mn-hint">Aucune clé active : créez-en une pour appeler l'API.</p>
            )}
          </>
        ) : (
          <p className="mn-hint">
            Votre offre n'inclut pas l'API facturée. L'accès démarre avec l'offre Pro
            (5 000 appels par mois) ; au-delà, il se commande depuis{" "}
            <a href="/pricing">/pricing</a>.
          </p>
        )}
      </section>

      {error ? (
        <p role="alert" className="mn-error">
          {error}
        </p>
      ) : null}
      <button type="button" className="pill" onClick={logout}>
        Se déconnecter
      </button>
    </div>
  );
}
