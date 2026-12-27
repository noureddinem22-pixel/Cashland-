"use client";

const shell = {
  maxWidth: 900,
  margin: "0 auto",
  padding: "48px 18px",
  color: "#edf4ff",
  fontFamily: "system-ui, sans-serif",
};

export default function GlobalError({ reset }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: "#08111f" }}>
        <main id="contenu" tabIndex={-1} style={shell}>
          <h1>DAHKA IA indisponible</h1>
          <p style={{ color: "#a9b8cb" }}>
            Le service a rencontré une erreur inattendue.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 12,
              padding: "10px 18px",
              border: 0,
              borderRadius: 12,
              background: "#72b8e8",
              color: "#08111f",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
