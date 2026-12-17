import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import {
  AiExplainRequestSchema,
  AiExplainResponseSchema,
  AiFeedbackInputSchema,
  buildTemplateExplanation,
  sanitizeFactsForPrompt,
  STATIC_UI_COPY,
  validateSafeAiExplanation,
  type AiExplainResponse,
} from '@yoga/shared';
import { ValidationError } from './poseCatalog.service.js';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const GEMINI_API_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const DEFAULT_TIMEOUT_MS = 4500;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_CALLS = 10;

const SYSTEM_INSTRUCTION = [
  'You are an educational yoga-wellness companion summarizing ONLY approved facts supplied in JSON.',
  'STRICT PROHIBITIONS: Never diagnose any injury or condition; never recommend or prescribe medical treatment; never grant medical clearance; never add new contraindications; never alter safety rules or thresholds; never invent clinical evidence; never override planner or safety-gate decisions.',
  'Keep tone calm and concise (2-4 sentences). Preserve every supplied number, duration, and percentage verbatim. Include no personal names, emails, or external URLs.',
  'If target language is Tamil (ta), write natural, clear, non-alarmist Tamil using Arabic numerals for exact metrics.',
].join(' ');

export class SlidingWindowRateLimiter {
  private readonly timestampsByUser = new Map<string, number[]>();

  constructor(
    private readonly maxCalls = RATE_LIMIT_MAX_CALLS,
    private readonly windowMs = RATE_LIMIT_WINDOW_MS
  ) {}

  consume(userId: string, nowMs = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs;
    const recent = (this.timestampsByUser.get(userId) ?? []).filter((t) => t > cutoff);
    if (recent.length >= this.maxCalls) {
      this.timestampsByUser.set(userId, recent);
      return false;
    }
    recent.push(nowMs);
    this.timestampsByUser.set(userId, recent);
    return true;
  }
}

const defaultRateLimiter = new SlidingWindowRateLimiter();

export interface GenerateExplanationOptions {
  envSource?: NodeJS.ProcessEnv;
  fetchImpl?: FetchLike;
  rateLimiter?: SlidingWindowRateLimiter;
  timeoutMs?: number;
}

export async function generateSafeExplanation(
  prisma: PrismaClient | null,
  userId: string,
  rawInput: unknown,
  options: GenerateExplanationOptions = {}
): Promise<AiExplainResponse> {
  const parsed = AiExplainRequestSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid AI explanation request payload.', parsed.error.issues);
  }

  const { language, facts } = parsed.data;
  const sanitizedFacts = sanitizeFactsForPrompt(facts);
  const envSource = options.envSource ?? process.env;
  const apiKey = envSource.GEMINI_API_KEY?.trim();
  const fetchImpl = options.fetchImpl ?? fetch;
  const rateLimiter = options.rateLimiter ?? defaultRateLimiter;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const explanationId = randomUUID();
  const nonDiagnosticNotice = STATIC_UI_COPY[language].aiDisclaimer;

  let text = buildTemplateExplanation(sanitizedFacts, language);
  let source: 'gemini_ai' | 'template_fallback' = 'template_fallback';
  let fallbackReason: string | null = null;

  if (!apiKey) {
    fallbackReason = 'Gemini API key is not configured — returned verified template fallback.';
  } else if (!rateLimiter.consume(userId)) {
    fallbackReason = 'Rate limit reached — returned verified template fallback.';
  } else {
    try {
      const response = await fetchImpl(`${GEMINI_API_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: JSON.stringify({
                    language,
                    approvedFacts: sanitizedFacts,
                  }),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 280,
          },
        }),
      });

      if (!response.ok) {
        fallbackReason = `Gemini returned HTTP ${response.status} — returned verified template fallback.`;
      } else {
        const json = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
        const guard = validateSafeAiExplanation(candidateText, sanitizedFacts);
        const hasTamilScript = /[\u0B80-\u0BFF]/.test(candidateText);

        if (!guard.valid) {
          fallbackReason = `${guard.reason} Returned verified template fallback.`;
        } else if (language === 'ta' && !hasTamilScript) {
          fallbackReason =
            'Gemini response did not provide readable Tamil script — returned verified Tamil template.';
        } else {
          text = candidateText;
          source = 'gemini_ai';
          fallbackReason = null;
        }
      }
    } catch (err) {
      fallbackReason =
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Gemini request timed out — returned verified template fallback.'
          : 'Gemini service unavailable — returned verified template fallback.';
    }
  }

  if (prisma && typeof prisma.auditEvent?.create === 'function') {
    await prisma.auditEvent.create({
      data: {
        userId,
        actorRole: 'user',
        action: 'ai_explanation_generated',
        resourceType: 'AiExplanation',
        resourceId: explanationId,
        metadata: {
          target: sanitizedFacts.target,
          language,
          source,
          fallbackReason,
        },
      },
    });
  }

  return AiExplainResponseSchema.parse({
    explanation: text,
    language,
    source,
    fallbackReason,
    isAiGenerated: source === 'gemini_ai',
    nonDiagnosticNotice,
    explanationId,
  });
}

export async function recordAiExplanationFeedback(
  prisma: PrismaClient,
  userId: string,
  rawInput: unknown
) {
  const parsed = AiFeedbackInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid AI feedback payload.', parsed.error.issues);
  }

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'ai_explanation_flagged',
      resourceType: 'AiExplanation',
      resourceId: parsed.data.explanationId,
      metadata: {
        reason: parsed.data.reason,
        comment: parsed.data.comment ?? null,
      },
    },
  });

  return { flagged: true, explanationId: parsed.data.explanationId };
}
