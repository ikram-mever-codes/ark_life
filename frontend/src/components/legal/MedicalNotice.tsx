// Persistent, always-visible notice for the chat / avatar / clinical areas.
import React from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { LEGAL_ROUTES, MEDICAL_NOTICE } from "@/legal/content";

export default function MedicalNotice({ className = "" }: { className?: string }) {
  return (
    <p
      role="note"
      className={`flex items-start gap-1.5 text-[11px] leading-snug text-foreground-muted ${className}`}
    >
      <Info size={12} className="mt-[1px] shrink-0 text-primary/80" />
      <span>
        {MEDICAL_NOTICE}{" "}
        <Link href={LEGAL_ROUTES.terms} className="underline hover:text-primary whitespace-nowrap">
          Terms
        </Link>
      </span>
    </p>
  );
}
