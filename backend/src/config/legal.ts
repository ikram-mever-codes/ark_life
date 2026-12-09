// Version of the Terms of Service / explicit-consent text the user accepts.
// Keep in sync with frontend/src/legal/content.ts (TERMS_VERSION). Bumping it
// makes every user tick the consent box again at their next login.
export const TERMS_VERSION = "2026-12-10";

/** The consent box must be sent as boolean `true`, never inferred. */
export const hasAcceptedTerms = (body: any) => body?.acceptedTerms === true;

export const consentRecord = () => ({
  version: TERMS_VERSION,
  acceptedAt: new Date(),
});
