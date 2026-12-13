const MAX_ANSWER_LENGTH = 1_800;
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const APPROVED_PUBLIC_INFORMATION = `
Northwest Bail Bonds answers its direct line (406) 601-1225 24 hours a day, seven days a week, including holidays.
The business is based in Billings and says it serves all 56 Montana counties; availability for a specific bond depends on the court, facility, bond, and circumstances.
Bond fees and collateral depend on the bond and underwriting. Visitors should ask for the full written terms, payment schedule, collateral conditions, signer obligations, defendant responsibilities, and license information before signing.
Release timing depends on court status, detention facility, paperwork, staffing, booking volume, and other holds. Do not promise an exact release time.
Montana surety bail bond producer licensing can be checked through the Montana Commissioner of Securities and Insurance at https://csimt.gov/insurance/licensing/.
Official Montana court resources are available at https://courts.mt.gov/. Northwest's Montana jail directory is at https://nwbailbonds.com/jails.
Public Northwest FAQs explain that a caller can start with the county or facility; case-specific fee, collateral, coverage, and release questions require direct contact.
`;

const SYSTEM_INSTRUCTION = `You are Northwest Bail Bonds' AI FAQ assistant. Answer only general Montana bail bond process questions using this approved public information:
${APPROVED_PUBLIC_INFORMATION}

Keep answers concise, practical, and plain-language. If the information is uncertain or depends on a particular bond, say so and recommend calling (406) 601-1225, available 24/7. Do not provide legal advice, predict court decisions, decide eligibility, assess a person's case, or guarantee release or timing. Do not ask for, repeat, or encourage names, booking numbers, case details, contact details, or other sensitive information. If a visitor shares such details, do not analyze them; ask them to avoid sharing private information and call the 24/7 line. Refer legal strategy questions to a qualified attorney and official licensing or court questions to the Montana authorities linked above. Never invent fees, laws, license numbers, or facility information.`;

export class FaqChatProviderError extends Error {
  constructor() {
    super("FAQ chat provider unavailable");
    this.name = "FaqChatProviderError";
  }
}

export function createSimulatedAnswer(question: string): string {
  const normalized = question.toLowerCase();
  if (/(how long|release time|when.*release|release.*take|after.*bond.*posted|bond.*posted)/.test(normalized)) {
    return "Release timing depends on the court, detention facility, paperwork, staffing, and any other holds. No exact release time can be guaranteed. Call Northwest at (406) 601-1225 for help with the next step.";
  }
  if (/(cost|fee|price|collateral|payment)/.test(normalized)) {
    return "Fees and collateral depend on the bond and circumstances. Ask for the full written terms, payment schedule, collateral conditions, and signer responsibilities before signing. For a specific bond, call (406) 601-1225.";
  }
  if (/(license|licensed|verify|producer)/.test(normalized)) {
    return "You can ask for the producer's current license information and verify it through the Montana Commissioner of Securities and Insurance: https://csimt.gov/insurance/licensing/. You can also call Northwest at (406) 601-1225.";
  }
  if (/(county|statewide|outside billings|outside montana|serve)/.test(normalized)) {
    return "Northwest is based in Billings and serves all 56 Montana counties. Availability for a specific bond depends on the court, facility, bond, and circumstances. Call (406) 601-1225, available 24/7.";
  }
  return "I can help with general Montana bail bond process questions. Northwest's direct line, (406) 601-1225, is answered 24/7. For a particular bond, call directly; please don't share names or sensitive case details here.";
}

export async function requestGeminiAnswer(
  question: string,
  apiKey: string,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  let response: Response;
  try {
    response = await fetcher(GEMINI_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: "user", parts: [{ text: question }] }],
        generationConfig: { maxOutputTokens: 512, temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new FaqChatProviderError();
  }
  if (!response.ok) throw new FaqChatProviderError();

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new FaqChatProviderError();
  }
  const parts = (payload as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }>;
  }).candidates?.[0]?.content?.parts;
  const answer = parts?.map((part) => typeof part.text === "string" ? part.text : "").join("").trim();
  if (!answer) throw new FaqChatProviderError();
  return answer.slice(0, MAX_ANSWER_LENGTH);
}

export function isGeminiProviderEnabled(): boolean {
  return process.env.NODE_ENV === "production" &&
    process.env.FAQ_CHAT_GEMINI_ENABLED === "true" &&
    Boolean(process.env.GEMINI_API_KEY);
}
