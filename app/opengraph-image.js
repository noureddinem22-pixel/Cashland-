import { ImageResponse } from "next/og";

export const alt =
  "DAHKA IA — assistant IA en français, anglais, arabe et darija algérienne";

export const size = { width: 1200, height: 630 };

export const contentType = "image/png";

// Rendered once at build time: no request data is read, so the same PNG is
// reused for every route and no runtime cost is added to page requests.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #08111f 0%, #12233a 55%, #1a3350 100%)",
          color: "#e7eefb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "#e8c782" }} />
          <div style={{ display: "flex", fontSize: 34, letterSpacing: 8, color: "#e8c782" }}>
            DAHKA IA
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1, maxWidth: 960 }}>
            Assistant IA en français, darija et arabe
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#a9b8cb", maxWidth: 900 }}>
            Réponses métier, prix en euros, licences vérifiables, calculateurs gratuits
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {["E-commerce", "Devis B2B", "Support client", "Outils gratuits"].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                padding: "12px 24px",
                borderRadius: 999,
                border: "1.5px solid #3a5574",
                color: "#cfe0f5",
                fontSize: 24,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
