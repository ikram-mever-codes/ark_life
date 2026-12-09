"use client";
// Explicit consent (active opt-in): unchecked by default, required before
// registration and login. The parent sends `acceptedTerms: true` to the API.
import React, { useId } from "react";
import Link from "next/link";
import { CONSENT_INTRO, CONSENT_POINTS, LEGAL_ROUTES } from "@/legal/content";

// The intro mentions the Terms once; render that phrase as a link.
const [introBefore, introAfter = ""] = CONSENT_INTRO.split("Terms of Service");

export default function ConsentCheckbox({
  checked,
  onChange,
  disabled,
  highlight,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  /** Draw attention after a submit attempt without consent. */
  highlight?: boolean;
}) {
  const id = useId();
  return (
    <div
      className={`rounded-md border p-3 transition-colors ${
        highlight && !checked
          ? "border-error/70 bg-error/5"
          : "border-border bg-surface/40"
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          aria-label={CONSENT_INTRO}
          aria-describedby={`${id}-points`}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--arklife-primary)] cursor-pointer"
        />
        <label htmlFor={id} className="text-xs leading-relaxed text-foreground cursor-pointer">
          {introBefore}
          <Link href={LEGAL_ROUTES.terms} target="_blank" className="text-primary underline">
            Terms of Service
          </Link>
          {introAfter}
        </label>
      </div>
      <ol
        id={`${id}-points`}
        className="mt-2.5 ml-7 space-y-2 max-h-40 overflow-y-auto pr-1 text-[11px] leading-relaxed text-foreground-muted list-decimal list-outside pl-4"
      >
        {CONSENT_POINTS.map((p) => (
          <li key={p.title}>
            <span className="font-semibold text-foreground">{p.title}:</span>{" "}
            {p.text}
          </li>
        ))}
      </ol>
      <p className="mt-2.5 ml-7 text-[11px] text-foreground-subtle">
        Read the{" "}
        <Link href={LEGAL_ROUTES.terms} target="_blank" className="underline hover:text-primary">
          Terms of Service
        </Link>{" "}
        and the{" "}
        <Link href={LEGAL_ROUTES.privacy} target="_blank" className="underline hover:text-primary">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
