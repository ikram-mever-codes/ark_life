import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL_ROUTES, OPERATOR } from "@/legal/content";

export const metadata: Metadata = {
  title: "Privacy Policy · Ark Life",
};

// The Operator has not supplied the Privacy Policy text yet. This page must
// not invent legal content: replace the body below with the official text.
export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p className="mb-4 rounded-md border border-warning/40 bg-warning/5 px-4 py-3 text-foreground">
        The full Privacy Policy is being finalised and will be published on
        this page.
      </p>
      <p className="mb-3">
        Personal data is processed in compliance with Regulation (EU) 2016/679
        (GDPR) and applicable national law. Health data and other special
        categories of data (Art. 9 GDPR) are processed only when the user
        provides them voluntarily, subject to the specific notices and legal
        bases/consents required by law.
      </p>
      <p className="mb-3">
        Data controller: {OPERATOR.name}, VAT no. {OPERATOR.vat}.
      </p>
      <p>
        See also the{" "}
        <Link href={LEGAL_ROUTES.terms} className="underline hover:text-primary">
          Terms of Service
        </Link>{" "}
        (Art. 5) and{" "}
        <Link href={LEGAL_ROUTES.ai} className="underline hover:text-primary">
          AI Transparency
        </Link>
        .
      </p>
    </LegalPage>
  );
}
