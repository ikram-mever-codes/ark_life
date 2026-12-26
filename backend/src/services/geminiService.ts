// Gemini text generation with a time limit and a fallback model.
//
// The main model is sometimes overloaded: Google answers 503 or keeps the
// request hanging. Instead of failing the chat, the same request is then sent
// once to a lighter model. Total time stays under the usual 60s proxy timeout.

import {
  GenerateContentParameters,
  GenerateContentResponse,
  GoogleGenAI,
} from "@google/genai";

const cleanEnv = (value?: string) => (value || "").replace(/[`'"]/g, "").trim();

export const GEMINI_MODEL = cleanEnv(process.env.GEMINI_MODEL) || "gemini-3.6-flash";
export const GEMINI_FALLBACK_MODEL =
  cleanEnv(process.env.GEMINI_FALLBACK_MODEL) || "gemini-3.5-flash-lite";

const MAIN_TIMEOUT_MS = 30_000;
const FALLBACK_TIMEOUT_MS = 25_000;

let ai: GoogleGenAI | null = null;
const getAi = () => {
  if (!ai) ai = new GoogleGenAI({ apiKey: cleanEnv(process.env.GEMINI_API_KEY) });
  return ai;
};

/** A bad key (401/403) or a malformed request (400) fails on every model. */
const isWorthFallback = (err: any): boolean =>
  ![400, 401, 403].includes(err?.status);

export async function generateWithFallback(
  request: Omit<GenerateContentParameters, "model">,
): Promise<{ response: GenerateContentResponse; model: string }> {
  const call = async (model: string, timeoutMs: number) => ({
    response: await getAi().models.generateContent({
      ...request,
      model,
      config: { ...request.config, abortSignal: AbortSignal.timeout(timeoutMs) },
    }),
    model,
  });

  try {
    return await call(GEMINI_MODEL, MAIN_TIMEOUT_MS);
  } catch (err: any) {
    if (GEMINI_FALLBACK_MODEL === GEMINI_MODEL || !isWorthFallback(err)) throw err;
    console.warn(
      `[Chat] ${GEMINI_MODEL} failed (${err?.status || err?.name || "error"}), using ${GEMINI_FALLBACK_MODEL}`,
    );
    return call(GEMINI_FALLBACK_MODEL, FALLBACK_TIMEOUT_MS);
  }
}
