"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { trackFunnel } from "../lib/funnel-client.js";

// Compteur de vue agrégé : un seul envoi par montage, aucun identifiant.
export default function FunnelTracker({ event }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackFunnel(event);
  }, [event]);
  return null;
}

// Lien dont le clic incrémente un compteur agrégé, sans suivre la personne.
export function FunnelLink({ event, href, className, children, download }) {
  if (download) {
    return (
      <a
        className={className}
        href={href}
        download
        onClick={() => trackFunnel(event)}
      >
        {children}
      </a>
    );
  }
  return (
    <Link className={className} href={href} onClick={() => trackFunnel(event)}>
      {children}
    </Link>
  );
}
