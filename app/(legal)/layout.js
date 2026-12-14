import Link from "next/link";
import { notFound } from "next/navigation";
import { getLegalConfig } from "../../lib/legal/config.js";

export const dynamic = "force-dynamic";

export default function LegalLayout({ children }) {
  const legal = getLegalConfig();
  if (!legal.configured) notFound();

  return (
    <main className="shell legal">
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <span className="pill">Informations légales</span>
      </header>

      <nav className="legal-nav" aria-label="Informations légales">
        <Link href="/mentions-legales">Mentions légales</Link>
        <Link href="/cgv">CGV</Link>
        <Link href="/confidentialite">Confidentialité</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/transparence-affiliation">Transparence affiliation</Link>
      </nav>

      {children}

      <footer className="foot">
        {legal.name} — {legal.email}
      </footer>
    </main>
  );
}
