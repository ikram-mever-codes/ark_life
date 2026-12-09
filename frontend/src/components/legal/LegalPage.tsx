// Shared layout for the public legal pages (Terms, Privacy, AI Transparency).
import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LEGAL_ROUTES, OPERATOR, type LegalArticle } from "@/legal/content";

export function LegalArticles({ articles }: { articles: LegalArticle[] }) {
  return (
    <>
      {articles.map((a) => (
        <section key={a.title} className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-3">{a.title}</h2>
          {a.body.map((b, i) =>
            typeof b === "string" ? (
              <p key={i} className="mb-3">
                {b}
              </p>
            ) : (
              <ul key={i} className="mb-3 list-disc pl-6 space-y-1.5">
                {b.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </>
  );
}

export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-foreground-muted hover:text-primary mb-8"
        >
          <ArrowLeft size={14} /> Ark Life
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">{title}</h1>
        {updated && (
          <p className="text-xs text-foreground-subtle mb-10">Last updated: {updated}</p>
        )}
        <div className="text-sm leading-relaxed text-foreground-muted">{children}</div>

        <nav className="mt-14 pt-6 border-t border-border flex flex-wrap gap-x-6 gap-y-2 text-xs text-foreground-muted">
          <Link href={LEGAL_ROUTES.terms} className="hover:text-primary">
            Terms of Service
          </Link>
          <Link href={LEGAL_ROUTES.privacy} className="hover:text-primary">
            Privacy Policy
          </Link>
          <Link href={LEGAL_ROUTES.ai} className="hover:text-primary">
            AI Transparency
          </Link>
          <span className="text-foreground-subtle">
            {OPERATOR.name} · VAT {OPERATOR.vat}
          </span>
        </nav>
      </div>
    </div>
  );
}
