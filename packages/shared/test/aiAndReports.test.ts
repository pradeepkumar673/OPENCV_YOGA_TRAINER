import { describe, expect, it } from 'vitest';
import {
  buildTemplateExplanation,
  redactPiiText,
  sanitizeFactsForPrompt,
  validateSafeAiExplanation,
} from '../src/index.js';

describe('Step 12 Shared AI Guardrails & Bilingual Templates', () => {
  it('redacts emails/phone numbers and rejects unsafe diagnostic or altered-number AI outputs', () => {
    const raw = 'Contact patient@example.com or +91 98765 43210 for clearance.';
    const redacted = redactPiiText(raw);
    expect(redacted).not.toContain('patient@example.com');
    expect(redacted).not.toContain('98765');

    const sanitized = sanitizeFactsForPrompt({
      target: 'session_summary',
      titleEn: 'Session for user@test.org',
      completedSessions: 3,
      totalValidHoldSeconds: 540,
      averageFormScorePct: 82,
    });
    expect(sanitized.titleEn).toContain('[REDACTED_EMAIL]');

    const unsafeDiagnosis = validateSafeAiExplanation(
      'You are diagnosed with disc compression and 3 sessions cured it over 540s at 82%.',
      sanitized
    );
    expect(unsafeDiagnosis.valid).toBe(false);

    const alteredNumber = validateSafeAiExplanation(
      'You completed 5 sessions with 540s valid hold and 82% average alignment.',
      sanitized
    );
    expect(alteredNumber.valid).toBe(false);

    const validOut = validateSafeAiExplanation(
      'Across 3 completed sessions, you accumulated 540s of valid hold time with 82% descriptive alignment consistency.',
      sanitized
    );
    expect(validOut.valid).toBe(true);
  });

  it('builds deterministic non-LLM English and Tamil templates preserving exact numbers', () => {
    const facts = {
      target: 'dashboard_summary' as const,
      titleEn: '14-Day Activity Summary',
      titleTa: '14-நாள் செயல்பாட்டு சுருக்கம்',
      completedSessions: 4,
      totalValidHoldSeconds: 920,
      totalWallClockSeconds: 1100,
      averageFormScorePct: 84,
      averageCoveragePct: 89,
      safetyInterruptions: 1,
    };

    const en = buildTemplateExplanation(facts, 'en');
    const ta = buildTemplateExplanation(facts, 'ta');

    expect(en).toContain('4 completed session(s)');
    expect(en).toContain('920s');
    expect(en).toContain('84%');
    expect(en).toContain('non-diagnostic');

    expect(ta).toContain('4 முழுமையான பயிற்சிகள்');
    expect(ta).toContain('920s');
    expect(ta).toContain('84%');
    expect(ta).toContain('மருத்துவ மதிப்பீடு அல்ல');
  });
});
