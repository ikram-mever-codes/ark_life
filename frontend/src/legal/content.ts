// ═══════════════════════════════════════════════════════════════════════
// Legal texts provided by ArkLife (Dec 2026): explicit consent, Terms of
// Service, persistent medical notice. Single source for every page that
// shows them.
//
// TERMS_VERSION must match backend/src/config/legal.ts. Bump BOTH when the
// consent or Terms text changes: every user then re-accepts at next login.
// ═══════════════════════════════════════════════════════════════════════

export const TERMS_VERSION = "2026-12-10";
export const TERMS_LAST_UPDATED = "10 December 2026";

export const LEGAL_ROUTES = {
  terms: "/terms-of-service",
  privacy: "/privacy-policy",
  ai: "/ai-transparency",
} as const;

export const OPERATOR = {
  name: "ArkLife Project di Duccio Trafieri",
  vat: "IT05386740269",
  taxId: "TRFDCC72B05M089Y",
  site: "app.arklifeproject.com",
};

export const CONSENT_INTRO =
  "I declare that I have read and accepted the Terms of Service of Ark Life (app.arklifeproject.com) and give my explicit consent to the following:";

export const CONSENT_POINTS: { title: string; text: string }[] = [
  {
    title: "Non-medical nature of the service",
    text: "I understand and accept that Ark Life does not provide medical advice, diagnosis, prognosis, prescriptions, or treatments, nor does it replace the opinion of a physician or a licensed healthcare professional. All content, AI-generated responses, and suggestions on the app are solely for general informational purposes and personal exploration/insight, and must not be used for clinical decisions or in emergency situations.",
  },
  {
    title: "Interaction with artificial intelligence systems",
    text: "I am aware that I am interacting with automated / artificial intelligence systems, whose outputs may contain inaccuracies or be incomplete and always require independent verification or consultation with specialists.",
  },
  {
    title: "Assumption of responsibility for the use of content",
    text: "Any further exploration or choice based on the app’s suggestions is made under my sole responsibility, without prejudice to consulting my primary care physician or specialist for any health-related matter.",
  },
];

export const MEDICAL_NOTICE =
  "Notice: Ark Life does not provide medical advice. Content consists of informational starting points for further exploration; if needed, consult a doctor.";

/** Extra line shown in the chat (data minimisation). */
export const HEALTH_DATA_NOTICE =
  "The assistant is not a medical service. Please don't enter health data that isn't necessary for your question.";

/** A block of an article: a paragraph or a bullet list. */
export type LegalBlock = string | { list: string[] };
export type LegalArticle = { title: string; body: LegalBlock[] };

export const TERMS_ARTICLES: LegalArticle[] = [
  {
    title: "Art. 1 – Purpose and Scope of the Application",
    body: [
      `The Ark Life web application, accessible at ${OPERATOR.site} (hereinafter the “App” or “Service”), is operated by ${OPERATOR.name}, VAT no. ${OPERATOR.vat}, Tax ID ${OPERATOR.taxId} (hereinafter the “Operator”).`,
      "The Service offers informational features, digital tools, and content generated or assisted by artificial intelligence designed to provide general information, food for thought, and suggestions for independent exploration.",
    ],
  },
  {
    title: "Art. 2 – Exclusion of Medical and Healthcare Purpose (Disclaimer)",
    body: [
      "The App has no medical, diagnostic, therapeutic, clinically preventive, or healthcare purpose, nor does it constitute a telemedicine service or medical consultation under applicable law.",
      "The information, texts, responses, and suggestions provided through the App:",
      {
        list: [
          "do not constitute a medical diagnosis, clinical opinion, therapeutic indication, or treatment protocol;",
          "do not in any way replace an examination, evaluation, or advice from a physician, specialist, or other qualified healthcare professional;",
          "are not suitable for managing medical emergencies or urgent situations: in the event of symptoms, discomfort, or emergencies, the user must immediately contact their physician or emergency medical services (e.g., 112 / 118).",
        ],
      },
      "Any suggestion or indication arising on the App must be understood solely as a general starting point for further exploration, verifying sources and consulting competent professionals before taking any action.",
    ],
  },
  {
    title: "Art. 3 – Transparency on Artificial Intelligence and Content Limitations",
    body: [
      "The App may use artificial intelligence models and systems to generate conversational responses, summaries, or suggestions. The user is informed of the interaction with automated systems and acknowledges that:",
      {
        list: [
          "AI systems may generate responses that are incomplete, inaccurate, outdated, or not contextualized to the user’s individual situation;",
          "the Operator does not guarantee the absence of errors or omissions in automatically generated content, to the extent permitted by law.",
        ],
      },
    ],
  },
  {
    title: "Art. 4 – Use of the App, Explicit Consent, and User Responsibility",
    body: [
      "Accessing and using the App requires reading these Terms and giving explicit consent regarding the non-medical nature of the Service and the use of suggestions as elements of personal exploration.",
      "The user undertakes to:",
      {
        list: [
          "use the App lawfully, properly, and in compliance with applicable law;",
          "not input information that they do not have the right to process or share;",
          "independently evaluate, under their own responsibility, the use of the information consulted.",
        ],
      },
    ],
  },
  {
    title: "Art. 5 – Personal Data and Privacy",
    body: [
      `The processing of users’ personal data is carried out in compliance with Regulation (EU) 2016/679 (GDPR) and applicable national law, as set out in the Privacy Policy available on ${OPERATOR.site}. Where the user voluntarily provides health data or special categories of data (Art. 9 GDPR), such provision remains subject to the specific notices and legal bases/consents required by law.`,
    ],
  },
  {
    title: "Art. 6 – Intellectual Property",
    body: [
      "All trademarks, distinctive signs, software, interfaces, texts, graphics, and materials on the App (excluding content owned by the user or legitimate third-party owners) are protected by copyright and intellectual property laws and may not be copied, distributed, or reused without the prior written authorization of the Operator.",
    ],
  },
  {
    title: "Art. 7 – Amendments to the Terms, Suspension, and Governing Law",
    body: [
      "The Operator may update these Terms of Service to reflect evolutions of the Service or the regulatory framework, notifying users via the App or the indicated channels. Continued use of the Service after the changes take effect implies acceptance of the updated text.",
      "These Terms are governed by Italian law. For any dispute, the venue provided by law shall have jurisdiction (in the case of a consumer, the court of the consumer’s place of residence or domicile if located within the territory of the State).",
    ],
  },
];
