import type { Metadata } from "next";
import LegalPage, { LegalArticles } from "@/components/legal/LegalPage";
import { TERMS_ARTICLES, TERMS_LAST_UPDATED } from "@/legal/content";

export const metadata: Metadata = {
  title: "Terms of Service · Ark Life",
};

export default function TermsOfServicePage() {
  return (
    <LegalPage title="Terms of Service" updated={TERMS_LAST_UPDATED}>
      <LegalArticles articles={TERMS_ARTICLES} />
    </LegalPage>
  );
}
