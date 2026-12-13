import {
  createSimulatedAnswer,
  isGeminiProviderEnabled,
  requestGeminiAnswer,
} from "@/app/lib/faq-chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 15;
const MAX_TRACKED_CLIENTS = 5_000;
const MAX_QUESTION_LENGTH = 500;
const MAX_BODY_BYTES = 2_048;
const rateLimitWindows = new Map<string, { count: number; expiresAt: number }>();

function errorResponse(status: number, error: string, code: string, retryAfter?: string) {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  if (retryAfter) headers.set("retry-after", retryAfter);
  return new Response(JSON.stringify({ error, code }), { status, headers });
}

async function readBoundedBody(request: Request): Promise<{ text?: string; tooLarge: boolean }> {
  const reader = request.body?.getReader();
  if (!reader) return { text: "", tooLarge: false };

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return { tooLarge: true };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(bytes), tooLarge: false };
}

function isSensitiveInput(value: string): boolean {
  const hasEmail = /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(value);
  const hasPhone = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/.test(value);
  const hasSsn = /\b\d{3}[- ]\d{2}[- ]\d{4}\b/.test(value);
  return hasEmail || hasPhone || hasSsn;
}

function allowRequest(clientKey: string, now: number): boolean {
  for (const [key, window] of rateLimitWindows) {
    if (window.expiresAt <= now) rateLimitWindows.delete(key);
  }
  if (rateLimitWindows.size >= MAX_TRACKED_CLIENTS) {
    const oldestKey = rateLimitWindows.keys().next().value;
    if (oldestKey) rateLimitWindows.delete(oldestKey);
  }

  const current = rateLimitWindows.get(clientKey);
  if (!current || current.expiresAt <= now) {
    rateLimitWindows.set(clientKey, { count: 1, expiresAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_REQUESTS_PER_WINDOW) return false;
  current.count += 1;
  return true;
}

function getClientKey(request: Request): string {
  const direct = request.headers.get("x-real-ip")?.trim();
  if (direct) return direct;
  const forwarded = request.headers.get("x-forwarded-for")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return forwarded?.at(-1) || "unknown";
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return errorResponse(413, "Request is too large.", "INVALID_QUESTION");
  }

  let rawBody: string;
  try {
    const body = await readBoundedBody(request);
    if (body.tooLarge) return errorResponse(413, "Request is too large.", "INVALID_QUESTION");
    rawBody = body.text ?? "";
  } catch {
    return errorResponse(400, "Enter a question between 1 and 500 characters.", "INVALID_QUESTION");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, "Enter a question between 1 and 500 characters.", "INVALID_QUESTION");
  }
  const question = typeof payload === "object" && payload !== null && "question" in payload &&
    typeof payload.question === "string" ? payload.question.trim() : "";
  if (!question || question.length > MAX_QUESTION_LENGTH) {
    return errorResponse(400, "Enter a question between 1 and 500 characters.", "INVALID_QUESTION");
  }
  if (isSensitiveInput(question)) {
    return errorResponse(400, "Please remove contact or sensitive personal information and ask a general question.", "INVALID_QUESTION");
  }

  if (!allowRequest(getClientKey(request), Date.now())) {
    return errorResponse(429, "Too many questions right now. Please try again shortly or call us.", "RATE_LIMITED", "60");
  }

  if (process.env.NODE_ENV === "development") {
    return Response.json({ answer: createSimulatedAnswer(question), simulated: true }, {
      headers: { "cache-control": "no-store" },
    });
  }
  if (!isGeminiProviderEnabled()) {
    return errorResponse(503, "Chat is temporarily unavailable. Please call our 24/7 line.", "PROVIDER_UNAVAILABLE");
  }

  try {
    const answer = await requestGeminiAnswer(question, process.env.GEMINI_API_KEY!);
    return Response.json({ answer, simulated: false }, { headers: { "cache-control": "no-store" } });
  } catch {
    return errorResponse(503, "Chat is temporarily unavailable. Please call our 24/7 line.", "PROVIDER_UNAVAILABLE");
  }
}
