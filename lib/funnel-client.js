// Envoi d'un compteur agrégé : uniquement le nom d'événement allowlisté.
// Aucun cookie lu, aucun identifiant, aucune propriété, aucune donnée
// catalogue. Le signal Do Not Track du navigateur est respecté.

export function trackFunnel(name) {
  if (typeof window === "undefined") return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
  const payload = JSON.stringify({ name });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/funnel", blob)) return;
    }
  } catch {
    // Repli fetch ci-dessous.
  }
  fetch("/api/funnel", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}
