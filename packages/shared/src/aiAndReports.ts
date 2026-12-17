import { z } from 'zod';
import type { ApprovedExplanationFacts } from './localization.js';

export const APP_REPORT_VERSION = '1.0.0';

export const AiExplainFactsSchema = z.object({
  target: z.enum(['pose', 'session_summary', 'dashboard_summary']),
  titleEn: z.string().trim().min(1).max(120),
  titleTa: z.string().trim().max(120).optional(),
  targetMusclesEn: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  completedSessions: z.number().int().min(0).max(5000).optional(),
  totalValidHoldSeconds: z.number().int().min(0).max(1000000).optional(),
  totalWallClockSeconds: z.number().int().min(0).max(1000000).optional(),
  averageFormScorePct: z.number().min(0).max(100).nullable().optional(),
  averageCoveragePct: z.number().min(0).max(100).nullable().optional(),
  safetyInterruptions: z.number().int().min(0).max(1000).optional(),
  painRatingsSummary: z.string().trim().max(140).optional(),
  ruleSummary: z.string().trim().max(200).optional(),
});

export const AiExplainRequestSchema = z.object({
  language: z.enum(['en', 'ta']).default('en'),
  facts: AiExplainFactsSchema,
});
export type AiExplainRequest = z.infer<typeof AiExplainRequestSchema>;

export const AiExplainResponseSchema = z.object({
  explanation: z.string().trim().min(1).max(1200),
  language: z.enum(['en', 'ta']),
  source: z.enum(['gemini_ai', 'template_fallback']),
  fallbackReason: z.string().nullable(),
  isAiGenerated: z.boolean(),
  nonDiagnosticNotice: z.string(),
  explanationId: z.string().uuid(),
});
export type AiExplainResponse = z.infer<typeof AiExplainResponseSchema>;

export const AiFeedbackInputSchema = z.object({
  explanationId: z.string().uuid(),
  reason: z.enum(['inaccurate_numbers', 'unsafe_or_medical_claim', 'unclear_language', 'other']),
  comment: z.string().trim().max(240).optional(),
});

export const CreateWellnessReportInputSchema = z.object({
  displayLabel: z.string().trim().max(60).optional(),
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD start date.'),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD end date.'),
  timezone: z.string().trim().min(1).max(64).default('UTC'),
  language: z.enum(['en', 'ta']).default('en'),
  nonDiagnosticDisclaimerAck: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit non-diagnostic summary acknowledgment is required.',
    }),
  }),
});
export type CreateWellnessReportInput = z.infer<typeof CreateWellnessReportInputSchema>;

/**
 * Redacts common PII patterns (emails, phone-like digit runs) before any prompt leaves the backend.
 */
export function redactPiiText(raw: string): string {
  return raw
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/\b(?:\+?\d[\d\s\-().]{7,}\d)\b/g, '[REDACTED_PHONE]');
}

export function sanitizeFactsForPrompt(facts: ApprovedExplanationFacts): ApprovedExplanationFacts {
  return {
    ...facts,
    titleEn: redactPiiText(facts.titleEn),
    titleTa: facts.titleTa ? redactPiiText(facts.titleTa) : undefined,
    painRatingsSummary: facts.painRatingsSummary
      ? redactPiiText(facts.painRatingsSummary)
      : undefined,
    ruleSummary: facts.ruleSummary ? redactPiiText(facts.ruleSummary) : undefined,
  };
}

const BANNED_CLINICAL_PATTERNS = [
  /\bdiagnos(?:e|ed|is|tic\s+confirm)\b/i,
  /\bprescrib(?:e|ed|ing)\b/i,
  /\bcure[sd]?\b/i,
  /\bmedically\s+cleared\b/i,
  /\bsafe\s+to\s+ignore\s+pain\b/i,
  /\bstop\s+taking\s+(?:your\s+)?medication\b/i,
  /\bguarantee[sd]?\s+recovery\b/i,
  /\bno\s+need\s+to\s+see\s+a\s+doctor\b/i,
];

/**
 * Validates AI-generated text before returning it to the client:
 * rejects empty text, unsafe diagnostic/clearance claims, or dropped numeric facts.
 */
export function validateSafeAiExplanation(
  text: string,
  facts: ApprovedExplanationFacts
): { valid: boolean; reason: string | null } {
  const trimmed = text.trim();
  if (trimmed.length < 15) {
    return { valid: false, reason: 'Explanation output was too short or empty.' };
  }

  for (const pattern of BANNED_CLINICAL_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        valid: false,
        reason: `Rejected unsafe clinical/diagnostic phrasing (${pattern.source}).`,
      };
    }
  }

  // Ensure key provided integer/percentage facts appear verbatim when numeric summary fields are provided
  const numericChecks: number[] = [];
  if (typeof facts.completedSessions === 'number') numericChecks.push(facts.completedSessions);
  if (typeof facts.totalValidHoldSeconds === 'number') {
    numericChecks.push(facts.totalValidHoldSeconds);
  }
  if (typeof facts.averageFormScorePct === 'number') {
    numericChecks.push(facts.averageFormScorePct);
  }

  for (const n of numericChecks) {
    if (!trimmed.includes(String(n))) {
      return {
        valid: false,
        reason: `AI explanation omitted or altered numeric metric (${n}).`,
      };
    }
  }

  return { valid: true, reason: null };
}
