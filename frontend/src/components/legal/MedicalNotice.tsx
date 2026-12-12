// Persistent, always-visible notice for the chat / avatar / clinical areas.
import React from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { HEALTH_DATA_NOTICE, LEGAL_ROUTES, MEDICAL_NOTICE } from "@/legal/content";

export default function MedicalNotice({
  className = "",
  chat = false,
}: {
  className?: string;
  /** In the chat, also ask users not to share unnecessary health data. */
  chat?: boolean;
}) {
  return (
    <p
      role="note"
      className={`flex items-start gap-1.5 text-meta leading-snug text-foreground-muted ${className}`}
    >
      <Info size={12} className="mt-[1px] shrink-0 text-primary/80" />
      <span>
        {chat && <span className="text-foreground">{HEALTH_DATA_NOTICE} </span>}
        {MEDICAL_NOTICE}{" "}
        <Link href={LEGAL_ROUTES.terms} className="underline hover:text-primary whitespace-nowrap">
          Terms
        </Link>
      </span>
    </p>
  );
}
