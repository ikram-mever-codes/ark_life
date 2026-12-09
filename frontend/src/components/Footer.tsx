import React from "react";
import Link from "next/link";
import { LEGAL_ROUTES, MEDICAL_NOTICE, OPERATOR } from "@/legal/content";

const SECTIONS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Health · Clinical records", href: "/clinical" },
  { label: "Avatars", href: "/avatars" },
  { label: "Settings", href: "/settings" },
];

const LEGAL = [
  { label: "Terms of Service", href: LEGAL_ROUTES.terms },
  { label: "Privacy Policy", href: LEGAL_ROUTES.privacy },
  { label: "AI Transparency", href: LEGAL_ROUTES.ai },
];

const heading = "hud-label text-primary mb-4";
const link = "text-sm text-foreground-muted hover:text-primary transition-colors";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-10 mb-10">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <span className="flex h-8 w-8 items-center justify-center border-2 border-primary rounded-sm">
                <span className="font-bold text-base text-primary">A</span>
              </span>
              <span className="text-lg font-semibold tracking-[0.14em] uppercase">Ark Life</span>
            </div>
            <p className="text-sm text-foreground-muted leading-relaxed max-w-sm">
              Your health records, your avatar and your story in one private place.
            </p>
          </div>

          <nav aria-label="Sections">
            <p className={heading}>Sections</p>
            <ul className="space-y-3">
              {SECTIONS.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className={link}>
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <p className={heading}>Legal</p>
            <ul className="space-y-3">
              {LEGAL.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className={link}>
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="text-meta leading-relaxed text-foreground-muted mb-6 max-w-3xl">
          {MEDICAL_NOTICE} In an emergency call 112 / 118.
        </p>

        <div className="pt-6 border-t border-divider">
          <span className="text-meta text-foreground-subtle">
            © {currentYear} {OPERATOR.name} · VAT {OPERATOR.vat}
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
