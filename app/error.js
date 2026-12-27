"use client";

export default function Error({ reset }) {
  return (
    <main id="contenu" tabIndex={-1} className="shell">
      <header className="top">
        <div className="brand">DAHKA + AI</div>
      </header>
      <section className="hero">
        <p className="eyebrow">ERREUR</p>
        <h1>Une erreur est survenue</h1>
        <p className="muted">
          Réessayez. Si le problème persiste, revenez un peu plus tard.
        </p>
      </section>
      <button type="button" className="retry" onClick={() => reset()}>
        Réessayer
      </button>
    </main>
  );
}
